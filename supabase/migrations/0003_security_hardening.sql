-- Least-privilege grants and input limits. RLS policies are unchanged.

-- Signed-out visitors get no access to app tables.
revoke all on table public.boards, public.cards from anon;

-- Signed-in users get only what the app uses. Revoking first also removes
-- table-wide UPDATE, TRUNCATE, REFERENCES, TRIGGER and MAINTAIN.
revoke all on table public.boards, public.cards from authenticated;
grant select, insert, delete on table public.boards, public.cards to authenticated;

-- Only editable fields can be updated, so ownership, ids and timestamps can't be rewritten.
grant update (name) on public.boards to authenticated;
grant update (title, description, assignee, priority, due_date, column_id, position)
  on public.cards to authenticated;

-- Input limits (card title and assignee limits already exist).
alter table public.boards add constraint boards_name_length check (char_length(name) <= 100);
alter table public.cards add constraint cards_description_length check (char_length(description) <= 5000);

-- Trigger function: no need for anyone to call it directly.
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- New objects are not opened to signed-out visitors by default.
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke all on functions from anon;
alter default privileges for role postgres in schema public revoke truncate, references, trigger on tables from authenticated;
