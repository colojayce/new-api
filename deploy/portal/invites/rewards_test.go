package main

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"sync"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func (f *fixture) exec(sql string, args ...any) {
	_, err := f.store.db.Exec(context.Background(), sql, args...)
	require.NoError(f.t, err)
}

func (f *fixture) number(sql string) (n int64) {
	require.NoError(f.t, f.store.db.QueryRow(context.Background(), sql).Scan(&n))
	return n
}

// withFriends opens accounts for ann (1), who invited bob (2) and cat (3), and
// for dan (4), who came alone. Codes 1 to 3 are theirs; code 4 is unused.
func withFriends(t *testing.T) *fixture {
	f := newFixture(t)
	f.exec(`insert into users (username, password, role, aff_code, inviter_id) values
		('ann', '', 1, 'Ab3d', 0), ('bob', '', 1, 'B', 1), ('cat', '', 1, 'C', 1), ('dan', '', 1, 'D', 0)`)
	f.exec(`insert into redemptions (name, status, quota, used_user_id, deleted_at) values
		('May', 3, 1000, 2, null), ('June', 3, 500, 3, now()), ('Alone', 3, 700, 4, null), ('Unused', 1, 900, 0, null)`)
	return f
}

func (f *fixture) reward(body string) map[string]any {
	_, reply := f.call("POST", "/api/portal/admin/rewards", body, "a.root.jwt")
	return reply
}

func (f *fixture) rewardList() map[string]any {
	_, reply := f.call("GET", "/api/portal/admin/rewards", "", "a.root.jwt")
	require.Equal(f.t, true, reply["success"], reply)
	return reply["data"].(map[string]any)
}

func (f *fixture) pending() int {
	return len(f.rewardList()["pending"].([]any))
}

func TestPersonalCodeOpensAnAccountAndBindsTheInviter(t *testing.T) {
	for _, inviteOnly := range []bool{true, false} {
		t.Run(fmt.Sprintf("invite only %t", inviteOnly), func(t *testing.T) {
			f := withFriends(t)
			f.call("PUT", "/api/portal/admin/settings", fmt.Sprintf(`{"invite_only":%t}`, inviteOnly), "a.root.jwt")

			assert.Equal(t, msgInvalidCode, f.register("eve@example.com", "right", "ab3d")["message"], "case counts")
			assert.Equal(t, true, f.register("eve@example.com", "right", "Ab3d")["success"])
			assert.EqualValues(t, 1, f.number("select inviter_id from users where email = 'eve@example.com'"))
		})
	}
}

func TestPersonalCodeOfSomeoneWhoWasStoppedInvitesNobody(t *testing.T) {
	for _, change := range []string{"status = 2", "deleted_at = now()"} {
		f := withFriends(t)
		f.exec("update users set " + change + " where id = 1")

		assert.Equal(t, msgInvalidCode, f.register("eve@example.com", "right", "Ab3d")["message"], change)
		_, err := f.store.db.Exec(context.Background(), "insert into users (email, password, role, inviter_id) values ('x@example.com', 'hash', 1, 1)")
		assert.ErrorContains(t, err, "PORTAL_INVITE_REQUIRED", change)
	}
}

func TestInviterIsTakenFromTheCheckedCodeOnly(t *testing.T) {
	f := withFriends(t)
	f.invite(`{"email":"eve@example.com"}`)

	_, reply := f.call("POST", "/api/user/register", `{"username":"u","password":"a long passphrase","email":"eve@example.com",
		"verification_code":"right","aff_code":"D"}`, "")

	assert.Equal(t, true, reply["success"])
	assert.EqualValues(t, 0, f.number("select inviter_id from users where email = 'eve@example.com'"))
}

func TestOnlyCodesRedeemedByInvitedPeopleAreListed(t *testing.T) {
	f := withFriends(t)

	var listed []string
	for _, one := range f.rewardList()["pending"].([]any) {
		code := one.(map[string]any)
		listed = append(listed, fmt.Sprint(code["name"], " ", code["amount"], ": ",
			code["inviter_username"], code["inviter_id"], " invited ", code["username"], code["user_id"]))
	}
	assert.ElementsMatch(t, []string{"May 1000: ann1 invited bob2", "June 500: ann1 invited cat3"}, listed,
		"also one cleared from new-api's list")
}

func TestRewardIsAddedOnce(t *testing.T) {
	f := withFriends(t)
	body := `{"redemption_id":1,"amount":75}`

	var wait sync.WaitGroup
	for range 8 {
		wait.Go(func() { f.reward(body) })
	}
	wait.Wait()

	assert.EqualValues(t, 75, f.number("select quota from users where id = 1"))
	assert.Equal(t, 1, f.pending(), "the other code is still to be decided on")
	assert.Equal(t, msgHandled, f.reward(body)["message"])
	done := f.rewardList()["rewards"].([]any)[0].(map[string]any)
	assert.Equal(t, []any{"ann", 1.0, "bob", 2.0, 1000.0, 75.0, "granted"}, []any{done["inviter_username"], done["inviter_id"],
		done["username"], done["user_id"], done["redeemed"], done["amount"], done["status"]})
	_, own := f.call("GET", "/api/portal/referral", "", "a.user.jwt")
	assert.Equal(t, map[string]any{"code": "Ab3d", "invited": 2.0, "rewarded": 75.0}, own["data"])
}

