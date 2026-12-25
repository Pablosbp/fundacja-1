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
  if (/duplicate key/i.test(m)) return 'Takie zgłoszenie już wysłałeś.';
  if (/Najpierw przydziel/i.test(m)) return 'Najpierw zatwierdź Anioła dla tej historii.';
  if (/row-level security/i.test(m)) return 'Ta historia nie przyjmuje już próśb o Anioła.';
  if (/ma już opiekuna/i.test(m)) return 'Ta historia ma już opiekuna.';
  if (/schema cache|does not exist|Could not find/i.test(m)) return 'Baza nie jest jeszcze przygotowana.';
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
  return 'Zgłoszenie wysłane. Czeka na decyzję administratora.';
});

/* widoki: inne dla gościa, inne dla zalogowanego */
const guestViews = ['rejestracja', 'logowanie', 'zgloszenie'];
onSubmit('#f-historia', async (d, form) => {
  const { error } = await sb.from('stories').insert({ public_title: d.public_title, public_summary: d.public_summary, title: d.title, category: d.category, lead: d.lead, description: d.description, goal: +d.goal, ends_on: d.ends_on || null });
  if (error) throw error;
  form.reset();
  await load();
  return 'Dodano. Historia jest na stronie jako niezweryfikowana.';
});

/* widoki */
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
  items.forEach(({ head, lines, extra, actions = [] }) => {
    const li = el('li');
    li.append(el('h3', head), ...lines.map(l => el('p', l)));
    if (extra) li.append(extra);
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

const states = { oczekuje: 'Czeka na decyzję administratora', przyjete: 'Przyjęte: jesteś opiekunem', odrzucone: 'Odrzucone' };

/* raport Opiekuna: pliki trafiają do prywatnego schowka "raporty" */
const FILE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'application/pdf': 'pdf' };
const day = d => new Date(d).toLocaleDateString('pl-PL');

async function sendReport(uid, slug, form) {
  const data = new FormData(form), files = [...form.elements.pliki.files];
  if (files.length > 10) return 'Możesz dodać najwyżej 10 plików.';
  const wrong = files.find(f => !FILE_TYPES[f.type] || f.size > 50 * 1024 * 1024);
  if (wrong) return `Plik „${wrong.name}” jest za duży (limit 50 MB) albo ma nieobsługiwany format.`;
  const box = sb.storage.from('raporty'), paths = [];
  try {
    for (const [i, file] of files.entries()) {
      form.querySelector('.done').textContent = `Wysyłam plik ${i + 1} z ${files.length}…`;
      const path = `${uid}/${slug}/${crypto.randomUUID()}.${FILE_TYPES[file.type]}`;
      const { error } = await box.upload(path, file, { contentType: file.type });
      if (error) throw error;
      paths.push(path);
    }
    const { error } = await sb.from('guardian_reports').insert({ story: slug, visit_date: data.get('visit_date'), opis: data.get('opis'), consent: data.has('consent'), files: paths });
    if (error) throw error;
  } catch (err) {
    if (paths.length) await box.remove(paths);
    throw err;
  }
  await load();
  return '';
}

function reportForm(uid, slug) {
  const form = el('form');
  const field = (text, tag, props) => {
    const label = el('label', text, 'full'), input = document.createElement(tag);
    Object.assign(input, props);
    label.append(input);
    return label;
  };
  const today = new Date().toLocaleDateString('sv');
  const consent = el('label', '', 'check'), tick = document.createElement('input');
  Object.assign(tick, { type: 'checkbox', name: 'consent', required: true });
  consent.append(tick, el('span', 'Osoba lub rodzina wiedziała o wizycie i zgodziła się na spotkanie oraz na zebranie tych materiałów.'));
  const out = el('p', '', 'done'), send = el('button', 'Wyślij raport', 'btn solid');
  out.setAttribute('role', 'status');
  form.append(
    field('Data wizyty', 'input', { type: 'date', name: 'visit_date', required: true, max: today }),
    field('Opis wizyty: co widziałeś i jaka pomoc jest potrzebna', 'textarea', { name: 'opis', rows: 5, required: true, maxLength: 4000 }),
    field('Zdjęcia, filmy lub dokumenty PDF (do 10 plików, każdy do 50 MB)', 'input', { type: 'file', name: 'pliki', multiple: true, accept: Object.keys(FILE_TYPES).join(',') }),
    consent, send, out);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    send.disabled = true;
    try { out.textContent = await sendReport(uid, slug, form); }
    catch (err) { out.textContent = explain(err); }
    finally { send.disabled = false; }
  });
  return form;
}

