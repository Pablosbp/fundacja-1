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
  if (/Podaj link do TikTok/i.test(m)) return 'Wklej link do swojego TikTok LIVE (zaczyna się od https://www.tiktok.com/).';
  if (/nie czeka na zatwierdzenie/i.test(m)) return 'Ta historia została już zatwierdzona.';
  if (/row-level security/i.test(m)) return 'Nie masz do tego uprawnień albo ta opcja jest wyłączona.';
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

/* pole „Inna osoba” pokazuje dodatkowe pytanie */
const relacja = $('#f-zgloszenie [name=relacja]'), relacjaInna = $('#relacja-inna');
relacja.addEventListener('change', () => {
  const other = relacja.value === 'inne';
  relacjaInna.hidden = !other;
  relacjaInna.querySelector('input').required = other;
});
let myData = null;
function fillReport() {
  const rep = $('#f-zgloszenie');
  if (myData && !rep.imie.value) rep.imie.value = myData.imie;
  if (myData && !rep.kontakt.value) rep.kontakt.value = myData.email;
}
onSubmit('#f-zgloszenie', async (d, form) => {
  if (!logged) return 'Zaloguj się, aby zgłosić osobę.';
  const who = d.relacja === 'inne' ? (d.relacja_inna || '').trim() : d.relacja;
  if (!who) return 'Napisz, kim jesteś dla tej historii.';
  const { error } = await sb.from('reports').insert({ imie: d.imie, kontakt: d.kontakt, miejsce: d.miejsce, rodzaj: d.rodzaj, opis: d.opis, relacja: who });
  if (error) throw error;
  form.reset();
  relacjaInna.hidden = true;
  fillReport();
  return 'Dziękujemy. Zgłoszenie zostało wysłane do weryfikacji.';
});

onSubmit('#f-dane', async d => {
  const { error } = await sb.rpc('update_my_profile', { p_imie: d.imie, p_nazwisko: d.nazwisko, p_telefon: d.telefon, p_miasto: d.miasto });
  if (error) throw error;
  await load();
  return 'Zapisano.';
});

