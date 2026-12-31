package main

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"net/http/httputil"
	"net/mail"
	"net/url"
	"strconv"
	"strings"
	"time"
)

const (
	maxBody = 64 << 10
	// A header, because addresses end up in logs.
	codeHeader = "X-Invite-Code"

	// Texts are keys of the portal's translations.
	msgInvalidCode   = "This invitation code is wrong, used up or expired."
	msgInvalidEmail  = "Please enter a valid email address"
	msgInvalid       = "Invalid parameters"
	msgNeedsVerified = "Sign-up is not ready yet. The administrator has to switch on email verification."
	msgUnavailable   = "Please try again later."
	msgExists        = "This address is already on the list."
)

type gate struct {
	store   *store
	backend *url.URL
	proxy   *httputil.ReverseProxy
	client  *http.Client
}

func newGate(s *store, backend *url.URL) http.Handler {
	g := &gate{store: s, backend: backend, client: &http.Client{Timeout: 10 * time.Second}}
	g.proxy = &httputil.ReverseProxy{Rewrite: g.rewrite}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		if err := s.db.Ping(r.Context()); err != nil {
			w.WriteHeader(http.StatusServiceUnavailable)
		}
	})
	mux.HandleFunc("GET /api/verification", g.sendCode)
	mux.HandleFunc("POST /api/user/register", g.register)
	mux.HandleFunc("GET /api/portal/sign-up", g.signUpRules)
	mux.HandleFunc("GET /api/portal/admin/invites", g.admin(g.listInvites))
	mux.HandleFunc("POST /api/portal/admin/invites", g.admin(g.addInvite))
	mux.HandleFunc("DELETE /api/portal/admin/invites/{id}", g.admin(g.removeInvite))
	mux.HandleFunc("PUT /api/portal/admin/settings", g.admin(g.changeSettings))
	mux.HandleFunc("GET /api/portal/referral", g.signedIn(g.ownReferral))
	mux.HandleFunc("GET /api/portal/admin/rewards", g.admin(g.listRewards))
	mux.HandleFunc("POST /api/portal/admin/rewards", g.admin(g.addReward))
	mux.HandleFunc("PUT /api/portal/admin/rewards/{id}", g.admin(g.settleReward))
	return mux
}

func (g *gate) rewrite(p *httputil.ProxyRequest) {
	p.SetURL(g.backend)
	p.Out.Host = p.In.Host
	// nginx has set this to the visitor's address; new-api limits by it.
	p.Out.Header["X-Forwarded-For"] = p.In.Header["X-Forwarded-For"]
	p.Out.Header.Del("Accept-Encoding")
}

func answer(w http.ResponseWriter, status int, body map[string]any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(body)
}

// refusal has the shape of new-api's own, where the key is what gets translated.
func refusal(message string) map[string]any {
	return map[string]any{"success": false, "message": message, "message_key": message}
}

func refuse(w http.ResponseWriter, status int, message string) {
	answer(w, status, refusal(message))
}

func unavailable(w http.ResponseWriter, action string, err error) {
	log.Printf("%s: %v", action, err)
	refuse(w, http.StatusServiceUnavailable, msgUnavailable)
}

func validEmail(email string) bool {
	parsed, err := mail.ParseAddress(email)
	return err == nil && parsed.Address == email && strings.Count(email, "@") == 1
}

type admission int

const (
	notInvited admission = iota
	badCode
	unverified
	admitted
)

// admit decides whether an address may sign up, and with which code. A code is
// looked at first: a wrong one gets the same answer whether or not the address
// is on the list. The invitation is 0 when the code is that of a person.
func (g *gate) admit(r *http.Request, email, code string) (admission, int64, error) {
	inviteOnly, err := g.store.inviteOnly(r.Context())
	if err != nil {
		return notInvited, 0, err
	}
	if inviteOnly {
		verified, err := g.store.emailVerified(r.Context())
		if err != nil {
			return notInvited, 0, err
		}
		if !verified {
			return unverified, 0, nil
		}
	}
	if code != "" {
		id, err := g.store.usableCode(r.Context(), code)
		if err != nil || id != 0 {
			return admitted, id, err
		}
		personal, err := g.store.personalCode(r.Context(), code)
		if err != nil || !personal {
			return badCode, 0, err
		}
		return admitted, 0, nil
	}
	if !inviteOnly {
		return admitted, 0, nil
	}
	invited, err := g.store.emailInvited(r.Context(), email)
	if err != nil || !invited {
		return notInvited, 0, err
	}
	return admitted, 0, nil
}

