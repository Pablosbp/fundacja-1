-- Uruchom raz, PO schema.sql: wnioski o zostanie Aniołem i ustawienia konta.
create table public.angel_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  story text not null check (story in ('nadia','jan','rodzina')),
  motywacja text not null check (char_length(motywacja) between 1 and 600),
  status text not null default 'oczekuje' check (status in ('oczekuje','przyjete','odrzucone'))
);
create unique index one_open_request on public.angel_requests (user_id, story) where status <> 'odrzucone';

alter table public.angel_requests enable row level security;
revoke all on public.angel_requests from anon, authenticated;
grant select on public.angel_requests to authenticated;
grant insert (story, motywacja) on public.angel_requests to authenticated;
create policy "swój wniosek" on public.angel_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'oczekuje');
create policy "własne wnioski lub administrator" on public.angel_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- użytkownik zmienia tylko swoje dane kontaktowe (nie rolę i nie zatwierdzenie)
create function public.update_my_profile(p_imie text, p_nazwisko text, p_telefon text, p_miasto text)
returns void language sql security definer set search_path = '' as $$
  update public.profiles set imie = left(p_imie, 80), nazwisko = left(p_nazwisko, 80),
    telefon = left(p_telefon, 30), miasto = left(p_miasto, 80)
  where id = auth.uid() $$;

-- administrator przyjmuje lub odrzuca wniosek; przyjęcie daje uprawnienia Anioła
create function public.decide_angel(p_id bigint, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  update public.angel_requests set status = case when p_accept then 'przyjete' else 'odrzucone' end
    where id = p_id and status = 'oczekuje' returning user_id into who;
  if who is null then raise exception 'Wniosek został już rozpatrzony'; end if;
  if p_accept then update public.profiles set approved = true where id = who; end if;
end $$;

revoke all on function public.update_my_profile(text,text,text,text), public.decide_angel(bigint,boolean) from public, anon;
grant execute on function public.update_my_profile(text,text,text,text), public.decide_angel(bigint,boolean) to authenticated;
