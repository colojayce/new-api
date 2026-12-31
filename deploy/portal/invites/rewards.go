package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"slices"
	"strconv"
	"time"

	"github.com/jackc/pgx/v5"
)

const (
	redeemed = 3 // new-api's status of a used code

	// While new-api may still be answering, nobody can decide what it answered.
	// Longer than the client waits.
	settleAfter = time.Minute

	msgHandled   = "Some of these codes have been handled already. The list is up to date again."
	msgTooMuch   = "The reward cannot be more than what was redeemed."
	msgUnclear   = "It is not clear whether the balance was added. Check the person's balance, then settle it in the history."
	msgStillBusy = "This reward is still being added. Try again in a minute."
)

var (
	errHandled = errors.New("already handled")
	errTooMuch = errors.New("more than was redeemed")
)

type redemption struct {
	ID         int64  `json:"id"`
	UserID     int64  `json:"user_id"`
	Username   string `json:"username"`
	Name       string `json:"name"`
	Amount     int64  `json:"amount"`
	RedeemedAt int64  `json:"redeemed_at"`
}

type inviter struct {
	ID       int64        `json:"id"`
	Username string       `json:"username"`
	Active   bool         `json:"active"`
	Invited  int          `json:"invited"`
	Redeemed int64        `json:"redeemed"`
	Rewarded int64        `json:"rewarded"`
	Pending  []redemption `json:"pending" db:"-"`
}

type reward struct {
	ID        int64     `json:"id"`
	InviterID int64     `json:"inviter_id"`
	Username  string    `json:"username"`
	Amount    int64     `json:"amount"`
	Status    string    `json:"status"`
	Codes     int       `json:"codes"`
	Redeemed  int64     `json:"redeemed"`
	CreatedAt time.Time `json:"created_at"`
}

func (s *store) rewardPercent(ctx context.Context) (percent float64, err error) {
	err = s.db.QueryRow(ctx, "select reward_percent::float8 from portal.settings").Scan(&percent)
	return percent, err
}

// inviters are the people who invited someone, those with something to decide
// first. Codes count even after new-api's list was cleared of used ones, which
// only marks them as deleted.
func (s *store) inviters(ctx context.Context) ([]inviter, error) {
	rows, err := s.db.Query(ctx, `select i.id, i.username, i.status = 1 and i.deleted_at is null,
			count(distinct u.id),
			coalesce(sum(r.quota), 0)::bigint,
			(select coalesce(sum(amount), 0)::bigint from portal.rewards
				where inviter_id = i.id and status = 'granted')
		from users u join users i on i.id = u.inviter_id
		left join redemptions r on r.used_user_id = u.id and r.status = $1
		group by i.id order by i.id`, redeemed)
	if err != nil {
		return nil, err
	}
	inviters, err := pgx.CollectRows(rows, pgx.RowToStructByPos[inviter])
	if err != nil {
		return nil, err
	}

	pending := map[int64][]redemption{}
	rows, err = s.db.Query(ctx, `select u.inviter_id, r.id, u.id, u.username, coalesce(r.name, ''), r.quota, r.redeemed_time
		from redemptions r join users u on u.id = r.used_user_id
		where r.status = $1 and u.inviter_id <> 0
			and not exists (select from portal.reward_redemptions where redemption_id = r.id)
		order by r.redeemed_time desc, r.id desc`, redeemed)
	if err != nil {
		return nil, err
	}
	var inviterID int64
	var one redemption
	_, err = pgx.ForEachRow(rows, []any{&inviterID, &one.ID, &one.UserID, &one.Username, &one.Name, &one.Amount, &one.RedeemedAt}, func() error {
		pending[inviterID] = append(pending[inviterID], one)
		return nil
	})
	if err != nil {
		return nil, err
	}
	for i := range inviters {
		inviters[i].Pending = pending[inviters[i].ID]
		if inviters[i].Pending == nil {
			inviters[i].Pending = []redemption{}
		}
	}
	slices.SortStableFunc(inviters, func(a, b inviter) int {
		return min(len(b.Pending), 1) - min(len(a.Pending), 1)
	})
	return inviters, nil
}

