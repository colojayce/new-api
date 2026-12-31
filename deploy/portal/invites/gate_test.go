package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strconv"
	"strings"
	"sync"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// The rules live partly in the database, so these need a real, empty one:
// TEST_DATABASE_URL=postgres://… go test ./...
type fixture struct {
	t      *testing.T
	gate   http.Handler
	store  *store
	mu     sync.Mutex
	mailed []string
	manage http.HandlerFunc // stands in for changing a balance, when set
}

// newFixture puts the gate in front of a stand-in for new-api that opens
// accounts in the same database, given the right emailed code.
func newFixture(t *testing.T) *fixture {
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	ctx := context.Background()
	db, err := pgxpool.New(ctx, dsn)
	require.NoError(t, err)
	t.Cleanup(db.Close)
	_, err = db.Exec(ctx, `drop schema if exists portal cascade;
		drop table if exists users, options, redemptions;
		create table users (id bigserial primary key, username text not null default '', email text,
			password text not null, role int, status bigint not null default 1, quota bigint not null default 0,
			aff_code varchar(32), inviter_id bigint, deleted_at timestamptz);
		create table redemptions (id bigserial primary key, name text, status bigint, quota bigint,
			used_user_id bigint, redeemed_time bigint not null default 0, deleted_at timestamptz);
		create table options (key text primary key, value text);
		insert into options values ('EmailVerificationEnabled', 'true')`)
	require.NoError(t, err)
	for range 2 { // Every start prepares the database again.
		_, err = db.Exec(ctx, schema)
		require.NoError(t, err)
	}

	invitations, err := newStore(db, "secret")
	require.NoError(t, err)
	f := &fixture{t: t, store: invitations}
	backend := httptest.NewServer(http.HandlerFunc(f.newAPI))
	t.Cleanup(backend.Close)
	address, err := url.Parse(backend.URL)
	require.NoError(t, err)
	f.gate = newGate(f.store, address)
	return f
}

func (f *fixture) newAPI(w http.ResponseWriter, r *http.Request) {
	switch r.URL.Path {
	case "/api/verification":
		email := r.URL.Query().Get("email")
		if r.URL.Query().Get("turnstile") != "human" {
			refuse(w, http.StatusOK, "Turnstile token is empty")
			return
		}
		if email == "" {
			answer(w, http.StatusOK, map[string]any{"success": false, "code": "EMAIL_ADDRESS_REJECTED"})
			return
		}
		f.mu.Lock()
		f.mailed = append(f.mailed, email)
		f.mu.Unlock()
		answer(w, http.StatusOK, map[string]any{"success": true, "message": ""})
	case "/api/user/register":
		var form map[string]string
		_ = json.NewDecoder(r.Body).Decode(&form)
		if form["verification_code"] != "right" {
			refuse(w, http.StatusOK, "Verification code is incorrect or has expired")
			return
		}
		_, err := f.store.db.Exec(r.Context(), `insert into users (email, password, role, inviter_id)
			values ($1, 'hash', 1, coalesce((select id from users where aff_code = nullif($2, '')), 0))`, form["email"], form["aff_code"])
		if err != nil {
			refuse(w, http.StatusOK, "failed")
			return
		}
		answer(w, http.StatusOK, map[string]any{"success": true})
	case "/api/user/self":
		roles := map[string]int{"Bearer a.root.jwt": 100, "Bearer a.user.jwt": 1}
		role, ok := roles[r.Header.Get("Authorization")]
		if !ok {
			answer(w, http.StatusUnauthorized, map[string]any{"success": false})
			return
		}
		answer(w, http.StatusOK, map[string]any{"success": true, "data": map[string]any{"id": 1, "role": role, "aff_code": "Ab3d"}})
	case "/api/user/manage":
		if f.manage != nil {
			f.manage(w, r)
			return
		}
		var form struct {
			ID     int64  `json:"id"`
			Action string `json:"action"`
			Mode   string `json:"mode"`
			Value  int64  `json:"value"`
		}
		_ = json.NewDecoder(r.Body).Decode(&form)
		if r.Header.Get("Authorization") != "Bearer a.root.jwt" || form.Action != "add_quota" || form.Mode != "add" {
			refuse(w, http.StatusOK, "unexpected")
			return
		}
		_, _ = f.store.db.Exec(r.Context(), "update users set quota = quota + $1 where id = $2", form.Value, form.ID)
		answer(w, http.StatusOK, map[string]any{"success": true, "message": ""})
	}
}

