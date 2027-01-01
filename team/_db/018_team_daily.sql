-- Morning digest for the team page (team/). One row per person and day.
-- Lives in Time's database because this repo and its site are public: the text
-- of a digest must never be committed here.
-- Written by the 4:00 run with SQL; the page only reads, after sign-in.
-- Shape of `content`: see "Morning digest" in team/data.js.
create table public.team_daily (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  day        date        not null,
  content    jsonb       not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day),
  -- jsonpath's "!(…)" is true for a missing field too, so each rule also means "is there"
  constraint team_daily_shape check (
    jsonb_typeof(content) = 'object'
    and content ?& array['pending', 'night', 'plan']
    and jsonb_typeof(content -> 'pending') = 'array'
    and jsonb_typeof(content -> 'night') = 'array'
    and jsonb_typeof(content -> 'plan') = 'array'
    and octet_length(content::text) < 200000),
  constraint team_daily_pending check (not content @? '$.pending[*] ? (
    !(@.title like_regex "\\S") || !(@.channel like_regex "\\S") || !(@.waits_on like_regex "\\S")
    || !(@.urgency == "now" || @.urgency == "soon" || @.urgency == "later"))'),
  constraint team_daily_night check (not content @? '$.night[*] ? (
    !(@.who like_regex "^(Thư|Nhật|Ngân|Khang|Tân)$") || !(@.items.type() == "array")
    || exists(@.items[*] ? (!(@.title like_regex "\\S"))))'),
  constraint team_daily_plan check (not content @? '$.plan[*] ? (
    !(@.title like_regex "\\S") || !(@.who like_regex "^(me|Thư|Nhật|Ngân|Khang|Tân)$")
    || (exists(@.start) && @.start != null && !(@.start like_regex "^([01][0-9]|2[0-3]):[0-5][0-9]$")))')
);
alter table public.team_daily enable row level security;
revoke all on public.team_daily from public, anon, authenticated, service_role;
grant select on public.team_daily to authenticated;
create policy team_daily_select on public.team_daily
  for select to authenticated using ((select auth.uid()) = user_id);
comment on table public.team_daily is 'Morning digest for ltk84.github.io/team, one row per day, written by the 4:00 run';