func (s *store) rewards(ctx context.Context) ([]reward, error) {
	// What is unclear must be settled, however long ago it was.
	rows, err := s.db.Query(ctx, `select w.id, w.inviter_id, coalesce(i.username, ''), w.amount, w.status,
			count(r.id), coalesce(sum(r.quota), 0)::bigint, w.created_at
		from portal.rewards w
		left join users i on i.id = w.inviter_id
		left join portal.reward_redemptions c on c.reward_id = w.id
		left join redemptions r on r.id = c.redemption_id
		where w.status = 'sending' or w.id > (select coalesce(max(id), 0) - 200 from portal.rewards)
		group by w.id, i.username order by w.status = 'sending' desc, w.id desc`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[reward])
}

// decide keeps what was decided on some redeemed codes, before any balance
// changes. All of them must be this inviter's and undecided.
func (s *store) decide(ctx context.Context, inviterID int64, codes []int64, amount int64, adminID int) (id int64, err error) {
	err = pgx.BeginFunc(ctx, s.db, func(tx pgx.Tx) error {
		var found int
		var sum int64
		err := tx.QueryRow(ctx, `select count(*), coalesce(sum(r.quota), 0)::bigint
			from redemptions r join users u on u.id = r.used_user_id
			where r.id = any($1) and r.status = $2 and u.inviter_id = $3`,
			codes, redeemed, inviterID).Scan(&found, &sum)
		if err != nil {
			return err
		}
		if found != len(codes) {
			return errHandled
		}
		if amount > sum {
			return errTooMuch
		}
		status := "sending"
		if amount == 0 {
			status = "declined"
		}
		err = tx.QueryRow(ctx, `insert into portal.rewards (inviter_id, amount, status, admin_id)
			values ($1, $2, $3, $4) returning id`, inviterID, amount, status, adminID).Scan(&id)
		if err != nil {
			return err
		}
		_, err = tx.Exec(ctx, `insert into portal.reward_redemptions (redemption_id, reward_id)
			select code, $2 from unnest($1::bigint[]) code`, codes, id)
		if isDuplicate(err) {
			return errHandled
		}
		return err
	})
	return id, err
}

func (s *store) markGranted(ctx context.Context, id int64) (changed bool, err error) {
	tag, err := s.db.Exec(ctx, "update portal.rewards set status = 'granted' where id = $1 and status = 'sending'", id)
	return tag.RowsAffected() == 1, err
}

// withdraw forgets a decision that changed no balance, so its codes are
// undecided again.
func (s *store) withdraw(ctx context.Context, id int64) (changed bool, err error) {
	tag, err := s.db.Exec(ctx, "delete from portal.rewards where id = $1 and status in ('sending', 'declined')", id)
	return tag.RowsAffected() == 1, err
}

func (s *store) stillBusy(ctx context.Context, id int64) (busy bool, err error) {
	err = s.db.QueryRow(ctx, `select exists (select from portal.rewards
		where id = $1 and status = 'sending' and created_at > $2)`, id, time.Now().Add(-settleAfter)).Scan(&busy)
	return busy, err
}

func (s *store) referral(ctx context.Context, userID int) (invited int, rewarded int64, err error) {
	err = s.db.QueryRow(ctx, `select (select count(*) from users where inviter_id = $1),
		(select coalesce(sum(amount), 0)::bigint from portal.rewards where inviter_id = $1 and status = 'granted')`,
		userID).Scan(&invited, &rewarded)
	return invited, rewarded, err
}

// ownReferral tells people their code and how many used it, but not who.
func (g *gate) ownReferral(w http.ResponseWriter, r *http.Request, self account) {
	code := self.AffCode
	if code == "" {
		// The first account has none until it is asked for.
		_, reply, err := g.ask(r.Context(), r, http.MethodGet, "/api/user/aff", nil, &code)
		if err != nil || !reply.Success {
			unavailable(w, "asking for a personal code", err)
			return
		}
	}
	invited, rewarded, err := g.store.referral(r.Context(), self.ID)
	if err != nil {
		unavailable(w, "reading a referral", err)
		return
	}
	answer(w, http.StatusOK, map[string]any{"success": true, "data": map[string]any{
		"code": code, "invited": invited, "rewarded": rewarded,
	}})
}