function storyCard(s, uid, reports) {
  const box = el('article', '', 'story-box');
  box.append(statusBar(s.status), el('h2', s.title), el('p', `${s.category}. Cel: ${s.goal ? s.goal.toLocaleString('pl-PL') + ' zł' : 'ustala administrator'}`));
  s.description.split('\n').forEach(t => box.append(el('p', t)));
  const link = el('a', 'Zobacz stronę historii', 'btn line small');
  link.href = 'historia.html#' + encodeURIComponent(s.slug);
  const verify = el('div', '', 'verify');
  verify.append(el('h3', 'Zweryfikuj historię'));
  const last = reports?.find(r => r.story === s.slug && r.user_id === uid);
  if (s.status === 'zweryfikowana') verify.append(el('p', 'Historia jest zweryfikowana. Dziękujemy.', 'state'));
  else if (!reports) verify.append(el('p', 'Wysyłanie raportów nie jest jeszcze włączone w bazie.', 'state'));
  else if (last?.status === 'oczekuje') verify.append(el('p', `Raport z ${day(last.visit_date)} wysłany. Czeka na decyzję administratora.`, 'state'));
  else {
    if (last?.status === 'odrzucony') verify.append(el('p', 'Poprzedni raport został odrzucony' + (last.admin_note ? `: ${last.admin_note}` : '.'), 'state'));
    verify.append(el('p', 'Status: czeka na Twój raport', 'state'),
      el('p', 'Przed spotkaniem uprzedź, że przyjdziesz jako opiekun, żeby potwierdzić potrzebę pomocy i sporządzić raport.'),
      el('p', 'Zdjęcia, nagrania i dokumenty zbieraj tylko za wcześniejszą zgodą. W wersji testowej dodawaj wyłącznie przykładowe pliki.'),
      reportForm(uid, s.slug));
  }
  box.append(link, verify);
  return box;
}

/* podgląd plików raportu przez linki ważne godzinę */
function media(paths, urls) {
  const wrap = el('div', '', 'media');
  if (!paths.length) wrap.append(el('p', 'Bez załączników.'));
  paths.forEach((path, i) => {
    const url = urls.get(path), ext = path.split('.').pop();
    if (!url) { wrap.append(el('p', `Plik ${i + 1}: nie udało się otworzyć.`)); return; }
    const link = el('a', `Otwórz plik ${i + 1} (${ext})`);
    link.href = url; link.target = '_blank'; link.rel = 'noopener';
    if (['jpg', 'png', 'webp'].includes(ext)) { const img = el('img'); img.src = url; img.alt = `Załącznik ${i + 1}`; wrap.append(img); }
    if (['mp4', 'mov', 'webm'].includes(ext)) { const video = el('video'); video.src = url; video.controls = true; video.preload = 'metadata'; wrap.append(video); }
    wrap.append(link);
  });
  return wrap;
}