func TestRewardsThatMakeNoSenseChangeNothing(t *testing.T) {
	f := withFriends(t)

	for body, message := range map[string]string{
		`{"redemption_id":1,"amount":1001}`: msgTooMuch,
		`{"redemption_id":3,"amount":10}`:   msgHandled, // dan came alone
		`{"redemption_id":4,"amount":10}`:   msgHandled, // not used yet
		`{"redemption_id":99,"amount":10}`:  msgHandled,
		`{"redemption_id":1,"amount":-10}`:  msgInvalid,
		`{"amount":10}`:                     msgInvalid,
	} {
		assert.Equal(t, message, f.reward(body)["message"], body)
	}
	assert.EqualValues(t, 0, f.number("select sum(quota)::bigint from users"))
	assert.EqualValues(t, 0, f.number("select count(*) from portal.rewards"))
}

func TestRefusedRewardCanBeTriedAgain(t *testing.T) {
	f := withFriends(t)
	for _, refusal := range []http.HandlerFunc{
		func(w http.ResponseWriter, _ *http.Request) { refuse(w, http.StatusOK, "No permission") },
		func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusTooManyRequests) },
	} {
		f.manage = refusal
		assert.Equal(t, false, f.reward(`{"redemption_id":1,"amount":50}`)["success"])
		assert.Equal(t, 2, f.pending())
	}

	f.manage = nil
	assert.Equal(t, true, f.reward(`{"redemption_id":1,"amount":50}`)["success"])
}

// new-api may have added the balance and failed to say so.
func TestUnclearRewardWaitsForAnAdministrator(t *testing.T) {
	for added, pending := range map[bool]int{true: 1, false: 2} {
		t.Run(fmt.Sprintf("added %t", added), func(t *testing.T) {
			f := withFriends(t)
			f.manage = func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusBadGateway) }
			settle := func() any {
				_, reply := f.call("PUT", "/api/portal/admin/rewards/1", fmt.Sprintf(`{"added":%t}`, added), "a.root.jwt")
				return reply["message"]
			}

			assert.Equal(t, msgUnclear, f.reward(`{"redemption_id":1,"amount":50}`)["message"])
			assert.Equal(t, 1, f.pending(), "it is not offered again meanwhile")
			assert.Equal(t, msgStillBusy, settle())
			f.exec("update portal.rewards set created_at = now() - interval '2 minutes'")
			assert.Nil(t, settle())
			assert.Equal(t, pending, f.pending())
			assert.Equal(t, msgHandled, settle(), "and only once")
		})
	}
}

func TestDeclinedRewardCanBeTakenBackButAGrantedOneCannot(t *testing.T) {
	f := withFriends(t)
	assert.Equal(t, true, f.reward(`{"redemption_id":1,"amount":0}`)["success"])
	assert.Equal(t, true, f.reward(`{"redemption_id":2,"amount":25}`)["success"])
	assert.Equal(t, 0, f.pending())

	_, declined := f.call("PUT", "/api/portal/admin/rewards/1", `{"added":false}`, "a.root.jwt")
	_, granted := f.call("PUT", "/api/portal/admin/rewards/2", `{"added":false}`, "a.root.jwt")

	assert.Equal(t, true, declined["success"])
	assert.Equal(t, msgHandled, granted["message"])
	assert.Equal(t, 1, f.pending())
}

func TestOnlySignedInAdministratorsSeeAndGiveRewards(t *testing.T) {
	f := withFriends(t)

	for _, request := range []string{"GET /api/portal/admin/rewards", "POST /api/portal/admin/rewards", "PUT /api/portal/admin/rewards/1"} {
		method, path, _ := strings.Cut(request, " ")
		for token, want := range map[string]int{
			"a.user.jwt": http.StatusForbidden, "a.stale.jwt": http.StatusUnauthorized, "personal-access-token": http.StatusUnauthorized, "": http.StatusUnauthorized,
		} {
			status, _ := f.call(method, path, `{"redemption_id":1,"amount":50}`, token)
			assert.Equal(t, want, status, request+" "+token)
		}
	}
	status, _ := f.call("GET", "/api/portal/referral", "", "")
	assert.Equal(t, http.StatusUnauthorized, status)
}

func TestSuggestedPercentIsKeptApartFromInviteOnly(t *testing.T) {
	f := withFriends(t)
	assert.Equal(t, 5.0, f.rewardList()["percent"])

	f.call("PUT", "/api/portal/admin/settings", `{"reward_percent":7.5}`, "a.root.jwt")
	status, _ := f.call("PUT", "/api/portal/admin/settings", `{"reward_percent":101}`, "a.root.jwt")

	assert.Equal(t, http.StatusBadRequest, status)
	assert.Equal(t, 7.5, f.rewardList()["percent"])
	_, rules := f.call("GET", "/api/portal/sign-up", "", "")
	assert.Equal(t, map[string]any{"invite_only": true}, rules["data"])
}
