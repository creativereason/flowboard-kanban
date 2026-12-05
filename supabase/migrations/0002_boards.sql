-- Multi-board support: a shared `boards` table, cards belong to a board, cards gain a description.
-- Follows the shared-team model from 0001 (any authenticated user can read/write).

create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) > 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.boards enable row level security;

create policy "boards_select" on public.boards for select to authenticated using (true);
create policy "boards_insert" on public.boards for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy "boards_update" on public.boards for update to authenticated using (true) with check (true);
create policy "boards_delete" on public.boards for delete to authenticated using (true);

grant select, insert, update, delete on public.boards to authenticated;

alter table public.cards add column if not exists description text not null default '';
alter table public.cards add column if not exists board_id uuid references public.boards(id) on delete cascade;

-- Backfill: move all existing cards onto a "General" board.
do $$
declare general_id uuid;
begin
  if exists (select 1 from public.cards where board_id is null) then
    insert into public.boards (name, created_by)
      values ('General', (select user_id from public.cards where user_id is not null limit 1))
      returning id into general_id;
    update public.cards set board_id = general_id where board_id is null;
  end if;
end $$;

alter table public.cards alter column board_id set not null;
create index if not exists cards_board_id_idx on public.cards (board_id);

-- Realtime for boards (cards is already published)
alter publication supabase_realtime add table public.boards;
