-- Applied to the existing "Flowboard" project (table public.cards already existed
-- with per-user RLS). Switches it to a shared team board and adds the missing UPDATE grant.
drop policy if exists "Users read own cards" on public.cards;
drop policy if exists "Users create own cards" on public.cards;
drop policy if exists "Users update own cards" on public.cards;
drop policy if exists "Users delete own cards" on public.cards;

create policy "cards_select" on public.cards for select to authenticated using (true);
create policy "cards_insert" on public.cards for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "cards_update" on public.cards for update to authenticated
  using (true) with check (true);
create policy "cards_delete" on public.cards for delete to authenticated using (true);

grant update on public.cards to authenticated;
