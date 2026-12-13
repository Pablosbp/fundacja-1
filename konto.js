const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* publiczne wartości projektu Supabase; dostęp do danych pilnują reguły z supabase/schema.sql */
const sb = window.supabase?.createClient('https://xvbtglmwzsmlqgpmvacw.supabase.co', 'sb_publishable_0IcmisY-2NQp2FJobj1mJQ_xKuKep-J');

const fromEmail = location.hash.includes('access_token=');

function explain(error) {
  const m = error?.message || '';
  if (/Invalid login/i.test(m)) return 'Zły e-mail lub hasło.';
  if (/not confirmed/i.test(m)) return 'Najpierw potwierdź adres, klikając link w e-mailu.';
  if (/already registered/i.test(m)) return 'Konto z tym adresem już istnieje.';
  if (/rate limit/i.test(m)) return 'Za dużo prób. Spróbuj za kilka minut.';
  if (/not authorized/i.test(m)) return 'Serwer nie może wysłać e-maila na ten adres.';
  if (/duplicate key/i.test(m)) return 'Taki wniosek już wysłałeś.';
  if (/schema cache|does not exist/i.test(m)) return 'Baza nie jest jeszcze przygotowana.';
  return 'Nie udało się. ' + m;
}

/* formularze */
function onSubmit(id, action) {
  const form = $(id);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const out = form.querySelector('.done'), btn = form.querySelector('button');
    out.textContent = '';
    if (!sb) { out.textContent = 'Nie wczytała się biblioteka bazy danych.'; return; }
    btn.disabled = true;
    try { out.textContent = await action(Object.fromEntries(new FormData(form)), form) || ''; }
    catch (err) { out.textContent = explain(err); }
    finally { btn.disabled = false; }
  });
}

onSubmit('#f-rejestracja', async (d, form) => {
  if (d.haslo !== d.haslo2) return 'Hasła nie są takie same.';
  const { data, error } = await sb.auth.signUp({
    email: d.email, password: d.haslo,
    options: {
      data: { imie: d.imie, nazwisko: d.nazwisko, telefon: d.telefon, miasto: d.miasto },
      emailRedirectTo: location.protocol.startsWith('http') ? location.origin + location.pathname : undefined
    }
  });
  if (error) throw error;
  form.reset();
  if (data.session) { location.hash = 'konto'; return; }
  return 'Sprawdź skrzynkę i kliknij link potwierdzający. Potem zaloguj się i wybierz historię.';
});

onSubmit('#f-logowanie', async (d, form) => {
  const { error } = await sb.auth.signInWithPassword({ email: d.email, password: d.haslo });
  if (error) throw error;
  form.reset();
  location.hash = 'konto';
});

onSubmit('#f-zgloszenie', async (d, form) => {
  const { error } = await sb.from('reports').insert({ imie: d.imie, kontakt: d.kontakt, miejsce: d.miejsce, rodzaj: d.rodzaj, opis: d.opis });
  if (error) throw error;
  form.reset();
  return 'Dziękujemy. Zgłoszenie zostało wysłane do weryfikacji.';
});

onSubmit('#f-dane', async d => {
  const { error } = await sb.rpc('update_my_profile', { p_imie: d.imie, p_nazwisko: d.nazwisko, p_telefon: d.telefon, p_miasto: d.miasto });
  if (error) throw error;
  await load();
  return 'Zapisano.';
});

onSubmit('#f-haslo', async (d, form) => {
  if (d.haslo !== d.haslo2) return 'Hasła nie są takie same.';
  const { error } = await sb.auth.updateUser({ password: d.haslo });
  if (error) throw error;
  form.reset();
  return 'Hasło zmienione.';
});

onSubmit('#f-aniol', async (d, form) => {
  const { error } = await sb.from('angel_requests').insert({ story: d.story, motywacja: d.motywacja });
  if (error) throw error;
  form.reset();
  await load();
  return 'Wniosek wysłany. Czeka na decyzję administratora.';
});

/* widoki: inne dla gościa, inne dla zalogowanego */
const guestViews = ['rejestracja', 'logowanie', 'zgloszenie'];
const memberViews = ['konto', 'ustawienia', 'opiekun', 'aniol', 'zgloszenie', 'admin'];
let logged = false;

