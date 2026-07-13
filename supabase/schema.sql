-- Aasha schema. Run in Supabase SQL editor.
create table if not exists incidents (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  raw_text text not null,
  type text,               -- rescue | medical | food_water | shelter | other
  severity text,           -- critical | high | medium | low
  location text,
  people_affected int,
  needs jsonb,
  status text default 'unassigned',  -- unassigned | in_progress | resolved
  assigned_to text,        -- slack user id
  reporter text,           -- slack user id
  slack_ts text,
  channel text
);

create table if not exists volunteers (
  id bigint generated always as identity primary key,
  slack_user_id text unique not null,
  name text,
  skills jsonb,            -- ["boat","medical","driver"]
  location text,
  available boolean default true
);

create table if not exists assignments (
  id bigint generated always as identity primary key,
  incident_id bigint references incidents(id),
  volunteer_slack_id text,
  assigned_at timestamptz default now(),
  resolved_at timestamptz
);