// sendCode asks new-api to email a code, to invited addresses only.
func (g *gate) sendCode(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	email := normalizeEmail(query.Get("email"))
	if !validEmail(email) {
		refuse(w, http.StatusOK, msgInvalidEmail)
		return
	}
	result, _, err := g.admit(r, email, strings.TrimSpace(r.Header.Get(codeHeader)))
	r.Header.Del(codeHeader)
	if err != nil {
		unavailable(w, "sending a code", err)
		return
	}
	forward := url.Values{"email": {email}, "turnstile": {query.Get("turnstile")}}
	proxy := g.proxy
	switch result {
	case badCode:
		refuse(w, http.StatusOK, msgInvalidCode)
		return
	case unverified:
		refuse(w, http.StatusOK, msgNeedsVerified)
		return
	case notInvited:
		// Whether an address is on the list stays private. new-api still checks
		// the visitor, but gets no address, and its complaint about that becomes
		// the answer an invited address gets.
		forward.Set("email", "")
		proxy = &httputil.ReverseProxy{Rewrite: g.rewrite, ModifyResponse: hideMissingAddress}
	}
	r.URL.RawQuery = forward.Encode()
	proxy.ServeHTTP(w, r)
}

func hideMissingAddress(response *http.Response) error {
	raw, err := io.ReadAll(io.LimitReader(response.Body, 1<<20))
	if err != nil {
		return err
	}
	response.Body.Close()
	var body map[string]any
	if json.Unmarshal(raw, &body) == nil && body["code"] == "EMAIL_ADDRESS_REJECTED" {
		raw = []byte(`{"message":"","success":true}`)
		response.StatusCode = http.StatusOK
		response.Status = ""
	}
	response.Body = io.NopCloser(bytes.NewReader(raw))
	response.ContentLength = int64(len(raw))
	response.Header.Set("Content-Length", strconv.Itoa(len(raw)))
	return nil
}

