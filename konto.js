const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* publiczne wartości projektu Supabase; dostęp do danych pilnują reguły z supabase/schema.sql */
const sb = window.supabase?.createClient('https://xvbtglmwzsmlqgpmvacw.supabase.co', 'sb_publishable_0IcmisY-2NQp2FJobj1mJQ_xKuKep-J');

const views = ['rejestracja', 'logowanie', 'zgloszenie', 'panel'];
const fromEmail = location.hash.includes('access_token=');
function route() {
  const id = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'rejestracja';
  $$('.view').forEach(v => v.classList.toggle('on', v.id === id));
  $$('.tabs a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
  if (id === 'panel') loadPanel();
}

function explain(error) {
  const m = error?.message || '';
  if (/Invalid login/i.test(m)) return 'Zły e-mail lub hasło.';
  if (/not confirmed/i.test(m)) return 'Najpierw potwierdź adres, klikając link w e-mailu.';
  if (/already registered/i.test(m)) return 'Konto z tym adresem już istnieje.';
  if (/rate limit/i.test(m)) return 'Za dużo prób. Spróbuj za kilka minut.';
  if (/not authorized/i.test(m)) return 'Serwer nie może wysłać e-maila na ten adres.';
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
  if (data.session) { location.hash = 'panel'; return; }
  return 'Sprawdź skrzynkę i kliknij link potwierdzający. Potem administrator zatwierdzi konto.';
});

onSubmit('#f-logowanie', async (d, form) => {
  const { error } = await sb.auth.signInWithPassword({ email: d.email, password: d.haslo });
  if (error) throw error;
  form.reset();
  location.hash = 'panel';
});

onSubmit('#f-zgloszenie', async (d, form) => {
  const { error } = await sb.from('reports').insert({ imie: d.imie, kontakt: d.kontakt, miejsce: d.miejsce, rodzaj: d.rodzaj, opis: d.opis });
  if (error) throw error;
  form.reset();
  return 'Dziękujemy. Zgłoszenie zostało wysłane do weryfikacji.';
});

/* panel: tekst od użytkowników wstawiamy tylko przez textContent */
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function section(title, items) {
  const list = el('ul', '', 'list');
  items.forEach(({ head, lines, actions }) => {
    const li = el('li');
    li.append(el('h3', head), ...lines.map(l => el('p', l)));
    const row = el('div', '', 'row');
    actions.forEach(([label, cls, run]) => {
      const b = el('button', label, cls);
      b.addEventListener('click', async () => {
        b.disabled = true;
        const { data, error } = await run().select('id');
        await loadPanel();
        if (error || !data.length) $('#who').textContent = error ? explain(error) : 'Nie zapisano zmiany.';
      });
      row.append(b);
    });
    li.append(row);
    list.append(li);
  });
  if (!items.length) list.append(el('li', 'Brak pozycji.'));
  $('#lists').append(el('h2', title), list);
}

let loading = 0;
async function loadPanel() {
  const run = ++loading, who = $('#who'), lists = $('#lists');
  const signedIn = on => { $('#logout').hidden = $('#refresh').hidden = !on; };
  lists.replaceChildren();
  signedIn(false);
  if (!sb) { who.textContent = 'Nie wczytała się biblioteka bazy danych.'; return; }
  const { data: { session } } = await sb.auth.getSession();
  if (run !== loading) return;
  if (!session) { who.textContent = 'Zaloguj się, aby zobaczyć panel.'; return; }
  signedIn(true);
  const uid = session.user.id;
  const { data: me, error } = await sb.from('profiles').select('*').eq('id', uid).single();
  if (run !== loading) return;
  if (error) { who.textContent = explain(error); return; }
  if (!me.approved) { who.textContent = 'Konto czeka na zatwierdzenie przez administratora.'; return; }
  const admin = me.role === 'admin';
  who.textContent = `${me.imie || me.email}, rola: ${admin ? 'Administrator' : 'Anioł'}`;

  const [reports, waiting] = await Promise.all([
    sb.from('reports').select('*').order('created_at', { ascending: false }),
    admin ? sb.from('profiles').select('*').eq('approved', false).order('created_at') : { data: [] }
  ]);
  if (run !== loading) return;
  if (reports.error || waiting.error) { who.textContent = explain(reports.error || waiting.error); return; }

  const set = (id, status) => () => sb.from('reports').update({ status, verified_by: uid }).eq('id', id);
  const decide = (id, status) => () => sb.from('reports').update({ status }).eq('id', id);
  const card = (r, actions) => ({ head: `${r.rodzaj}: ${r.miejsce}`, lines: [r.opis, `Zgłasza: ${r.imie}, ${r.kontakt}`], actions });
  const by = s => reports.data.filter(r => r.status === s);

  if (admin) {
    section('Konta do zatwierdzenia', waiting.data.map(p => ({
      head: `${p.imie} ${p.nazwisko}`, lines: [`${p.email}, ${p.telefon}, ${p.miasto}`],
      actions: [['Zatwierdź konto', 'yes', () => sb.from('profiles').update({ approved: true }).eq('id', p.id)]]
    })));
    section('Zweryfikowane, czekają na zatwierdzenie', by('zweryfikowane').map(r =>
      card(r, [['Zatwierdź', 'yes', decide(r.id, 'zatwierdzone')], ['Odrzuć', '', decide(r.id, 'odrzucone')]])));
  }
  section('Nowe zgłoszenia', by('nowe').map(r =>
    card(r, [['Zweryfikowane', 'yes', set(r.id, 'zweryfikowane')], ['Odrzuć', '', set(r.id, 'odrzucone')]])));
}

$('#refresh').addEventListener('click', loadPanel);
$('#logout').addEventListener('click', async () => { await sb.auth.signOut(); location.hash = 'logowanie'; });
addEventListener('hashchange', route);
/* po kliknięciu w link z e-maila biblioteka odczytuje sesję z adresu, potem otwieramy panel */
if (fromEmail && sb) sb.auth.getSession().then(() => { location.hash = 'panel'; route(); });
else route();