func (f *fixture) open(email, password string, role int) error {
	_, err := f.store.db.Exec(context.Background(), "insert into users (email, password, role) values ($1, $2, $3)", email, password, role)
	return err
}

func (f *fixture) accounts() (count int) {
	require.NoError(f.t, f.store.db.QueryRow(context.Background(), "select count(*) from users").Scan(&count))
	return count
}

func (f *fixture) call(method, target, body, token string) (int, map[string]any) {
	r := httptest.NewRequest(method, target, strings.NewReader(body))
	if token != "" {
		r.Header.Set("Authorization", "Bearer "+token)
	}
	w := httptest.NewRecorder()
	f.gate.ServeHTTP(w, r)
	raw, err := io.ReadAll(w.Body)
	require.NoError(f.t, err)
	var decoded map[string]any
	require.NoError(f.t, json.Unmarshal(raw, &decoded), string(raw))
	return w.Code, decoded
}

func (f *fixture) invite(body string) (id int64, code string) {
	_, reply := f.call("POST", "/api/portal/admin/invites", body, "a.root.jwt")
	require.Equal(f.t, true, reply["success"], reply)
	data := reply["data"].(map[string]any)
	return int64(data["id"].(float64)), data["code"].(string)
}

func (f *fixture) register(email, emailed, code string) map[string]any {
	body, err := json.Marshal(map[string]string{"username": "u", "password": "a long passphrase",
		"email": email, "verification_code": emailed, "invite_code": code})
	require.NoError(f.t, err)
	_, reply := f.call("POST", "/api/user/register", string(body), "")
	return reply
}

func TestCodeOpensOneAccountForAnyAddress(t *testing.T) {
	f := newFixture(t)
	_, code := f.invite(`{"max_uses":1}`)

	assert.Equal(t, false, f.register("bob@example.com", "wrong", code)["success"], "a mistyped emailed code")
	assert.Equal(t, true, f.register("bob@example.com", "right", strings.ToLower(code))["success"], "and spends nothing")
	assert.Equal(t, msgInvalidCode, f.register("eve@example.com", "right", code)["message"])
	assert.Equal(t, 1, f.accounts())
}

func TestCodeIsNotSpentTwiceAtOnce(t *testing.T) {
	f := newFixture(t)
	_, code := f.invite(`{"max_uses":1}`)

	var wait sync.WaitGroup
	for i := range 8 {
		wait.Go(func() { f.register("p"+strconv.Itoa(i)+"@example.com", "right", code) })
	}
	wait.Wait()

	assert.Equal(t, 1, f.accounts())
}

func TestListedAddressesNeedNoCode(t *testing.T) {
	f := newFixture(t)
	f.invite(`{"email":" Ann@Example.com "}`)
	f.invite(`{"email":"@partner.com"}`)

	for email, opened := range map[string]bool{
		"ann@example.com": true, "anyone@partner.com": true,
		"other@example.com": false, "x@sub.partner.com": false, "x@partner.com.evil.com": false,
	} {
		assert.Equal(t, opened, f.register(email, "right", "")["success"], email)
	}
}

func TestExpiredAndRemovedInvitations(t *testing.T) {
	f := newFixture(t)
	_, expired := f.invite(`{"days":1}`)
	f.invite(`{"email":"late@example.com","days":1}`)
	_, err := f.store.db.Exec(context.Background(), "update portal.invites set expires_at = now() - interval '1 second'")
	require.NoError(t, err)
	id, removed := f.invite(`{}`)
	f.call("DELETE", "/api/portal/admin/invites/"+strconv.FormatInt(id, 10), "", "a.root.jwt")

	assert.Equal(t, msgInvalidCode, f.register("a@example.com", "right", expired)["message"])
	assert.Equal(t, msgInvalidCode, f.register("a@example.com", "right", removed)["message"])
	assert.Equal(t, false, f.register("late@example.com", "right", "")["success"])
	assert.Equal(t, 0, f.accounts())
}

