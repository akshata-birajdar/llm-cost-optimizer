
create table reports (
  id text primary key,
  workload jsonb not null,
  result jsonb not null,
  created_at timestamptz default now()
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  report_id text references reports(id),
  email text not null,
  company text,
  role text,
  spend_band text,
  created_at timestamptz default now()
);