let turn = 0;
async function load() {
  const run = ++turn, status = $('#status');
  const session = sb ? (await sb.auth.getSession()).data.session : null;
  if (run !== turn) return;
  logged = !!session;
  status.textContent = sb ? '' : 'Nie wczytała się biblioteka bazy danych.';
  ['#me', '#mine', '#my-stories', '#admin-work'].forEach(s => $(s).replaceChildren());
  $('#admin-tab').hidden = $('#guard-tab').hidden = true;
  route();
  if (!session) return;

  const uid = session.user.id;
  const { data: me, error } = await sb.from('profiles').select('*').eq('id', uid).single();
  if (run !== turn) return;
  if (error) { status.textContent = explain(error); return; }
  const admin = me.role === 'admin' && me.approved;
  $('#admin-tab').hidden = !admin;
  for (const name of ['imie', 'nazwisko', 'telefon', 'miasto']) $(`#f-dane [name=${name}]`).value = me[name];

  const [requests, visible, publicList, reports] = await Promise.all([
    sb.from('angel_requests').select('*, profiles(imie,nazwisko,email,telefon,miasto)').order('created_at', { ascending: false }),
    sb.from('stories').select('*').order('created_at'),
    sb.rpc('public_stories'),
    admin ? sb.from('reports').select('*').eq('status', 'nowe').order('created_at', { ascending: false }) : { data: [] }
  ]);
  if (run !== turn) return;
  const failed = [requests, visible, publicList, reports].find(r => r.error);
  if (failed) { status.textContent = explain(failed.error); return; }

  /* osobno, żeby reszta panelu działała także przed aktualizacją bazy */
  const visits = await sb.from('guardian_reports').select('*, profiles(imie,nazwisko)').order('created_at', { ascending: false });
  if (run !== turn) return;
  const visitList = visits.error ? null : visits.data;
  const urls = new Map();
  const waiting = admin && visitList ? visitList.filter(r => r.status === 'oczekuje') : [];
  const paths = waiting.flatMap(r => r.files);
  if (paths.length) {
    const { data } = await sb.storage.from('raporty').createSignedUrls(paths, 3600);
    if (run !== turn) return;
    (data || []).forEach(f => f.signedUrl && urls.set(f.path, f.signedUrl));
  }

  const mine = visible.data.filter(s => s.guardian_id === uid);
  $('#guard-tab').hidden = !mine.length;
  for (const [k, v] of [['Imię i nazwisko', `${me.imie} ${me.nazwisko}`], ['E-mail', me.email], ['Telefon', me.telefon], ['Miejscowość', me.miasto],
    ['Rola', admin ? 'Administrator' : mine.length ? 'Opiekun historii (Anioł)' : 'Użytkownik']]) $('#me').append(el('dt', k), el('dd', v));
  $('#my-stories').append(...(mine.length ? mine.map(s => storyCard(s, uid, visitList)) : [el('p', 'Nie masz jeszcze historii pod opieką.')]));

  const select = $('#f-aniol [name=story]'), chosen = select.value;
  select.replaceChildren(new Option('Wybierz historię', ''), ...publicList.data.filter(s => s.accepting !== false).map(s => new Option(s.has_guardian ? `${s.title} (ma już Anioła, decyduje administrator)` : s.title, s.slug)));
  select.value = chosen;
  let wanted = '';
  try { wanted = sessionStorage.getItem('story') || ''; } catch {}
  if (wanted && location.hash === '#aniol') { select.value = wanted; try { sessionStorage.removeItem('story'); } catch {} }

  const titleOf = slug => (visible.data.find(s => s.slug === slug) || publicList.data.find(s => s.slug === slug) || {}).title || slug;
  const own = requests.data.filter(r => r.user_id === uid);
  if (own.length) section('#mine', 'Twoje zgłoszenia na opiekuna', own.map(r => ({ head: titleOf(r.story), lines: [states[r.status]] })));

  if (!admin) return;
  const taken = slug => !!visible.data.find(s => s.slug === slug)?.guardian_id;
  section('#admin-work', 'Zgłoszenia na opiekuna', requests.data.filter(r => r.status === 'oczekuje').map(r => ({
    head: `${r.profiles.imie} ${r.profiles.nazwisko}: ${titleOf(r.story)}`,
    lines: [r.motywacja, `${r.profiles.email}, ${r.profiles.telefon}, ${r.profiles.miasto}`,
      taken(r.story) ? 'Ta historia ma już opiekuna. Możesz tylko odrzucić albo najpierw odebrać opiekę.' : 'Przyjęty opiekun zobaczy pełny opis tej historii.'],
    actions: [...(taken(r.story) ? [] : [['Zatwierdź', 'yes', () => sb.rpc('decide_angel', { p_id: r.id, p_accept: true })]]), ['Odrzuć', '', () => sb.rpc('decide_angel', { p_id: r.id, p_accept: false })]]
  })));
  if (!visitList) $('#admin-work').append(el('h2', 'Raporty opiekunów'), el('p', 'Uruchom w Supabase nowy plik wszystko.sql, żeby włączyć raporty.'));
  else section('#admin-work', 'Raporty opiekunów', waiting.map(r => {
    const extra = el('div'), label = el('label', 'Powód odrzucenia (zobaczy go opiekun)'), note = el('input');
    note.maxLength = 500;
    label.append(note);
    extra.append(media(r.files, urls), label);
    return { head: `${r.profiles.imie} ${r.profiles.nazwisko}: ${titleOf(r.story)}`,
      lines: [`Wizyta: ${day(r.visit_date)}. Zgoda na spotkanie i materiały potwierdzona przez opiekuna.`, r.opis, 'Po zatwierdzeniu historia, opis i zbiórka staną się publiczne. Załączniki zostają prywatne.'],
      extra,
      actions: [['Zatwierdź', 'yes', () => sb.rpc('decide_report', { p_id: r.id, p_accept: true })], ['Odrzuć', '', () => sb.rpc('decide_report', { p_id: r.id, p_accept: false, p_note: note.value })]] };
  }));
  section('#admin-work', 'Zgłoszone osoby', reports.data.map(r => ({
    head: `${r.rodzaj}: ${r.miejsce}`, lines: [r.opis, `Zgłasza: ${r.imie}, ${r.kontakt}`, 'Historia z tego zgłoszenia czeka w sekcji Historie jako niezweryfikowana i ukryta. Ustaw tam cel i zaznacz „Widoczna na stronie”, potem kliknij Obsłużone.'],
    actions: [['Obsłużone', 'yes', () => sb.from('reports').update({ status: 'zatwierdzone' }).eq('id', r.id)], ['Odrzuć', '', () => sb.from('reports').update({ status: 'odrzucone' }).eq('id', r.id)]]
  })));
  section('#admin-work', 'Historie', visible.data.map(s => {
    const guardian = publicList.data.find(p => p.slug === s.slug)?.guardian;
    const extra = el('div', '', 'edit'), goal = el('input'), ends = el('input'), shown = el('input');
    Object.assign(goal, { type: 'number', min: 1, max: 10000000, value: s.goal ?? '', placeholder: 'Cel (zł)' });
    Object.assign(ends, { type: 'date', value: s.ends_on || '' });
    Object.assign(shown, { type: 'checkbox', checked: s.published });
    const l1 = el('label', 'Cel zbiórki (zł)'), l2 = el('label', 'Zbiórka do dnia'), l3 = el('label', 'Widoczna na stronie', 'check');
    l1.append(goal); l2.append(ends); l3.prepend(shown);
    extra.append(l1, l2, l3);
    return { head: s.title, extra,
      lines: [`Status: ${STORY_STATUS[s.status].label}${s.published ? '' : ' (ukryta, czeka na Twoją decyzję)'}`, s.requests_open ? 'Prośby o Anioła: przyjmowane' : 'Prośby o Anioła: wyłączone (przycisk ukryty na stronie)', s.guardian_id ? `Opiekun: ${guardian || 'przydzielony'}` : 'Bez opiekuna'],
      actions: [
        [s.requests_open ? 'Wyłącz prośby o Anioła' : 'Włącz prośby o Anioła', '', () => sb.rpc('admin_set_requests', { p_slug: s.slug, p_open: !s.requests_open })],
        ...(s.status === 'niezweryfikowana' ? [['Zmień status na Oczekująca', '', () => sb.rpc('admin_set_status', { p_slug: s.slug, p_status: 'oczekujaca' })]] : []),
        ...(s.status === 'oczekujaca' ? [['Zmień status na Niezweryfikowana', '', () => sb.rpc('admin_set_status', { p_slug: s.slug, p_status: 'niezweryfikowana' })]] : []),
        ['Zapisz', 'yes', () => sb.rpc('admin_edit_story', { p_slug: s.slug, p_goal: goal.value ? +goal.value : null, p_ends_on: ends.value || null, p_published: shown.checked })],
        ...(s.guardian_id ? [['Odbierz opiekę', '', () => sb.rpc('remove_guardian', { p_slug: s.slug })]] : [])] };
  }));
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