func (g *gate) listRewards(w http.ResponseWriter, r *http.Request, _ int) {
	percent, err := g.store.rewardPercent(r.Context())
	if err != nil {
		unavailable(w, "listing rewards", err)
		return
	}
	inviters, err := g.store.inviters(r.Context())
	if err != nil {
		unavailable(w, "listing rewards", err)
		return
	}
	rewards, err := g.store.rewards(r.Context())
	if err != nil {
		unavailable(w, "listing rewards", err)
		return
	}
	answer(w, http.StatusOK, map[string]any{"success": true, "data": map[string]any{
		"percent": percent, "inviters": inviters, "rewards": rewards,
	}})
}

// addReward adds to an inviter's balance through new-api, which logs it and
// keeps its cache right. An amount of 0 declines a reward.
func (g *gate) addReward(w http.ResponseWriter, r *http.Request, adminID int) {
	var form struct {
		InviterID   int64   `json:"inviter_id"`
		Redemptions []int64 `json:"redemptions"`
		Amount      int64   `json:"amount"`
	}
	err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody)).Decode(&form)
	slices.Sort(form.Redemptions)
	form.Redemptions = slices.Compact(form.Redemptions)
	if err != nil || form.InviterID <= 0 || form.Amount < 0 || len(form.Redemptions) == 0 {
		refuse(w, http.StatusBadRequest, msgInvalid)
		return
	}
	// From here on a closed browser must not leave it half done.
	ctx := context.WithoutCancel(r.Context())
	id, err := g.store.decide(ctx, form.InviterID, form.Redemptions, form.Amount, adminID)
	switch {
	case errors.Is(err, errHandled):
		refuse(w, http.StatusOK, msgHandled)
		return
	case errors.Is(err, errTooMuch):
		refuse(w, http.StatusOK, msgTooMuch)
		return
	case err != nil:
		unavailable(w, "keeping a reward", err)
		return
	}
	if form.Amount == 0 {
		log.Printf("administrator %d declined reward %d for user %d", adminID, id, form.InviterID)
		answer(w, http.StatusOK, map[string]any{"success": true})
		return
	}

	status, reply, err := g.ask(ctx, r, http.MethodPost, "/api/user/manage", map[string]any{
		"id": form.InviterID, "action": "add_quota", "mode": "add", "value": form.Amount,
	}, nil)
	refused := status >= 400 && status < 500 || err == nil && !reply.Success && status < 500
	if refused {
		log.Printf("new-api refused reward %d for user %d", id, form.InviterID)
		if _, err := g.store.withdraw(ctx, id); err != nil {
			unavailable(w, "withdrawing a reward", err)
			return
		}
		if reply.Message == "" {
			reply.Message = msgUnavailable
			reply.MessageKey = msgUnavailable
		}
		answer(w, http.StatusOK, map[string]any{"success": false, "message": reply.Message,
			"message_key": reply.MessageKey, "message_params": reply.MessageParams})
		return
	}
	if err == nil && reply.Success {
		_, err = g.store.markGranted(ctx, id)
	}
	if err != nil || !reply.Success {
		log.Printf("reward %d for user %d is unclear: status %d: %v", id, form.InviterID, status, err)
		refuse(w, http.StatusOK, msgUnclear)
		return
	}
	log.Printf("administrator %d granted reward %d of %d to user %d", adminID, id, form.Amount, form.InviterID)
	answer(w, http.StatusOK, map[string]any{"success": true})
}

// settleReward closes an unclear reward by what the administrator saw, or takes
// back a declined one. It changes no balance.
func (g *gate) settleReward(w http.ResponseWriter, r *http.Request, adminID int) {
	var form struct {
		Added *bool `json:"added"`
	}
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err == nil {
		err = json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody)).Decode(&form)
	}
	if err != nil || form.Added == nil {
		refuse(w, http.StatusBadRequest, msgInvalid)
		return
	}
	busy, err := g.store.stillBusy(r.Context(), id)
	if err != nil {
		unavailable(w, "settling a reward", err)
		return
	}
	if busy {
		refuse(w, http.StatusOK, msgStillBusy)
		return
	}
	settle := g.store.withdraw
	if *form.Added {
		settle = g.store.markGranted
	}
	changed, err := settle(r.Context(), id)
	if err != nil {
		unavailable(w, "settling a reward", err)
		return
	}
	if !changed {
		refuse(w, http.StatusOK, msgHandled)
		return
	}
	log.Printf("administrator %d settled reward %d, added: %t", adminID, id, *form.Added)
	answer(w, http.StatusOK, map[string]any{"success": true})
}