function route() {
  const views = logged ? memberViews : guestViews;
  let id = location.hash.slice(1);
  if (!views.includes(id)) id = views[0];
  $$('.view').forEach(v => v.classList.toggle('on', v.id === id));
  $('.tabs.guest').hidden = logged;
  $('.tabs.member').hidden = !logged;
  const tab = id === 'aniol' && logged ? 'opiekun' : id;
  $$('.tabs a').forEach(a => a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (id === 'aniol') {
    try { const s = sessionStorage.getItem('story'); if (s) { $('#f-aniol [name=story]').value = s; sessionStorage.removeItem('story'); } } catch {}
  }
  scrollTo(0, 0);
}

/* tekst od użytkowników wstawiamy tylko przez textContent */
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function section(target, title, items) {
  const list = el('ul', '', 'list');
  items.forEach(({ head, lines, actions = [] }) => {
    const li = el('li');
    li.append(el('h3', head), ...lines.map(l => el('p', l)));
    const row = el('div', '', 'row');
    actions.forEach(([label, cls, run]) => {
      const b = el('button', label, cls);
      b.addEventListener('click', async () => {
        b.disabled = true;
        const { error } = await run();
        await load();
        if (error) $('#status').textContent = explain(error);
      });
      row.append(b);
    });
    li.append(row);
    list.append(li);
  });
  if (!items.length) list.append(el('li', 'Brak pozycji.'));
  $(target).append(el('h2', title), list);
}

const stories = { nadia: 'Mała Nadia i jej mama', jan: 'Pan Jan – samotność', rodzina: 'Nowy start dla rodziny' };
const states = { oczekuje: 'Czeka na decyzję', przyjete: 'Przyjęty: opiekujesz się tą historią', odrzucone: 'Odrzucony' };

let turn = 0;
async function load() {
  const run = ++turn, status = $('#status');
  const session = sb ? (await sb.auth.getSession()).data.session : null;
  if (run !== turn) return;
  logged = !!session;
  status.textContent = sb ? '' : 'Nie wczytała się biblioteka bazy danych.';
  ['#me', '#mine', '#angel-work', '#admin-work'].forEach(s => $(s).replaceChildren());
  $('#admin-tab').hidden = true;
  route();
  if (!session) return;

  const uid = session.user.id;
  const { data: me, error } = await sb.from('profiles').select('*').eq('id', uid).single();
  if (run !== turn) return;
  if (error) { status.textContent = explain(error); return; }
  const admin = me.role === 'admin' && me.approved;
  $('#admin-tab').hidden = !admin;
  for (const [k, v] of [['Imię i nazwisko', `${me.imie} ${me.nazwisko}`], ['E-mail', me.email], ['Telefon', me.telefon], ['Miejscowość', me.miasto],
    ['Rola', admin ? 'Administrator' : me.approved ? 'Anioł' : 'Użytkownik']]) $('#me').append(el('dt', k), el('dd', v));
  for (const name of ['imie', 'nazwisko', 'telefon', 'miasto']) $(`#f-dane [name=${name}]`).value = me[name];

  const [requests, reports] = await Promise.all([
    sb.from('angel_requests').select('*, profiles(imie,nazwisko,email,telefon,miasto)').order('created_at', { ascending: false }),
    me.approved ? sb.from('reports').select('*').order('created_at', { ascending: false }) : { data: [] }
  ]);
  if (run !== turn) return;
  if (requests.error || reports.error) { status.textContent = explain(requests.error || reports.error); return; }

  section('#mine', 'Twoje wnioski', requests.data.filter(r => r.user_id === uid)
    .map(r => ({ head: stories[r.story], lines: [states[r.status]] })));

  const by = s => reports.data.filter(r => r.status === s);
  const set = (id, state) => () => sb.from('reports').update({ status: state, verified_by: uid }).eq('id', id);
  const decide = (id, state) => () => sb.from('reports').update({ status: state }).eq('id', id);
  const card = (r, actions) => ({ head: `${r.rodzaj}: ${r.miejsce}`, lines: [r.opis, `Zgłasza: ${r.imie}, ${r.kontakt}`], actions });
  if (me.approved) section('#angel-work', 'Nowe zgłoszenia do weryfikacji', by('nowe').map(r =>
    card(r, [['Zweryfikowane', 'yes', set(r.id, 'zweryfikowane')], ['Odrzuć', '', set(r.id, 'odrzucone')]])));

  if (admin) {
    section('#admin-work', 'Wnioski o zostanie Aniołem', requests.data.filter(r => r.status === 'oczekuje').map(r => ({
      head: `${r.profiles.imie} ${r.profiles.nazwisko}: ${stories[r.story]}`,
      lines: [r.motywacja, `${r.profiles.email}, ${r.profiles.telefon}, ${r.profiles.miasto}`, 'Przyjęcie daje też dostęp do nowych zgłoszeń.'],
      actions: [['Przyjmij', 'yes', () => sb.rpc('decide_angel', { p_id: r.id, p_accept: true })], ['Odrzuć', '', () => sb.rpc('decide_angel', { p_id: r.id, p_accept: false })]]
    })));
    section('#admin-work', 'Zweryfikowane zgłoszenia', by('zweryfikowane').map(r =>
      card(r, [['Zatwierdź', 'yes', decide(r.id, 'zatwierdzone')], ['Odrzuć', '', decide(r.id, 'odrzucone')]])));
  }
}

$('#logout').addEventListener('click', async () => { await sb.auth.signOut(); location.hash = 'logowanie'; await load(); });
/* po zalogowaniu i wylogowaniu odświeżamy dane, przy zwykłym przejściu tylko widok */
addEventListener('hashchange', async () => {
  const session = sb ? (await sb.auth.getSession()).data.session : null;
  if (!!session !== logged) await load(); else route();
});
/* link z e-maila: biblioteka odczytuje sesję z adresu, potem otwieramy konto */
if (fromEmail && sb) sb.auth.getSession().then(() => { location.hash = 'konto'; load(); });
else load();