// Someone outside must not learn who is invited.
func TestAnswersDoNotTellWhoIsInvited(t *testing.T) {
	f := newFixture(t)
	f.invite(`{"email":"ann@example.com"}`)
	ask := func(email, rest, code string) (reply map[string]any) {
		r := httptest.NewRequest("GET", "/api/verification?email="+email+rest, nil)
		r.Header.Set(codeHeader, code)
		w := httptest.NewRecorder()
		f.gate.ServeHTTP(w, r)
		require.NoError(t, json.Unmarshal(w.Body.Bytes(), &reply))
		return reply
	}

	for _, try := range [][2]string{{"&turnstile=human", ""}, {"", ""}, {"&turnstile=human", "NOPE"}} {
		assert.Equal(t, ask("ann@example.com", try[0], try[1]), ask("eve@example.com", try[0], try[1]), try)
	}
	assert.Equal(t, f.register("ann@example.com", "wrong", ""), f.register("eve@example.com", "wrong", ""))
	assert.Equal(t, []string{"ann@example.com"}, f.mailed, "and only the invited get an email")
}

// new-api stores an empty password for an account made by signing in with Google.
func TestOnlyAccountsWithAPasswordNeedAnInvitation(t *testing.T) {
	f := newFixture(t)

	assert.NoError(t, f.open("eve@gmail.com", "", 1))
	assert.ErrorContains(t, f.open("bob@gmail.com", "hash", 1), "PORTAL_INVITE_REQUIRED")
	assert.Equal(t, 1, f.accounts())
}

func TestRegisterReadsFieldsAsNewAPIDoes(t *testing.T) {
	f := newFixture(t)
	f.invite(`{"email":"ann@example.com"}`)

	f.call("POST", "/api/user/register", `{"username":"u","password":"a long passphrase","verification_code":"right",
		"email":"ann@example.com","Email":"eve@example.com"}`, "")

	assert.Equal(t, 0, f.accounts())
}

func TestSignUpWaitsForEmailVerification(t *testing.T) {
	f := newFixture(t)
	_, code := f.invite(`{}`)
	_, err := f.store.db.Exec(context.Background(), "update options set value = 'false'")
	require.NoError(t, err)

	assert.Equal(t, msgNeedsVerified, f.register("a@example.com", "right", code)["message"])
	assert.Equal(t, 0, f.accounts())
}

func TestInviteOnlyCanBeSwitchedOff(t *testing.T) {
	f := newFixture(t)
	f.call("PUT", "/api/portal/admin/settings", `{"invite_only":false}`, "a.root.jwt")

	assert.Equal(t, true, f.register("anyone@example.com", "right", "")["success"])
}

func TestAdministratorsStillOpenAccounts(t *testing.T) {
	f := newFixture(t)

	assert.NoError(t, f.open("", "hash", 1), "made in the admin interface, without an address")
	assert.NoError(t, f.open("root@example.com", "hash", 100))
}

func TestOnlySignedInAdministratorsManageInvitations(t *testing.T) {
	f := newFixture(t)

	for token, want := range map[string]int{
		"a.root.jwt": http.StatusOK, "a.user.jwt": http.StatusForbidden, "a.stale.jwt": http.StatusUnauthorized,
		"personal-access-token": http.StatusUnauthorized, "": http.StatusUnauthorized,
	} {
		status, _ := f.call("GET", "/api/portal/admin/invites", "", token)
		assert.Equal(t, want, status, token)
	}
}

func (f *fixture) listed() (code string) {
	_, reply := f.call("GET", "/api/portal/admin/invites", "", "a.root.jwt")
	return reply["data"].(map[string]any)["invites"].([]any)[0].(map[string]any)["code"].(string)
}

func TestCodesCanBeCopiedLaterButAreStoredEncrypted(t *testing.T) {
	f := newFixture(t)
	_, code := f.invite(`{}`)

	assert.Equal(t, code, f.listed())
	var found bool
	require.NoError(t, f.store.db.QueryRow(context.Background(),
		"select position($1::bytea in code_sealed) > 0 from portal.invites", []byte(code)).Scan(&found))
	assert.False(t, found)
}

func TestCodesThatCannotBeShownStillWork(t *testing.T) {
	for name, change := range map[string]string{
		"made before codes were kept": "update portal.invites set code_sealed = null",
		"sealed with another secret":  "update portal.invites set code_sealed = decode(repeat('00', 60), 'hex')",
	} {
		t.Run(name, func(t *testing.T) {
			f := newFixture(t)
			_, code := f.invite(`{}`)
			_, err := f.store.db.Exec(context.Background(), change)
			require.NoError(t, err)

			assert.Empty(t, f.listed())
			assert.Equal(t, true, f.register("bob@example.com", "right", code)["success"])
		})
	}
}
