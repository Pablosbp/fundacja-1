-- Street Angel: cała baza w jednym pliku. Wklej w Supabase (SQL Editor) i kliknij Run.
-- Można uruchomić także wtedy, gdy schema.sql i anioly.sql były już wykonane, i powtarzać.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  imie text not null default '', nazwisko text not null default '',
  telefon text not null default '', miasto text not null default '',
  role text not null default 'aniol' check (role in ('aniol','admin')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.reports (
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
-- zgłaszać mogą tylko zalogowani; zapisujemy, kto zgłosił i kim jest dla tej osoby
alter table public.reports add column if not exists relacja text not null default '' check (char_length(relacja) <= 80);
alter table public.reports add column if not exists user_id uuid default auth.uid() references public.profiles(id) on delete set null;

create table if not exists public.stories (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  slug text not null unique default 'h-' || substr(replace(gen_random_uuid()::text,'-',''),1,10),
  public_title text not null check (char_length(public_title) between 1 and 80),
  public_summary text not null check (char_length(public_summary) between 1 and 300),
  title text not null check (char_length(title) between 1 and 100),
  category text not null check (char_length(category) between 1 and 40),
  lead text not null default '' check (char_length(lead) <= 200),
  description text not null check (char_length(description) between 1 and 4000),
  goal int not null check (goal between 1 and 10000000),
  raised int not null default 0 check (raised >= 0),
  ends_on date,
  image text,
  status text not null default 'niezweryfikowana' check (status in ('niezweryfikowana','oczekujaca','zweryfikowana')),
  guardian_id uuid references public.profiles(id) on delete set null,
  published boolean not null default true,
  demo boolean not null default false
);

alter table public.stories add column if not exists requests_open boolean not null default true;

insert into public.stories (slug, public_title, public_summary, title, category, lead, description, goal, raised, ends_on, image, status, demo) values
 ('nadia','Rodzina w potrzebie','Zgłoszenie dotyczące rodziny. Czeka na weryfikację.','Mała Nadia i jej mama','Rodzina','Razem możemy więcej...',
  E'Nadia ma 6 lat i nie rozstaje się ze swoim misiem. Mieszka z mamą w wynajętym pokoju.\nMama Nadii straciła pracę i trudno jej opłacić czynsz i rachunki.\nChcemy pomóc im przetrwać zimę w ciepłym domu.', 8500, 5525, current_date + 30, 'images/story-nadia.webp', 'zweryfikowana', true),
 ('jan','Samotny senior','Zgłoszenie dotyczące starszej osoby. Czeka na weryfikację.','Pan Jan – samotność','Senior','Nie zostawiajmy go samego...',
  E'Pan Jan od wielu lat mieszka sam.\nPotrzebuje rozmowy, pomocy w zakupach i drobnych napraw.', 3000, 0, null, 'images/story-jan.webp', 'oczekujaca', true),
 ('rodzina','Nowy start dla rodziny','Zgłoszenie dotyczące rodziny. Czeka na weryfikację.','Nowy start dla rodziny','Rodzina','Rodzina zasługuje na lepsze jutro...',
  E'Rodzina przeprowadza się do nowego mieszkania i na początek nie ma prawie nic.', 6000, 0, null, 'images/story-rodzina.webp', 'oczekujaca', true)
on conflict (slug) do nothing;

create table if not exists public.angel_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  story text not null,
  motywacja text not null check (char_length(motywacja) between 1 and 600),
  status text not null default 'oczekuje' check (status in ('oczekuje','przyjete','odrzucone'))
);
create unique index if not exists one_open_request on public.angel_requests (user_id, story) where status <> 'odrzucone';
alter table public.angel_requests drop constraint if exists angel_requests_story_check;
alter table public.angel_requests drop constraint if exists angel_requests_story_fk;
alter table public.angel_requests add constraint angel_requests_story_fk foreign key (story) references public.stories(slug) on delete cascade;

-- Aniołowie historii: pierwszy to stories.guardian_id (weryfikacja, raport), kolejni dochodzą tutaj
create table if not exists public.story_guardians (
  story text not null references public.stories(slug) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story, user_id)
);
insert into public.story_guardians (story, user_id)
  select slug, guardian_id from public.stories where guardian_id is not null on conflict do nothing;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, imie, nazwisko, telefon, miasto)
  values (new.id, new.email,
    left(coalesce(new.raw_user_meta_data->>'imie',''), 80), left(coalesce(new.raw_user_meta_data->>'nazwisko',''), 80),
    left(coalesce(new.raw_user_meta_data->>'telefon',''), 30), left(coalesce(new.raw_user_meta_data->>'miasto',''), 80));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