onSubmit('#f-profil-aniola', async (d) => {
  const { error } = await sb.rpc('update_my_angel_profile', { p_visible: d.visible === 'on', p_bio: d.bio || '' });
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
  return 'Dodano. Historia jest niezweryfikowana i widzisz ją tylko Ty. Zatwierdź ją w sekcji Historie.';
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
  $('#f-zgloszenie').hidden = !logged;
  $('#zgloszenie-gate').hidden = logged;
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
/* administrator: do 3 zdjęć tła strony głównej (karuzela). Zdjęcie jest zmniejszane i zapisywane jako WebP. */
async function heroEditor() {
  const box = el('div', '', 'hero-ed'), SBU = 'https://xvbtglmwzsmlqgpmvacw.supabase.co/storage/v1/object/public/strona/';
  const toWebp = async file => {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / bmp.width);
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/webp', 0.85));
    if (!blob) throw new Error('Nie udało się przygotować zdjęcia');
    return blob;
  };
  const draw = async () => {
    const { data, error } = await sb.from('site_hero').select('slot,path,alt').order('slot');
    box.replaceChildren(el('h2', 'Zdjęcia strony głównej'));
    if (error) { box.append(el('p', 'Uruchom w Supabase nowy plik wszystko.sql, żeby włączyć zmianę zdjęć.')); return; }
    box.append(el('p', 'Do 3 zdjęć w karuzeli tła na górze strony głównej. Najlepiej zdjęcie poziome, z osobami po prawej stronie. Jeśli nie dodasz żadnego, zostaje zdjęcie domyślne. Dodawaj tylko zdjęcia, do których masz prawa, a osoby widoczne na nich wyraziły zgodę na publikację.', 'hint'));
    const msg = el('p', '', 'state'); msg.setAttribute('role', 'status');
    const grid = el('div', '', 'hero-grid');
    for (let slot = 1; slot <= 3; slot++) {
      const row = (data || []).find(r => r.slot === slot), card = el('div', '', 'hero-slot');
      card.append(el('h3', `Zdjęcie ${slot}`));
      if (row) { const im = el('img'); im.src = SBU + row.path; im.alt = row.alt || ''; card.append(im); }
      else card.append(el('p', slot === 1 ? 'Puste: pokazuje się zdjęcie domyślne.' : 'Puste.', 'state'));
      const file = Object.assign(el('input'), { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
      const alt = Object.assign(el('input'), { type: 'text', maxLength: 200, placeholder: 'Opis zdjęcia (dla czytników ekranu)', value: row?.alt || '' });
      const save = el('button', row ? 'Zmień zdjęcie' : 'Dodaj zdjęcie', 'btn solid'), del = el('button', 'Usuń', 'btn line');
      const lf = el('label', 'Plik zdjęcia'), la = el('label', 'Opis');
      lf.append(file); la.append(alt);
      save.addEventListener('click', async () => {
        if (!file.files[0] && !(row && alt.value !== (row.alt || ''))) { msg.textContent = 'Wybierz plik zdjęcia.'; return; }
        save.disabled = del.disabled = true; msg.textContent = 'Zapisuję…';
        try {
          let path = row?.path;
          if (file.files[0]) {
            if (file.files[0].size > 15 * 1024 * 1024) throw new Error('Zdjęcie jest za duże (maks. 15 MB).');
            const blob = await toWebp(file.files[0]);
            path = `hero-${slot}-${Date.now()}.webp`;
            const up = await sb.storage.from('strona').upload(path, blob, { contentType: 'image/webp' });
            if (up.error) throw up.error;
          }
          const { error: e2 } = await sb.rpc('admin_set_hero', { p_slot: slot, p_path: path, p_alt: alt.value.trim() });
          if (e2) throw e2;
          if (row && path !== row.path) await sb.storage.from('strona').remove([row.path]);
          await draw();
        } catch (e) { msg.textContent = explain(e); save.disabled = del.disabled = false; }
      });
      del.addEventListener('click', async () => {
        if (!row) return;
        save.disabled = del.disabled = true;
        const { error: e3 } = await sb.rpc('admin_clear_hero', { p_slot: slot });
        if (e3) { msg.textContent = explain(e3); save.disabled = del.disabled = false; return; }
        await sb.storage.from('strona').remove([row.path]);
        await draw();
      });
      card.append(lf, la, save); if (row) card.append(del);
      grid.append(card);
    }
    box.append(grid, msg);
  };
  await draw();
  return box;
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
  const out = el('p', '', 'done'), send = el('button', 'Wyślij raport ze spotkania', 'btn solid');
  out.setAttribute('role', 'status');
  form.append(
    field('Data spotkania', 'input', { type: 'date', name: 'visit_date', required: true, max: today }),
    field('Uwagi i notatka ze spotkania: co widziałeś i jaka pomoc jest potrzebna', 'textarea', { name: 'opis', rows: 5, required: true, maxLength: 4000 }),
    field('Zdjęcia, filmy lub dokumenty PDF jako pliki (do 10 plików, każdy do 50 MB)', 'input', { type: 'file', name: 'pliki', multiple: true, accept: Object.keys(FILE_TYPES).join(',') }),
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

/* STREET LIVE: transmisję prowadzi administracja na TikTok LIVE; Anioł dostaje link od administratora */
const TIKTOK = /^https:\/\/((www|vm|vt|m)\.)?tiktok\.com\//;
const savedTikTok = () => { try { return localStorage.getItem('tiktokLive') || ''; } catch { return ''; } };
let liveRows = null, liveSlots = [], liveTimer = 0;

function liveButton(label, cls, run) {
  const b = el('button', label, cls);
  b.addEventListener('click', async () => {
    b.disabled = true;
    const { error } = await run();
    if (error) $('#status').textContent = explain(error);
    await refreshLive(true);
  });
  return b;
}
const HELP = { weryfikacja: 'Weryfikacja historii', zywnosc: 'Żywność', odziez: 'Odzież', zabawki: 'Zabawki', inne: 'Inna pomoc' };
const liveName = r => `${r.profiles?.imie || ''} ${r.profiles?.nazwisko || ''}`.trim() || 'Anioł';

/* blok w panelu Anioła; odtwarzamy go tylko wtedy, gdy zmienił się stan, żeby nie kasować zaznaczonej zgody */
function liveBox(slug, uid, status) {
  const verified = status === 'zweryfikowana';
  const box = el('div', '', 'live');
  let last = null;
  const render = force => {
    const mine = (liveRows || []).find(r => r.story === slug && r.user_id === uid && ['prosba', 'na_zywo'].includes(r.status));
    const sig = liveRows === null ? 'brak' : mine ? `${mine.id}:${mine.status}` : 'wolne';
    if (sig === last && !force) return;
    last = sig;
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    icon.setAttribute('class', 'live-icon'); icon.setAttribute('aria-hidden', 'true'); use.setAttribute('href', '#live'); icon.append(use);
    const head = el('h3', '', 'live-head');
    head.append(icon, 'STREET LIVE', mine?.status === 'na_zywo' ? el('span', 'NA ŻYWO', 'badge on') : el('span', 'LIVE', 'badge'));
    box.replaceChildren(head, el('p', mine?.status === 'na_zywo' ? 'Administracja czeka na Ciebie' : verified ? 'Pokaż na żywo, jak pomagasz' : 'Najszybsza droga do weryfikacji tej historii', 'state'));
    if (mine) box.append(el('p', `Cel transmisji: ${HELP[mine.help_type] || HELP.weryfikacja}${mine.help_note ? '. ' + mine.help_note : ''}`, 'state'));
    if (liveRows === null) { box.append(el('p', 'Street Live będzie dostępny po aktualizacji bazy.', 'state')); return; }
    if (!mine) {
      const form = el('form'), tick = document.createElement('input'), label = el('label', '', 'check'), go = el('button', verified ? 'Wyślij prośbę o STREET LIVE' : 'Poproś o transmisję na żywo', 'btn solid');
      Object.assign(tick, { type: 'checkbox', required: true });
      label.append(tick, el('span', 'Osoba potrzebująca pomocy (oraz każdy, kto będzie widoczny lub słyszalny, a w przypadku dzieci ich opiekunowie) wyraziła zgodę na PUBLICZNĄ transmisję na żywo na TikToku, którą widzowie mogą oglądać i nagrywać, oraz na rozmowę z administratorem Street Angel.'));
      /* przy historii zweryfikowanej Anioł wybiera, jak chce pomóc; przy oczekującej transmisja służy weryfikacji */
      let kind = null, more = null;
      if (verified) {
        kind = el('select'); [['zywnosc', 'Żywność'], ['odziez', 'Odzież'], ['zabawki', 'Zabawki'], ['inne', 'Inna pomoc']].forEach(([v, t]) => kind.append(Object.assign(el('option', t), { value: v })));
        more = Object.assign(el('textarea'), { rows: 3, maxLength: 300, placeholder: 'Opisz krótko, jak chcesz pomóc (np. przywiozę obiady na tydzień)' });
        const l1 = el('label', 'Jak chcesz pomóc?'), l2 = el('label', 'Opis (opcjonalnie)');
        l1.append(kind); l2.append(more); form.append(l1, l2);
      }
      form.append(label, go);
      form.addEventListener('submit', async e => {
        e.preventDefault(); go.disabled = true;
        const row = { story: slug, consent: true };
        if (verified) Object.assign(row, { help_type: kind.value, help_note: more.value.trim() });
        const { error } = await sb.from('live_sessions').insert(row);
        if (error) $('#status').textContent = explain(error);
        await refreshLive(true);
      });
      box.append(el('p', verified
          ? 'Ta historia jest już zweryfikowana i nie wymaga kolejnej weryfikacji. Chcesz pomóc od siebie, np. dowieźć żywność, odzież albo zabawki? Wyślij prośbę o STREET LIVE: po akceptacji dostaniesz link, połączysz się z administracją i wspólnie pokażecie, jak wspierasz tę osobę.'
          : 'Za zgodą osoby potrzebującej wejdź na żywo prosto z miejsca spotkania, porozmawiaj z nami i pomóż zweryfikować tę historię nawet tego samego dnia. Zacznij od zapytania osoby o zgodę: to Twoja najważniejsza rola jako Anioła.'),
        el('p', 'TikTok LIVE jest publiczny. Najpierw ustal zgodę z osobą na miejscu i nie pokazuj twarzy dzieci, adresu ani dokumentów bez wyraźnej zgody.'), form);
    } else if (mine.status === 'prosba') {
      box.append(el('p', 'Prośba wysłana. Czekaj, aż administrator rozpocznie transmisję. Ten ekran odświeży się sam.', 'state'),
        liveButton('Anuluj prośbę', '', () => sb.rpc('live_cancel', { p_id: mine.id })));
    } else {
      const join = el('a', 'Wejdź na TikTok LIVE Street Angel', 'btn solid');
      join.href = TIKTOK.test(mine.watch_url) ? mine.watch_url : '#'; join.target = '_blank'; join.rel = 'noopener';
      box.append(el('p', 'Administracja jest na żywo. Otwórz TikTok LIVE i poproś o dołączenie jako gość. Administrator Cię zaakceptuje.', 'state'), join,
        liveButton('Zakończ', '', () => sb.rpc('live_cancel', { p_id: mine.id })));
    }
  };
  render();
  liveSlots.push(render);
  return box;
}

async function refreshLive(force) {
  const { data, error } = await sb.from('live_sessions').select('*, profiles(imie,nazwisko)').order('created_at', { ascending: false }).limit(50);
  liveRows = error ? null : data;
  liveSlots.forEach(render => render(force));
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
      el('h4', 'Raport ze spotkania'),
      el('p', 'Przed spotkaniem uprzedź, że przyjdziesz jako opiekun, żeby potwierdzić potrzebę pomocy i sporządzić raport.'),
      el('p', 'Zdjęcia, nagrania i dokumenty zbieraj tylko za wcześniejszą zgodą. W wersji testowej dodawaj wyłącznie przykładowe pliki.'),
      reportForm(uid, s.slug));
  }
  if (s.guardian_id !== uid) verify.replaceChildren(el('h3', 'Jesteś dodatkowym Aniołem tej historii'),
    el('p', s.status === 'zweryfikowana' ? 'Historia jest zweryfikowana. Możesz pomagać od siebie i pokazać to na żywo w STREET LIVE (powyżej).' : 'Weryfikację prowadzi pierwszy Anioł. Ty możesz prowadzić transmisję STREET LIVE podczas spotkania.'));
  box.append(link, liveBox(s.slug, uid, s.status), verify);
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

/* lista historii pod opieką: ponumerowane pudełka, pełny panel rozwija się po kliknięciu (jeden naraz) */
let openSlug = '';
function storyList(stories, uid, reports) {
  const list = el('ol', '', 'story-list'), items = [];
  stories.forEach((s, i) => {
    const li = el('li', '', 'story-item'), head = el('button', '', 'story-head'), panel = el('div', '', 'story-panel');
    const chip = el('span', STORY_STATUS[s.status].label, 'chip ' + s.status);
    head.type = 'button';
    head.append(el('span', String(i + 1), 'num'), el('span', s.title, 'name'), chip, el('span', '', 'chev'));
    panel.append(storyCard(s, uid, reports));
    const set = on => { head.setAttribute('aria-expanded', on); panel.hidden = !on; li.classList.toggle('open', on); };
    items.push([s.slug, set]);
    head.addEventListener('click', () => {
      openSlug = openSlug === s.slug ? '' : s.slug;
      items.forEach(([slug, fn]) => fn(slug === openSlug));
      if (openSlug) li.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    set(s.slug === openSlug);
    li.append(head, panel);
    list.append(li);
  });
  return list;
}

function startLivePolling() {
  clearInterval(liveTimer);
  if (liveRows !== null && liveSlots.length) liveTimer = setInterval(() => { if (!document.hidden) refreshLive(); }, 8000);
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
  $('#f-profil-aniola [name=visible]').checked = me.visible !== false;
  $('#f-profil-aniola [name=bio]').value = me.bio || '';
  /* licznik nieprzeczytanych wiadomości (osobno, żeby panel działał też przed aktualizacją bazy) */
  sb.rpc('unread_messages').then(({ data, error: e }) => { const b = $('#msg-unread'); b.hidden = e || !data; b.textContent = data || ''; });
  /* dane do zgłoszenia podpowiadamy z konta */
  myData = me;
  fillReport();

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

  /* kilku Aniołów na historię; przed aktualizacją bazy działa pierwszy Anioł */
  const gr = await sb.from('story_guardians').select('*, profiles(imie,nazwisko)').order('created_at');
  if (run !== turn) return;
  const guardRows = gr.error ? null : gr.data;
  const mySlugs = new Set([...(guardRows || []).filter(g => g.user_id === uid).map(g => g.story), ...visible.data.filter(s => s.guardian_id === uid).map(s => s.slug)]);
  /* niezweryfikowane (ukryte) widzi tylko administrator w zakładce Administracja */
  const mine = visible.data.filter(s => mySlugs.has(s.slug) && s.status !== 'niezweryfikowana');
  clearInterval(liveTimer); liveSlots = []; liveRows = null;
  const lv = await sb.from('live_sessions').select('*, profiles(imie,nazwisko)').order('created_at', { ascending: false }).limit(50);
  if (run !== turn) return;
  liveRows = lv.error ? null : lv.data;
  $('#guard-tab').hidden = !mine.length;
  for (const [k, v] of [['Imię i nazwisko', `${me.imie} ${me.nazwisko}`], ['E-mail', me.email], ['Telefon', me.telefon], ['Miejscowość', me.miasto],
    ['Rola', admin ? 'Administrator' : mine.length ? 'Opiekun historii (Anioł)' : 'Użytkownik']]) $('#me').append(el('dt', k), el('dd', v));
  $('#my-stories').append(...(mine.length ? [el('p', 'Kliknij historię, żeby otworzyć jej panel.', 'hint-list'), storyList(mine, uid, visitList)] : [el('p', 'Nie masz jeszcze historii pod opieką.')]));

  const select = $('#f-aniol [name=story]'), chosen = select.value;
  select.replaceChildren(new Option('Wybierz historię', ''), ...publicList.data.filter(s => s.accepting !== false).map(s => new Option(s.has_guardian ? `${s.title} (ma już Anioła, decyduje administrator)` : s.title, s.slug)));
  select.value = chosen;
  let wanted = '';
  try { wanted = sessionStorage.getItem('story') || ''; } catch {}
  if (wanted && location.hash === '#aniol') { select.value = wanted; try { sessionStorage.removeItem('story'); } catch {} }

  const titleOf = slug => (visible.data.find(s => s.slug === slug) || publicList.data.find(s => s.slug === slug) || {}).title || slug;
  const own = requests.data.filter(r => r.user_id === uid);
  if (own.length) section('#mine', 'Twoje zgłoszenia na opiekuna', own.map(r => ({ head: titleOf(r.story), lines: [states[r.status]] })));

  startLivePolling();
  if (!admin) return;
  const taken = slug => !!visible.data.find(s => s.slug === slug)?.guardian_id;
  if (liveRows !== null) {
    const box = el('div', '', 'live-admin');
    let last = null;
    const render = force => {
      const active = liveRows.filter(r => ['prosba', 'na_zywo'].includes(r.status));
      const sig = active.map(r => `${r.id}:${r.status}`).join();
      if (sig === last && !force) return;
      last = sig;
      box.replaceChildren();
      const list = el('ul', '', 'list');
      active.forEach(r => {
        const li = el('li'), note = el('input'), row = el('div', '', 'row'), url = el('input');
        note.maxLength = 500; note.placeholder = 'Notatka (opcjonalnie)';
        Object.assign(url, { type: 'url', maxLength: 300, placeholder: 'Link do Twojego TikTok LIVE', value: r.status === 'na_zywo' ? r.watch_url : savedTikTok() });
        const open = r.status === 'na_zywo' && TIKTOK.test(r.watch_url) ? Object.assign(el('a', 'Otwórz TikTok LIVE', 'btn line small'), { href: r.watch_url, target: '_blank', rel: 'noopener' }) : el('span');
        li.append(el('h3', `${liveName(r)}: ${titleOf(r.story)}`),
          el('p', `Cel: ${HELP[r.help_type] || HELP.weryfikacja}${r.help_note ? '. ' + r.help_note : ''}`, 'state'),
          el('p', r.status === 'prosba' ? 'Prosi o transmisję. Anioł potwierdził zgodę osoby na miejscu.' : 'Transmisja trwa.', 'state'),
          el('p', r.status === 'prosba' ? 'Włącz TikTok LIVE, wklej tu link do niego i kliknij Rozpocznij. Anioł dostanie link i poprosi o dołączenie jako gość, a Ty go zaakceptujesz w TikToku.' : 'Zaakceptuj Anioła w TikToku, gdy poprosi o dołączenie.'), r.status === 'prosba' ? url : open, note);
        if (r.status === 'prosba') row.append(liveButton('Rozpocznij transmisję', 'yes', () => { if (!TIKTOK.test(url.value.trim())) return { error: { message: 'Podaj link do TikTok LIVE' } }; try { localStorage.setItem('tiktokLive', url.value.trim()); } catch {} return sb.rpc('live_start', { p_id: r.id, p_url: url.value.trim() }); }), liveButton('Odrzuć', '', () => sb.rpc('live_reject', { p_id: r.id, p_note: note.value })));
        else if ((r.help_type || 'weryfikacja') !== 'weryfikacja') row.append(liveButton('Zakończ transmisję', 'yes', () => sb.rpc('live_end', { p_id: r.id, p_verify: false, p_note: note.value })));
        else row.append(liveButton('Zakończ i zweryfikuj historię', 'yes', () => sb.rpc('live_end', { p_id: r.id, p_verify: true, p_note: note.value })), liveButton('Zakończ bez weryfikacji', '', () => sb.rpc('live_end', { p_id: r.id, p_verify: false, p_note: note.value })));
        li.append(row); list.append(li);
      });
      if (!active.length) list.append(el('li', 'Brak aktywnych próśb o transmisję.'));
      box.append(list);
    };
    render();
    liveSlots.push(render);
    $('#admin-work').append(el('h2', 'STREET LIVE'), box);
  }
  if (admin) $('#admin-work').append(await heroEditor());
  section('#admin-work', 'Zgłoszenia na opiekuna', requests.data.filter(r => r.status === 'oczekuje').map(r => ({
    head: `${r.profiles.imie} ${r.profiles.nazwisko}: ${titleOf(r.story)}`,
    lines: [r.motywacja, `${r.profiles.email}, ${r.profiles.telefon}, ${r.profiles.miasto}`,
      taken(r.story) ? 'Ta historia ma już pierwszego Anioła. Zatwierdzenie doda tę osobę jako kolejnego Anioła (z dostępem do pełnego opisu i STREET LIVE).' : 'Przyjęty opiekun zobaczy pełny opis tej historii.'],
    actions: [['Zatwierdź', 'yes', () => sb.rpc('decide_angel', { p_id: r.id, p_accept: true })], ['Odrzuć', '', () => sb.rpc('decide_angel', { p_id: r.id, p_accept: false })]]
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
  section('#admin-work', 'Zgłoszone osoby (niezweryfikowane)', reports.data.map(r => {
    const story = visible.data.find(s => s.report_id === r.id);
    return { head: `${r.rodzaj}: ${r.miejsce}`,
      lines: [r.opis, `Zgłasza: ${r.imie}, ${r.kontakt}. Kim jest dla tej osoby: ${r.relacja || 'nie podano'}`,
        'Ta historia jest niezweryfikowana i widzisz ją tylko Ty. Po zatwierdzeniu pojawi się na stronie jako Oczekująca, z możliwością zostania Aniołem.'],
      actions: [...(story ? [['Zatwierdź', 'yes', () => sb.rpc('approve_story', { p_slug: story.slug })]] : []),
        ['Odrzuć', '', () => sb.from('reports').update({ status: 'odrzucone' }).eq('id', r.id)]] };
  }));
  const msgReports = admin ? await sb.rpc('admin_message_reports') : { data: [] };
  if (admin && !msgReports.error) section('#admin-work', 'Zgłoszone rozmowy', (msgReports.data || []).filter(r => r.status === 'nowe').map(r => {
    const extra = el('div', ''), show = el('button', 'Pokaż rozmowę', 'btn line small'), out = el('div', '', 'convo');
    show.type = 'button';
    show.addEventListener('click', async () => {
      const { data, error: e } = await sb.rpc('admin_read_reported', { p_report: r.id });
      out.replaceChildren(...(e ? [el('p', explain(e))] : data.map(m => el('p', `${m.from_name} (${new Date(m.created_at).toLocaleString('pl-PL')}): ${m.body}`))));
    });
    extra.append(show, out);
    return { head: `${r.reporter_name} zgłasza rozmowę z: ${r.other_name}`, lines: [r.note ? `Powód: ${r.note}` : 'Bez opisu powodu.'], extra,
      actions: [['Zamknij zgłoszenie', 'yes', () => sb.rpc('admin_close_message_report', { p_id: r.id })]] };
  }));
  section('#admin-work', 'Historie', visible.data.map(s => {
    const guardian = publicList.data.find(p => p.slug === s.slug)?.guardian;
    const angels = guardRows ? guardRows.filter(g => g.story === s.slug) : [];
    const extra = el('div', '', 'edit'), goal = el('input'), ends = el('input'), shown = el('input');
    Object.assign(goal, { type: 'number', min: 1, max: 10000000, value: s.goal ?? '', placeholder: 'Cel (zł)' });
    Object.assign(ends, { type: 'date', value: s.ends_on || '' });
    Object.assign(shown, { type: 'checkbox', checked: s.published });
    const l1 = el('label', 'Cel zbiórki (zł)'), l2 = el('label', 'Zbiórka do dnia'), l3 = el('label', 'Widoczna na stronie', 'check');
    l1.append(goal); l2.append(ends); l3.prepend(shown);
    extra.append(l1, l2, l3);
    return { head: s.title, extra,
      lines: [`Status: ${STORY_STATUS[s.status].label}${s.status === 'niezweryfikowana' ? ' (widoczna tylko dla Ciebie)' : s.published ? '' : ' (ukryta)'}`, s.requests_open ? 'Prośby o Anioła: przyjmowane' : 'Prośby o Anioła: wyłączone (przycisk ukryty na stronie)', angels.length ? `Aniołowie: ${angels.map((g, i) => liveName(g) + (g.user_id === s.guardian_id ? ' (pierwszy)' : '')).join(', ')}` : s.guardian_id ? `Opiekun: ${guardian || 'przydzielony'}` : 'Bez opiekuna'],
      actions: [
        [s.requests_open ? 'Wyłącz prośby o Anioła' : 'Włącz prośby o Anioła', '', () => sb.rpc('admin_set_requests', { p_slug: s.slug, p_open: !s.requests_open })],
        ...(s.status === 'niezweryfikowana' ? [['Zatwierdź: pokaż jako Oczekująca', 'yes', () => sb.rpc('approve_story', { p_slug: s.slug })]] : []),
        ...(s.status === 'oczekujaca' ? [['Wycofaj do Niezweryfikowanej (ukryj)', '', () => sb.rpc('admin_set_status', { p_slug: s.slug, p_status: 'niezweryfikowana' })]] : []),
        ['Zapisz', 'yes', () => sb.rpc('admin_edit_story', { p_slug: s.slug, p_goal: goal.value ? +goal.value : null, p_ends_on: ends.value || null, p_published: shown.checked })],
        ...(angels.length ? angels.map(g => [`Odbierz opiekę: ${liveName(g)}`, '', () => sb.rpc('remove_story_guardian', { p_slug: s.slug, p_user: g.user_id })])
          : s.guardian_id ? [['Odbierz opiekę', '', () => sb.rpc('remove_guardian', { p_slug: s.slug })]] : [])] };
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
