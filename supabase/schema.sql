-- Street Angel: tabele i reguły dostępu. Uruchom raz w Supabase (SQL Editor).
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  imie text not null default '',
  nazwisko text not null default '',
  telefon text not null default '',
  miasto text not null default '',
  role text not null default 'aniol' check (role in ('aniol','admin')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  imie text not null check (char_length(imie) between 1 and 80),
  kontakt text not null check (char_length(kontakt) between 3 and 120),
  miejsce text not null check (char_length(miejsce) between 1 and 200),
  rodzaj text not null check (char_length(rodzaj) between 1 and 60),
  opis text not null check (char_length(opis) between 1 and 600),
  status text not null default 'nowe' check (status in ('nowe','zweryfikowane','zatwierdzone','odrzucone')),
  verified_by uuid references public.profiles(id) on delete set null
);

-- nowe konto zawsze jest niezatwierdzonym Aniołem
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, imie, nazwisko, telefon, miasto)
  values (new.id, new.email,
    left(coalesce(new.raw_user_meta_data->>'imie',''), 80),
    left(coalesce(new.raw_user_meta_data->>'nazwisko',''), 80),
    left(coalesce(new.raw_user_meta_data->>'telefon',''), 30),
    left(coalesce(new.raw_user_meta_data->>'miasto',''), 80));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and approved) $$;
create function public.is_angel() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approved) $$;

alter table public.profiles enable row level security;
alter table public.reports enable row level security;

revoke all on public.profiles, public.reports from anon, authenticated;
grant select on public.profiles, public.reports to authenticated;
grant update (approved) on public.profiles to authenticated;
grant insert (imie, kontakt, miejsce, rodzaj, opis) on public.reports to anon, authenticated;
grant update (status, verified_by) on public.reports to authenticated;

create policy "własny profil lub administrator" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "administrator zatwierdza konta" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "każdy może zgłosić" on public.reports for insert to anon, authenticated
  with check (status = 'nowe' and verified_by is null);
create policy "Anioł widzi nowe i swoje, administrator wszystko" on public.reports for select to authenticated
  using (public.is_admin() or (public.is_angel() and (status = 'nowe' or verified_by = auth.uid())));
create policy "Anioł weryfikuje" on public.reports for update to authenticated
  using (public.is_angel() and status = 'nowe')
  with check (status in ('zweryfikowane','odrzucone') and verified_by = auth.uid());
create policy "administrator zatwierdza" on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