-- konta założone przed utworzeniem tabel też dostają profil
insert into public.profiles (id, email, imie, nazwisko, telefon, miasto)
select id, email, left(coalesce(raw_user_meta_data->>'imie',''),80), left(coalesce(raw_user_meta_data->>'nazwisko',''),80),
  left(coalesce(raw_user_meta_data->>'telefon',''),30), left(coalesce(raw_user_meta_data->>'miasto',''),80)
from auth.users on conflict (id) do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and approved) $$;

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.stories enable row level security;
alter table public.angel_requests enable row level security;
alter table public.story_guardians enable row level security;

revoke all on public.profiles, public.reports, public.stories, public.angel_requests, public.story_guardians from anon, authenticated;
grant select on public.profiles, public.reports, public.stories, public.angel_requests, public.story_guardians to authenticated;
grant insert (imie, kontakt, miejsce, rodzaj, opis, relacja) on public.reports to authenticated;
grant update (status) on public.reports to authenticated;
grant insert (public_title, public_summary, title, category, lead, description, goal, ends_on) on public.stories to authenticated;
grant insert (story, motywacja) on public.angel_requests to authenticated;

drop policy if exists "własny profil lub administrator" on public.profiles;
drop policy if exists "administrator zatwierdza konta" on public.profiles;
create policy "własny profil lub administrator" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- zgłoszenia z danymi kontaktowymi widzi tylko administrator
drop policy if exists "każdy może zgłosić" on public.reports;
drop policy if exists "Anioł widzi nowe i swoje, administrator wszystko" on public.reports;
drop policy if exists "Anioł weryfikuje" on public.reports;
drop policy if exists "administrator zatwierdza" on public.reports;
drop policy if exists "administrator czyta" on public.reports;
create policy "każdy może zgłosić" on public.reports for insert to authenticated
  with check (status = 'nowe' and verified_by is null and user_id = auth.uid() and char_length(relacja) between 1 and 80);
create policy "administrator czyta" on public.reports for select to authenticated using (public.is_admin());
create policy "administrator zatwierdza" on public.reports for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "opiekun swoje, administrator wszystkie" on public.stories;
drop policy if exists "administrator dodaje historie" on public.stories;
create policy "opiekun swoje, administrator wszystkie" on public.stories for select to authenticated
  using (public.is_admin() or (status <> 'niezweryfikowana' and (guardian_id = auth.uid()
    or exists (select 1 from public.story_guardians g where g.story = slug and g.user_id = auth.uid()))));
drop policy if exists "swoje przypisania lub administrator" on public.story_guardians;
create policy "swoje przypisania lub administrator" on public.story_guardians for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "administrator dodaje historie" on public.stories for insert to authenticated with check (public.is_admin());

drop policy if exists "swój wniosek" on public.angel_requests;
drop policy if exists "własne wnioski lub administrator" on public.angel_requests;
create or replace function public.story_accepts(p_slug text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select requests_open and published and status <> 'niezweryfikowana' from public.stories where slug = p_slug), false) $$;
create policy "swój wniosek" on public.angel_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'oczekuje' and public.story_accepts(story));
create policy "własne wnioski lub administrator" on public.angel_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create or replace function public.update_my_profile(p_imie text, p_nazwisko text, p_telefon text, p_miasto text)
returns void language sql security definer set search_path = '' as $$
  update public.profiles set imie = left(p_imie, 80), nazwisko = left(p_nazwisko, 80),
    telefon = left(p_telefon, 30), miasto = left(p_miasto, 80) where id = auth.uid() $$;

