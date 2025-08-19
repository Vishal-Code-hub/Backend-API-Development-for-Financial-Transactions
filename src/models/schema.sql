-- Users & Accounts
create extension if not exists "uuid-ossp";

create table if not exists users (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists accounts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id) on delete cascade,
  balance numeric(14,2) not null default 0,
  currency char(3) not null default 'INR',
  created_at timestamptz not null default now()
);

create table if not exists transactions (
  id uuid primary key default uuid_generate_v4(),
  account_id uuid not null references accounts(id) on delete cascade,
  type text not null check (type in ('deposit', 'withdraw', 'transfer_in', 'transfer_out')),
  amount numeric(14,2) not null check (amount > 0),
  category text,
  counterparty_account_id uuid,
  created_at timestamptz not null default now()
);

-- Helpful indexes for speed
create index if not exists idx_tx_account_created on transactions(account_id, created_at desc);
create index if not exists idx_tx_category on transactions(category);
create index if not exists idx_accounts_user on accounts(user_id);

-- Seed minimal data
insert into users (id, name, email) values
  ('11111111-1111-1111-1111-111111111111','Demo User','demo@example.com')
  on conflict do nothing;

insert into accounts (id, user_id, balance, currency) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','11111111-1111-1111-1111-111111111111', 1000.00, 'INR')
  on conflict do nothing;

