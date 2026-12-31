package main

import (
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	_ "embed"
	"encoding/base32"
	"errors"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed schema.sql
var schema string

// How long an address may take from sending the form to having its account.
const claimLifetime = 5 * time.Minute

type store struct {
	db     *pgxpool.Pool
	sealer cipher.AEAD
}

func newStore(db *pgxpool.Pool, secret string) (*store, error) {
	key := sha256.Sum256([]byte("portal invitation codes\x00" + secret))
	block, err := aes.NewCipher(key[:])
	if err != nil {
		return nil, err
	}
	sealer, err := cipher.NewGCMWithRandomNonce(block)
	if err != nil {
		return nil, err
	}
	return &store{db, sealer}, nil
}

type invite struct {
	ID        int64      `json:"id"`
	Email     *string    `json:"email"` // nil for a code
	Sealed    []byte     `json:"-"`
	Code      string     `json:"code" db:"-"` // "" when it cannot be shown
	Note      string     `json:"note"`
	MaxUses   *int       `json:"max_uses"`
	Uses      int        `json:"uses"`
	ExpiresAt *time.Time `json:"expires_at"`
	Expired   bool       `json:"expired"`
	CreatedAt time.Time  `json:"created_at"`
}

// newCode returns 120 random bits, enough for finding it by a plain hash.
func newCode() string {
	raw := make([]byte, 15)
	rand.Read(raw) // never fails
	code := base32.StdEncoding.EncodeToString(raw)
	return strings.Join([]string{code[:6], code[6:12], code[12:18], code[18:]}, "-")
}

func hashCode(code string) []byte {
	code = strings.ToUpper(strings.NewReplacer("-", "", " ", "").Replace(code))
	sum := sha256.Sum256([]byte(code))
	return sum[:]
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func (s *store) inviteOnly(ctx context.Context) (on bool, err error) {
	err = s.db.QueryRow(ctx, "select invite_only from portal.settings").Scan(&on)
	return on, err
}

// emailVerified reports whether new-api proves an address before it opens the
// account. Without that, knowing an invited address would be enough.
func (s *store) emailVerified(ctx context.Context) (on bool, err error) {
	err = s.db.QueryRow(ctx,
		"select exists (select from options where key = 'EmailVerificationEnabled' and value = 'true')").Scan(&on)
	return on, err
}

// portalAddress is where links should lead: new-api's own setting, or "".
func (s *store) portalAddress(ctx context.Context) (address string, err error) {
	err = s.db.QueryRow(ctx,
		"select coalesce((select value from options where key = 'ServerAddress'), '')").Scan(&address)
	return strings.TrimRight(strings.TrimSpace(address), "/"), err
}

func (s *store) emailInvited(ctx context.Context, email string) (invited bool, err error) {
	_, domain, _ := strings.Cut(email, "@")
	err = s.db.QueryRow(ctx, `select exists (select from portal.invites
		where email in ($1, $2) and (expires_at is null or expires_at > now()))`,
		email, "@"+domain).Scan(&invited)
	return invited, err
}

// usableCode returns the invitation behind a code, or 0.
func (s *store) usableCode(ctx context.Context, code string) (id int64, err error) {
	err = s.db.QueryRow(ctx, `select coalesce((select id from portal.invites
		where code_hash = $1 and (max_uses is null or uses < max_uses)
			and (expires_at is null or expires_at > now())), 0)`, hashCode(code)).Scan(&id)
	return id, err
}

// personalCode reports whether a code is the one new-api gave to someone who
// may still invite.
func (s *store) personalCode(ctx context.Context, code string) (known bool, err error) {
	err = s.db.QueryRow(ctx, `select exists (select from users
		where aff_code = $1 and status = 1 and deleted_at is null)`, code).Scan(&known)
	return known, err
}

func (s *store) claim(ctx context.Context, email string, inviteID int64) error {
	_, err := s.db.Exec(ctx, `insert into portal.claims (email, invite_id, expires_at) values ($1, $2, $3)
		on conflict (email) do update set invite_id = excluded.invite_id, expires_at = excluded.expires_at`,
		email, inviteID, time.Now().Add(claimLifetime))
	return err
}

func (s *store) list(ctx context.Context) ([]invite, error) {
	rows, err := s.db.Query(ctx, `select id, email, code_sealed, note, max_uses, uses, expires_at,
			coalesce(expires_at <= now(), false), created_at
		from portal.invites order by id desc`)
	if err != nil {
		return nil, err
	}
	invites, err := pgx.CollectRows(rows, pgx.RowToStructByPos[invite])
	for i := range invites {
		// Fails when the secret has changed. The code itself still works then.
		if code, err := s.sealer.Open(nil, nil, invites[i].Sealed, nil); err == nil {
			invites[i].Code = string(code)
		}
	}
	return invites, err
}

// add stores a code, or an address when one is given.
func (s *store) add(ctx context.Context, code, email, note string, maxUses *int, expiresAt *time.Time) (id int64, err error) {
	var hash, sealed []byte
	var address *string
	if email != "" {
		address = &email
	} else {
		hash = hashCode(code)
		sealed = s.sealer.Seal(nil, nil, []byte(code), nil)
	}
	err = s.db.QueryRow(ctx, `insert into portal.invites (code_hash, code_sealed, email, note, max_uses, expires_at)
		values ($1, $2, $3, $4, $5, $6) returning id`, hash, sealed, address, note, maxUses, expiresAt).Scan(&id)
	return id, err
}

func (s *store) remove(ctx context.Context, id int64) error {
	_, err := s.db.Exec(ctx, "delete from portal.invites where id = $1", id)
	return err
}

// changeSettings leaves alone what is nil.
func (s *store) changeSettings(ctx context.Context, inviteOnly *bool, rewardPercent *float64) error {
	_, err := s.db.Exec(ctx, `update portal.settings set invite_only = coalesce($1, invite_only),
		reward_percent = coalesce($2::float8::numeric, reward_percent)`, inviteOnly, rewardPercent)
	return err
}

func isDuplicate(err error) bool {
	var failure *pgconn.PgError
	return errors.As(err, &failure) && failure.Code == "23505"
}