func (g *gate) register(w http.ResponseWriter, r *http.Request) {
	// Rebuilt from these fields, never passed on as it came: another spelling
	// of a field could otherwise mean something else to new-api.
	var form struct {
		Username         string `json:"username"`
		Password         string `json:"password"`
		Email            string `json:"email"`
		VerificationCode string `json:"verification_code"`
		AffCode          string `json:"aff_code,omitempty"`
		InviteCode       string `json:"invite_code,omitempty"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody)).Decode(&form); err != nil {
		refuse(w, http.StatusBadRequest, msgInvalid)
		return
	}
	inviteOnly, err := g.store.inviteOnly(r.Context())
	if err != nil {
		unavailable(w, "signing up", err)
		return
	}
	code := strings.TrimSpace(form.InviteCode)
	form.InviteCode = ""
	form.AffCode = ""
	form.Email = normalizeEmail(form.Email)
	if inviteOnly || code != "" {
		if inviteOnly && !validEmail(form.Email) {
			refuse(w, http.StatusOK, msgInvalidEmail)
			return
		}
		result, inviteID, err := g.admit(r, form.Email, code)
		if err == nil && inviteID != 0 && inviteOnly {
			err = g.store.claim(r.Context(), form.Email, inviteID)
		}
		if err != nil {
			unavailable(w, "signing up", err)
			return
		}
		switch result {
		case badCode:
			refuse(w, http.StatusOK, msgInvalidCode)
			return
		case unverified:
			refuse(w, http.StatusOK, msgNeedsVerified)
			return
		case notInvited:
			// Fails in new-api like a mistyped code would, so the list stays private.
			form.VerificationCode = "-"
		case admitted:
			if inviteID == 0 {
				form.AffCode = code // new-api finds the inviter by it.
			}
		}
	}
	body, err := json.Marshal(form)
	if err != nil {
		unavailable(w, "signing up", err)
		return
	}
	r.Body = io.NopCloser(bytes.NewReader(body))
	r.ContentLength = int64(len(body))
	r.Header.Set("Content-Type", "application/json")
	g.proxy.ServeHTTP(w, r)
}

func (g *gate) signUpRules(w http.ResponseWriter, r *http.Request) {
	inviteOnly, err := g.store.inviteOnly(r.Context())
	if err != nil {
		unavailable(w, "reading the sign-up rules", err)
		return
	}
	answer(w, http.StatusOK, map[string]any{"success": true, "data": map[string]any{"invite_only": inviteOnly}})
}

const roleAdmin = 10

type account struct {
	ID      int    `json:"id"`
	Role    int    `json:"role"`
	AffCode string `json:"aff_code"`
}

type accountHandler func(w http.ResponseWriter, r *http.Request, self account)

// signedIn lets a request through when new-api knows the account behind it.
func (g *gate) signedIn(next accountHandler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		// Signed-in browsers only: a personal access token can be limited to
		// some interfaces, and new-api knows no limit for this one.
		token, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok || strings.Count(token, ".") != 2 {
			answer(w, http.StatusUnauthorized, map[string]any{"success": false, "code": "AUTH_UNAUTHORIZED", "message": "Unauthorized, invalid access token"})
			return
		}
		var self account
		status, reply, err := g.ask(r.Context(), r, http.MethodGet, "/api/user/self", nil, &self)
		if status == http.StatusUnauthorized || (err == nil && !reply.Success) {
			answer(w, http.StatusUnauthorized, map[string]any{"success": false, "code": "AUTH_UNAUTHORIZED", "message": "Unauthorized, invalid access token"})
			return
		}
		if err != nil || status != http.StatusOK {
			unavailable(w, "checking an account", err)
			return
		}
		next(w, r, self)
	}
}

type adminHandler func(w http.ResponseWriter, r *http.Request, adminID int)

func (g *gate) admin(next adminHandler) http.HandlerFunc {
	return g.signedIn(func(w http.ResponseWriter, r *http.Request, self account) {
		if self.Role < roleAdmin {
			refuse(w, http.StatusForbidden, "Not available here")
			return
		}
		next(w, r, self.ID)
	})
}

type reply struct {
	Success       bool            `json:"success"`
	Message       string          `json:"message"`
	MessageKey    string          `json:"message_key,omitempty"`
	MessageParams json.RawMessage `json:"message_params,omitempty"`
	Data          json.RawMessage `json:"data"`
}

// ask calls new-api as the person who sent r. An error means that its answer
// is not known.
func (g *gate) ask(ctx context.Context, r *http.Request, method, path string, body, data any) (status int, answered reply, err error) {
	var content io.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			return 0, answered, err
		}
		content = bytes.NewReader(raw)
	}
	request, err := http.NewRequestWithContext(ctx, method, g.backend.JoinPath(path).String(), content)
	if err != nil {
		return 0, answered, err
	}
	request.Header.Set("Authorization", r.Header.Get("Authorization"))
	request.Header.Set("Content-Type", "application/json")
	request.Header["X-Forwarded-For"] = r.Header["X-Forwarded-For"]
	response, err := g.client.Do(request)
	if err != nil {
		return 0, answered, err
	}
	defer response.Body.Close()
	err = json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(&answered)
	if err == nil && answered.Success && data != nil {
		err = json.Unmarshal(answered.Data, data)
	}
	return response.StatusCode, answered, err
}

func (g *gate) listInvites(w http.ResponseWriter, r *http.Request, _ int) {
	inviteOnly, err := g.store.inviteOnly(r.Context())
	if err != nil {
		unavailable(w, "listing invitations", err)
		return
	}
	verified, err := g.store.emailVerified(r.Context())
	if err != nil {
		unavailable(w, "listing invitations", err)
		return
	}
	address, err := g.store.portalAddress(r.Context())
	if err != nil {
		unavailable(w, "listing invitations", err)
		return
	}
	invites, err := g.store.list(r.Context())
	if err != nil {
		unavailable(w, "listing invitations", err)
		return
	}
	answer(w, http.StatusOK, map[string]any{"success": true, "data": map[string]any{
		"invite_only": inviteOnly, "email_verified": verified, "portal_url": address, "invites": invites,
	}})
}

func (g *gate) addInvite(w http.ResponseWriter, r *http.Request, adminID int) {
	var form struct {
		// Empty for a code; "@example.com" for everyone there.
		Email   string `json:"email"`
		Note    string `json:"note"`
		MaxUses *int   `json:"max_uses"`
		Days    *int   `json:"days"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody)).Decode(&form); err != nil {
		refuse(w, http.StatusBadRequest, msgInvalid)
		return
	}
	email := normalizeEmail(form.Email)
	note := strings.TrimSpace(form.Note)
	if len([]rune(note)) > 100 || (form.MaxUses != nil && (*form.MaxUses < 1 || *form.MaxUses > 10000)) ||
		(form.Days != nil && (*form.Days < 1 || *form.Days > 3650)) {
		refuse(w, http.StatusOK, msgInvalid)
		return
	}
	code := ""
	if email == "" {
		code = newCode()
	} else {
		form.MaxUses = nil // An address can only have one account anyway.
		// "x@example.com" stands in for "@example.com".
		if !validEmail(email) && !(strings.HasPrefix(email, "@") && validEmail("x"+email)) {
			refuse(w, http.StatusOK, msgInvalidEmail)
			return
		}
	}
	var expiresAt *time.Time
	if form.Days != nil {
		at := time.Now().AddDate(0, 0, *form.Days)
		expiresAt = &at
	}
	id, err := g.store.add(r.Context(), code, email, note, form.MaxUses, expiresAt)
	if isDuplicate(err) {
		refuse(w, http.StatusOK, msgExists)
		return
	}
	if err != nil {
		unavailable(w, "adding an invitation", err)
		return
	}
	log.Printf("administrator %d added invitation %d", adminID, id)
	answer(w, http.StatusOK, map[string]any{"success": true, "data": map[string]any{"id": id, "code": code}})
}

