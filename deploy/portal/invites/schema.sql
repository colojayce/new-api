-- Kept apart from new-api's own tables, in the same database so that one
-- backup holds both. Runs at every start and changes nothing the second time.
create schema if not exists portal;

create table if not exists portal.settings (
  only_row boolean primary key default true check (only_row),
  invite_only boolean not null default true
);
insert into portal.settings default values on conflict do nothing;

-- An invitation is either a code or an address. An address is a whole one, or
-- '@example.com' for everyone there.
create table if not exists portal.invites (
  id bigint generated always as identity primary key,
  code_hash bytea unique,
  email text unique,
  note text not null default '',
  max_uses integer check (max_uses > 0),
  uses integer not null default 0,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  check ((code_hash is null) <> (email is null))
);

-- The code again, encrypted, so that administrators can copy it later. The key
-- is not in the database. Empty for codes older than this column.
alter table portal.invites add column if not exists code_sealed bytea;

-- Which code an address is signing up with, for the check below.
create table if not exists portal.claims (
  email text primary key,
  invite_id bigint not null references portal.invites on delete cascade,
  expires_at timestamptz not null
);

-- What part of a redeemed amount the administration page suggests as a reward.
alter table portal.settings add column if not exists reward_percent numeric(5, 2)
  not null default 5 check (reward_percent between 0 and 100);

-- What administrators decided on codes redeemed by invited people. Who invited
-- whom is new-api's own users.inviter_id. The balance is new-api's too, so a
-- reward is "sending" from before new-api is asked until its answer is known.
create table if not exists portal.rewards (
  id bigint generated always as identity primary key,
  inviter_id bigint not null,
  amount bigint not null check (amount >= 0),
  status text not null check (status in ('sending', 'granted', 'declined')),
  admin_id bigint not null,
  created_at timestamptz not null default now()
);

-- The primary key keeps a redeemed code from being rewarded twice.
create table if not exists portal.reward_redemptions (
  redemption_id bigint primary key,
  reward_id bigint not null references portal.rewards on delete cascade
);
create index if not exists reward_redemptions_reward on portal.reward_redemptions (reward_id);

-- The last word on new accounts with a password. It counts a use in the same
-- transaction, so a code cannot be spent twice and a failed sign-up spends
-- nothing.
create or replace function portal.check_new_user() returns trigger
language plpgsql as $$
declare
  address text := lower(trim(coalesce(new.email, '')));
  claimed bigint;
begin
  -- Accounts made by an administrator have no address. Those made by signing in
  -- with Google have no password: Google's own access policy decides on them.
  if new.role <> 1 or address = '' or new.password = ''
    or not (select invite_only from portal.settings) then
    return new;
  end if;

  -- Invited by someone who has an account. new-api looked their code up.
  if exists (select from public.users where id = new.inviter_id
    and status = 1 and deleted_at is null) then
    return new;
  end if;

  delete from portal.claims where email = address and expires_at > now()
    returning invite_id into claimed;
  update portal.invites set uses = uses + 1
    where id = claimed
      and (max_uses is null or uses < max_uses)
      and (expires_at is null or expires_at > now());
  if found then return new; end if;

  update portal.invites set uses = uses + 1 where id = (
    select id from portal.invites
    where email in (address, substring(address from '@[^@]*$'))
      and (expires_at is null or expires_at > now())
    order by length(email) desc limit 1);
  if found then return new; end if;

  raise exception 'PORTAL_INVITE_REQUIRED';
end $$;

create or replace trigger portal_check_new_user
  before insert on public.users
  for each row execute function portal.check_new_user();
