-- Run after 001_init.sql.
alter table leads add column if not exists kind text not null default 'report'
  check (kind in ('report', 'price_alert'));
alter table leads add column if not exists wants_call boolean not null default false;

-- The server uses the service key, which bypasses RLS. Enabling RLS with no
-- policies means the public anon key can read and write nothing.
alter table reports enable row level security;
alter table leads enable row level security;

create index if not exists leads_report_id_idx on leads (report_id);
