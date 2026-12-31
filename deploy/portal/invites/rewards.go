package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/jackc/pgx/v5"
)

const (
	redeemed = 3 // new-api's status of a used code

	// While new-api may still be answering, nobody can decide what it answered.
	// Longer than the client waits.
	settleAfter = time.Minute

	msgHandled   = "This has been handled already. The list is up to date again."
	msgTooMuch   = "The reward cannot be more than what was redeemed."
	msgUnclear   = "It is not clear whether the balance was added. Check the person's balance, then settle it in the history."
	msgStillBusy = "This reward is still being added. Try again in a minute."
)

var (
	errHandled = errors.New("already handled")
	errTooMuch = errors.New("more than was redeemed")
)

// redemption is a code used by someone who was invited.
type redemption struct {
	ID              int64  `json:"id"`
	Name            string `json:"name"`
	Amount          int64  `json:"amount"`
	RedeemedAt      int64  `json:"redeemed_at"`
	UserID          int64  `json:"user_id"`
	Username        string `json:"username"`
	InviterID       int64  `json:"inviter_id"`
	InviterUsername string `json:"inviter_username"`
	InviterActive   bool   `json:"inviter_active"`
}

type reward struct {
	ID              int64     `json:"id"`
	Amount          int64     `json:"amount"`
	Status          string    `json:"status"`
	CreatedAt       time.Time `json:"created_at"`
	InviterID       int64     `json:"inviter_id"`
	InviterUsername string    `json:"inviter_username"`
	// 0 and "" once new-api has erased the account.
	UserID   int64  `json:"user_id"`
	Username string `json:"username"`
	Redeemed int64  `json:"redeemed"`
}

func (s *store) rewardPercent(ctx context.Context) (percent float64, err error) {
	err = s.db.QueryRow(ctx, "select reward_percent::float8 from portal.settings").Scan(&percent)
	return percent, err
}

// undecided are the codes to decide on. They count even after new-api's list
// was cleared of used ones, which only marks them as deleted.
func (s *store) undecided(ctx context.Context) ([]redemption, error) {
	rows, err := s.db.Query(ctx, `select r.id, coalesce(r.name, ''), r.quota, r.redeemed_time,
			u.id, u.username, i.id, i.username, i.status = 1 and i.deleted_at is null
		from redemptions r join users u on u.id = r.used_user_id join users i on i.id = u.inviter_id
		where r.status = $1 and not exists (select from portal.rewards where redemption_id = r.id)
		order by r.redeemed_time desc, r.id desc`, redeemed)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[redemption])
}

func (s *store) rewards(ctx context.Context) ([]reward, error) {
	// What is unclear must be settled, however long ago it was.
	rows, err := s.db.Query(ctx, `select w.id, w.amount, w.status, w.created_at,
			w.inviter_id, coalesce(i.username, ''), coalesce(u.id, 0), coalesce(u.username, ''), coalesce(r.quota, 0)
		from portal.rewards w
		left join users i on i.id = w.inviter_id
		left join redemptions r on r.id = w.redemption_id
		left join users u on u.id = r.used_user_id
		where w.status = 'sending' or w.id > (select coalesce(max(id), 0) - 200 from portal.rewards)
		order by w.status = 'sending' desc, w.id desc`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[reward])
}

// decide keeps what was decided on a redeemed code, before any balance changes.
func (s *store) decide(ctx context.Context, redemptionID, amount int64, adminID int) (id, inviterID int64, err error) {
	var most int64
	err = s.db.QueryRow(ctx, `select i.id, r.quota
		from redemptions r join users u on u.id = r.used_user_id join users i on i.id = u.inviter_id
		where r.id = $1 and r.status = $2`, redemptionID, redeemed).Scan(&inviterID, &most)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, 0, errHandled
	}
	if err != nil {
		return 0, 0, err
	}
	if amount > most {
		return 0, 0, errTooMuch
	}
	status := "sending"
	if amount == 0 {
		status = "declined"
	}
	err = s.db.QueryRow(ctx, `insert into portal.rewards (redemption_id, inviter_id, amount, status, admin_id)
		values ($1, $2, $3, $4, $5) returning id`, redemptionID, inviterID, amount, status, adminID).Scan(&id)
	if isDuplicate(err) {
		return 0, 0, errHandled
	}
	return id, inviterID, err
}

func (s *store) markGranted(ctx context.Context, id int64) (changed bool, err error) {
	tag, err := s.db.Exec(ctx, "update portal.rewards set status = 'granted' where id = $1 and status = 'sending'", id)
	return tag.RowsAffected() == 1, err
}

// withdraw forgets a decision that changed no balance, so its code is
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
	pending, err := g.store.undecided(r.Context())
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
		"percent": percent, "pending": pending, "rewards": rewards,
	}})
}

// addReward adds to an inviter's balance through new-api, which logs it and
// keeps its cache right. An amount of 0 declines a reward.
func (g *gate) addReward(w http.ResponseWriter, r *http.Request, adminID int) {
	var form struct {
		RedemptionID int64 `json:"redemption_id"`
		Amount       int64 `json:"amount"`
	}
	err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody)).Decode(&form)
	if err != nil || form.RedemptionID <= 0 || form.Amount < 0 {
		refuse(w, http.StatusBadRequest, msgInvalid)
		return
	}
	// From here on a closed browser must not leave it half done.
	ctx := context.WithoutCancel(r.Context())
	id, inviterID, err := g.store.decide(ctx, form.RedemptionID, form.Amount, adminID)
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
		log.Printf("administrator %d declined reward %d for user %d", adminID, id, inviterID)
		answer(w, http.StatusOK, map[string]any{"success": true})
		return
	}

	status, reply, err := g.ask(ctx, r, http.MethodPost, "/api/user/manage", map[string]any{
		"id": inviterID, "action": "add_quota", "mode": "add", "value": form.Amount,
	}, nil)
	refused := status >= 400 && status < 500 || err == nil && !reply.Success && status < 500
	if refused {
		log.Printf("new-api refused reward %d for user %d", id, inviterID)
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
		log.Printf("reward %d for user %d is unclear: status %d: %v", id, inviterID, status, err)
		refuse(w, http.StatusOK, msgUnclear)
		return
	}
	log.Printf("administrator %d granted reward %d of %d to user %d", adminID, id, form.Amount, inviterID)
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
