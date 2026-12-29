// Command invites stands between nginx and new-api where accounts are opened.
// It lets only invited people sign up with a password, and gives administrators
// the interface to invite them. new-api itself is unchanged.
package main

import (
	"context"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	log.SetFlags(log.LstdFlags | log.LUTC)
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	backend, err := url.Parse(os.Getenv("BACKEND_URL"))
	if err != nil || backend.Host == "" {
		log.Fatal("BACKEND_URL is missing or not an address")
	}
	db, err := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal("DATABASE_URL is not valid") // The error could repeat the password.
	}
	defer db.Close()
	if _, err := db.Exec(ctx, schema); err != nil {
		log.Fatalf("preparing the database: %v", err)
	}

	secret := os.Getenv("CRYPTO_SECRET")
	if secret == "" {
		log.Fatal("CRYPTO_SECRET is missing")
	}
	invitations, err := newStore(db, secret)
	if err != nil {
		log.Fatalf("preparing the encryption: %v", err)
	}

	server := &http.Server{
		Addr:              ":8080",
		Handler:           newGate(invitations, backend),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      time.Minute,
	}
	go func() {
		<-ctx.Done()
		deadline, cancel := context.WithTimeout(context.Background(), 20*time.Second)
		defer cancel()
		server.Shutdown(deadline)
	}()
	log.Print("ready")
	if err := server.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