create or replace function public.decide_angel(p_id bigint, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare who uuid; which text;
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  update public.angel_requests set status = case when p_accept then 'przyjete' else 'odrzucone' end
    where id = p_id and status = 'oczekuje' returning user_id, story into who, which;
  if who is null then raise exception 'Wniosek został już rozpatrzony'; end if;
  if p_accept then
    update public.stories set guardian_id = who where slug = which and guardian_id is null;
    insert into public.story_guardians (story, user_id) values (which, who) on conflict do nothing;
  end if;
end $$;

create or replace function public.remove_guardian(p_slug text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  delete from public.story_guardians where story = p_slug;
  update public.stories set guardian_id = null where slug = p_slug;
  update public.angel_requests set status = 'odrzucone' where story = p_slug and status = 'przyjete';
end $$;

-- odbiera opiekę jednej osobie; gdy był to pierwszy Anioł, jego rolę przejmuje najstarszy z pozostałych
create or replace function public.remove_story_guardian(p_slug text, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare nxt uuid;
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  delete from public.story_guardians where story = p_slug and user_id = p_user;
  update public.angel_requests set status = 'odrzucone' where story = p_slug and user_id = p_user and status = 'przyjete';
  select user_id into nxt from public.story_guardians where story = p_slug order by created_at limit 1;
  update public.stories set guardian_id = nxt where slug = p_slug and guardian_id is not distinct from p_user;
end $$;
grant execute on function public.remove_story_guardian(text, uuid) to authenticated;
revoke all on function public.remove_story_guardian(text, uuid) from public, anon;

revoke all on function public.update_my_profile(text,text,text,text), public.decide_angel(bigint,boolean), public.remove_guardian(text) from public, anon;
grant execute on function public.update_my_profile(text,text,text,text), public.decide_angel(bigint,boolean), public.remove_guardian(text) to authenticated;

-- === Raporty Opiekuna z wizyty (zdjęcia, filmy, dokumenty) ===
create table if not exists public.guardian_reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  story text not null references public.stories(slug) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  visit_date date not null,
  opis text not null check (char_length(opis) between 1 and 4000),
  consent boolean not null check (consent),
  files text[] not null default '{}' check (cardinality(files) <= 10),
  status text not null default 'oczekuje' check (status in ('oczekuje','zatwierdzony','odrzucony')),
  admin_note text not null default '' check (char_length(admin_note) <= 500)
);
create unique index if not exists one_open_report on public.guardian_reports (user_id, story) where status = 'oczekuje';
alter table public.guardian_reports enable row level security;
revoke all on public.guardian_reports from anon, authenticated;
grant select on public.guardian_reports to authenticated;
grant insert (story, visit_date, opis, consent, files) on public.guardian_reports to authenticated;

drop policy if exists "raport pisze opiekun tej historii" on public.guardian_reports;
drop policy if exists "raport widzi autor i administrator" on public.guardian_reports;
create policy "raport pisze opiekun tej historii" on public.guardian_reports for insert to authenticated
  with check (user_id = auth.uid() and status = 'oczekuje' and admin_note = '' and visit_date <= current_date + 1
    and exists (select 1 from public.stories s where s.slug = story and s.guardian_id = auth.uid())
    and not exists (select 1 from unnest(files) f where f not like auth.uid()::text || '/%'));
create policy "raport widzi autor i administrator" on public.guardian_reports for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create or replace function public.decide_report(p_id bigint, p_accept boolean, p_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare who uuid; which text;
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  update public.guardian_reports set status = case when p_accept then 'zatwierdzony' else 'odrzucony' end,
    admin_note = left(coalesce(p_note, ''), 500)
    where id = p_id and status = 'oczekuje' returning user_id, story into who, which;
  if who is null then raise exception 'Raport został już rozpatrzony'; end if;
  if p_accept then
    update public.stories set status = 'zweryfikowana' where slug = which and guardian_id = who;
    if not found then raise exception 'Autor raportu nie jest już opiekunem tej historii'; end if;
  end if;
end $$;
revoke all on function public.decide_report(bigint, boolean, text) from public, anon;
grant execute on function public.decide_report(bigint, boolean, text) to authenticated;

-- prywatny schowek na pliki: widzi je tylko autor i administrator, limit 50 MB na plik
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('raporty', 'raporty', false, 52428800,
  array['image/jpeg','image/png','image/webp','image/heic','image/heif','video/mp4','video/quicktime','video/webm','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "raporty: opiekun dodaje do swojego folderu" on storage.objects;
drop policy if exists "raporty: czyta autor i administrator" on storage.objects;
drop policy if exists "raporty: autor usuwa niewysłane" on storage.objects;
create policy "raporty: opiekun dodaje do swojego folderu" on storage.objects for insert to authenticated
  with check (bucket_id = 'raporty' and split_part(name, '/', 1) = auth.uid()::text
    and exists (select 1 from public.stories s where s.guardian_id = auth.uid()));
create policy "raporty: czyta autor i administrator" on storage.objects for select to authenticated
  using (bucket_id = 'raporty' and (split_part(name, '/', 1) = auth.uid()::text or public.is_admin()));
create policy "raporty: autor usuwa niewysłane" on storage.objects for delete to authenticated
  using (bucket_id = 'raporty' and split_part(name, '/', 1) = auth.uid()::text
    and not exists (select 1 from public.guardian_reports r where storage.objects.name = any (r.files)));

-- === Zgłoszenie pomocy tworzy historię "niezweryfikowaną" (ukrytą do decyzji administratora) ===
alter table public.stories alter column goal drop not null;
alter table public.stories add column if not exists report_id bigint unique references public.reports(id) on delete set null;

create or replace function public.story_from_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.stories (public_title, public_summary, title, category, description, published, report_id)
  values ('Zgłoszenie: ' || left(new.rodzaj, 40),
    'Zgłoszenie dotyczące: ' || left(new.rodzaj, 40) || '. Czeka na weryfikację.',
    left(new.rodzaj || ' – ' || new.miejsce, 100), left(new.rodzaj, 40), new.opis, false, new.id);
  return new;
end $$;
drop trigger if exists on_report_created on public.reports;
create trigger on_report_created after insert on public.reports for each row execute function public.story_from_report();

-- administrator: ręczna kontrola nad historią (cel, termin, widoczność na stronie)
create or replace function public.admin_edit_story(p_slug text, p_goal int, p_ends_on date, p_published boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  if p_goal is not null and p_goal not between 1 and 10000000 then raise exception 'Cel musi być od 1 do 10000000 zł'; end if;
  update public.stories set goal = p_goal, ends_on = p_ends_on, published = p_published where slug = p_slug;
  if not found then raise exception 'Nie ma takiej historii'; end if;
end $$;
revoke all on function public.admin_edit_story(text,int,date,boolean) from public, anon;
grant execute on function public.admin_edit_story(text,int,date,boolean) to authenticated;

-- zatwierdzenie raportu wymaga ustawionego celu zbiórki
create or replace function public.decide_report(p_id bigint, p_accept boolean, p_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare who uuid; which text;
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  update public.guardian_reports set status = case when p_accept then 'zatwierdzony' else 'odrzucony' end,
    admin_note = left(coalesce(p_note, ''), 500)
    where id = p_id and status = 'oczekuje' returning user_id, story into who, which;
  if who is null then raise exception 'Raport został już rozpatrzony'; end if;
  if p_accept then
    if exists (select 1 from public.stories where slug = which and goal is null) then
      raise exception 'Najpierw ustaw cel zbiórki w sekcji Historie';
    end if;
    update public.stories set status = 'zweryfikowana', published = true where slug = which and guardian_id = who;
    if not found then raise exception 'Autor raportu nie jest już opiekunem tej historii'; end if;
  end if;
end $$;

-- odrzucone zgłoszenie chowa swoją historię
create or replace function public.hide_rejected_report_story() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'odrzucone' then update public.stories set published = false where report_id = new.id and guardian_id is null; end if;
  return new;
end $$;
drop trigger if exists on_report_rejected on public.reports;
create trigger on_report_rejected after update of status on public.reports for each row execute function public.hide_rejected_report_story();

-- === Ręczna kontrola administratora: przyjmowanie próśb o Anioła i status historii ===
create or replace function public.admin_set_requests(p_slug text, p_open boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  update public.stories set requests_open = p_open where slug = p_slug;
  if not found then raise exception 'Nie ma takiej historii'; end if;
end $$;

-- administrator wycofuje (niezweryfikowana = ukryta) lub przywraca (oczekująca); "zweryfikowana" daje tylko zatwierdzony raport
create or replace function public.admin_set_status(p_slug text, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare cur text;
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  if p_status not in ('niezweryfikowana','oczekujaca') then raise exception 'Ten status nadaje się przez zatwierdzenie raportu'; end if;
  select status into cur from public.stories where slug = p_slug;
  if cur is null then raise exception 'Nie ma takiej historii'; end if;
  if cur = 'zweryfikowana' then raise exception 'Historia jest już zweryfikowana'; end if;
  update public.stories set status = p_status where slug = p_slug;
end $$;
revoke all on function public.admin_set_requests(text,boolean), public.admin_set_status(text,text) from public, anon;
grant execute on function public.admin_set_requests(text,boolean), public.admin_set_status(text,text) to authenticated;

-- === STREET LIVE: transmisja na żywo z miejsca spotkania, za zgodą osoby potrzebującej ===
create table if not exists public.live_sessions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  story text not null references public.stories(slug) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  watch_url text not null default '' check (watch_url = '' or watch_url ~ '^https://((www|vm|vt|m)[.])?tiktok[.]com/'),
  consent boolean not null check (consent),
  status text not null default 'prosba' check (status in ('prosba','na_zywo','zakonczona','odrzucona','anulowana')),
  started_at timestamptz, ended_at timestamptz,
  note text not null default '' check (char_length(note) <= 500)
);
create unique index if not exists one_active_live on public.live_sessions (user_id, story) where status in ('prosba','na_zywo');
alter table public.live_sessions enable row level security;
revoke all on public.live_sessions from anon, authenticated;
grant select on public.live_sessions to authenticated;
grant insert (story, consent) on public.live_sessions to authenticated;
drop policy if exists "live: Anioł tej historii prosi o transmisję" on public.live_sessions;
drop policy if exists "live: widzi autor i administrator" on public.live_sessions;
create policy "live: Anioł tej historii prosi o transmisję" on public.live_sessions for insert to authenticated
  with check (user_id = auth.uid() and status = 'prosba' and consent
    and exists (select 1 from public.story_guardians g where g.story = live_sessions.story and g.user_id = auth.uid()));
create policy "live: widzi autor i administrator" on public.live_sessions for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- administrator podaje link do swojego TikTok LIVE, na który wejdzie Anioł
create or replace function public.live_start(p_id bigint, p_url text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  if p_url is null or p_url !~ '^https://((www|vm|vt|m)[.])?tiktok[.]com/' then raise exception 'Podaj link do TikTok LIVE (zaczyna się od https://www.tiktok.com/)'; end if;
  update public.live_sessions set status = 'na_zywo', started_at = now(), watch_url = left(p_url, 300) where id = p_id and status = 'prosba';
  if not found then raise exception 'Ta prośba została już rozpatrzona'; end if;
end $$;

create or replace function public.live_reject(p_id bigint, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  update public.live_sessions set status = 'odrzucona', ended_at = now(), note = left(coalesce(p_note,''), 500)
    where id = p_id and status = 'prosba';
  if not found then raise exception 'Ta prośba została już rozpatrzona'; end if;
end $$;

-- koniec transmisji; opcjonalnie od razu zweryfikowanie historii (tego samego dnia)
create or replace function public.live_end(p_id bigint, p_verify boolean default false, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare which text;
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  update public.live_sessions set status = 'zakonczona', ended_at = now(), note = left(coalesce(p_note,''), 500)
    where id = p_id and status = 'na_zywo' returning story into which;
  if which is null then raise exception 'Ta transmisja nie jest już na żywo'; end if;
  if p_verify then
    if exists (select 1 from public.stories where slug = which and goal is null) then
      raise exception 'Najpierw ustaw cel zbiórki w sekcji Historie';
    end if;
    update public.stories set status = 'zweryfikowana', published = true where slug = which and guardian_id is not null;
    if not found then raise exception 'Najpierw przydziel opiekuna'; end if;
  end if;
end $$;

create or replace function public.live_cancel(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.live_sessions set status = 'anulowana', ended_at = now()
    where id = p_id and user_id = auth.uid() and status in ('prosba','na_zywo');
  if not found then raise exception 'Nie ma takiej aktywnej transmisji'; end if;
end $$;
revoke all on function public.live_start(bigint,text), public.live_reject(bigint,text), public.live_end(bigint,boolean,text), public.live_cancel(bigint) from public, anon;
grant execute on function public.live_start(bigint,text), public.live_reject(bigint,text), public.live_end(bigint,boolean,text), public.live_cancel(bigint) to authenticated;

-- === To widzi publiczność: przed weryfikacją bez nazwiska, zdjęcia, opisu i kwot; link do TikTok LIVE tylko podczas aktywnej transmisji ===
drop function if exists public.public_stories();
create or replace function public.public_stories()
returns table (slug text, status text, title text, category text, lead text, description text, image text,
  goal int, raised int, ends_on date, guardian text, has_guardian boolean, demo boolean, accepting boolean, live_url text, angels text[])
language sql stable security definer set search_path = '' as $$
  select s.slug, s.status,
    case when s.status = 'zweryfikowana' then s.title else s.public_title end, s.category,
    case when s.status = 'zweryfikowana' then s.lead else s.public_summary end,
    case when s.status = 'zweryfikowana' then s.description end,
    case when s.status = 'zweryfikowana' then s.image end,
    case when s.status = 'zweryfikowana' then s.goal end,
    case when s.status = 'zweryfikowana' then s.raised end,
    case when s.status = 'zweryfikowana' then s.ends_on end,
    case when s.status = 'zweryfikowana' then p.imie end, s.guardian_id is not null, s.demo, s.requests_open,
    case when s.status = 'zweryfikowana' then (select l.watch_url from public.live_sessions l
      where l.story = s.slug and l.status = 'na_zywo' and l.watch_url <> '' order by l.started_at desc nulls last limit 1) end,
    case when s.status = 'zweryfikowana' then array(select coalesce(nullif(pp.imie, ''), 'Anioł') from public.story_guardians g
      join public.profiles pp on pp.id = g.user_id where g.story = s.slug
      order by (g.user_id = s.guardian_id) desc, g.created_at, g.user_id) end
  from public.stories s left join public.profiles p on p.id = s.guardian_id
  where s.published and s.status <> 'niezweryfikowana' order by s.created_at, s.id $$;
grant execute on function public.public_stories() to anon, authenticated;

-- === Zatwierdzenie zgłoszenia: niezweryfikowana (widzi tylko administrator) -> oczekująca (publiczna, z funkcją „Zostań Aniołem”) ===
create or replace function public.approve_story(p_slug text) returns void
language plpgsql security definer set search_path = '' as $$
declare rid bigint;
begin
  if not public.is_admin() then raise exception 'Brak uprawnień'; end if;
  update public.stories set status = 'oczekujaca', published = true
    where slug = p_slug and status = 'niezweryfikowana' returning report_id into rid;
  if not found then raise exception 'Ta historia nie czeka na zatwierdzenie'; end if;
  if rid is not null then update public.reports set status = 'zatwierdzone', verified_by = auth.uid() where id = rid; end if;
end $$;
revoke all on function public.approve_story(text) from public, anon;
grant execute on function public.approve_story(text) to authenticated;