func (g *gate) removeInvite(w http.ResponseWriter, r *http.Request, adminID int) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		refuse(w, http.StatusBadRequest, msgInvalid)
		return
	}
	if err := g.store.remove(r.Context(), id); err != nil {
		unavailable(w, "removing an invitation", err)
		return
	}
	log.Printf("administrator %d removed invitation %d", adminID, id)
	answer(w, http.StatusOK, map[string]any{"success": true})
}

func (g *gate) changeSettings(w http.ResponseWriter, r *http.Request, adminID int) {
	var form struct {
		InviteOnly    *bool    `json:"invite_only"`
		RewardPercent *float64 `json:"reward_percent"`
	}
	err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody)).Decode(&form)
	if err != nil || (form.InviteOnly == nil && form.RewardPercent == nil) ||
		(form.RewardPercent != nil && (*form.RewardPercent < 0 || *form.RewardPercent > 100)) {
		refuse(w, http.StatusBadRequest, msgInvalid)
		return
	}
	if err := g.store.changeSettings(r.Context(), form.InviteOnly, form.RewardPercent); err != nil {
		unavailable(w, "changing the settings", err)
		return
	}
	if form.InviteOnly != nil {
		log.Printf("administrator %d set invite-only to %t", adminID, *form.InviteOnly)
	}
	if form.RewardPercent != nil {
		log.Printf("administrator %d set the suggested reward to %g%%", adminID, *form.RewardPercent)
	}
	answer(w, http.StatusOK, map[string]any{"success": true})
}
