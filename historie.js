/* wspólne dla strony głównej, historii i konta */
const STORY_STATUS = {
  niezweryfikowana: { label: 'Niezweryfikowana', note: 'To zgłoszenie czeka na zatwierdzenie administratora.' },
  oczekujaca: { label: 'Oczekująca', note: 'Ta historia czeka na weryfikację przez Anioła.' },
  zweryfikowana: { label: 'Zweryfikowana', note: 'Opiekun zweryfikował historię.' }
};
function statusBar(status) {
  const n = document.createElement('p');
  n.className = 'state-bar ' + status;
  n.textContent = STORY_STATUS[status].label;
  return n;
}
const safeImage = src => /^images\/[\w-]+\.webp$/.test(src || '') ? src : null;

/* przykład pokazywany, gdy baza jest niedostępna */
const DEMO_STORIES = [
  { slug: 'nadia', status: 'zweryfikowana', title: 'Mała Nadia i jej mama', category: 'Rodzina', lead: 'Razem możemy więcej...', description: 'Nadia ma 6 lat i nie rozstaje się ze swoim misiem. Mieszka z mamą w wynajętym pokoju.\nMama Nadii straciła pracę i trudno jej opłacić czynsz i rachunki.\nChcemy pomóc im przetrwać zimę w ciepłym domu.', image: 'images/story-nadia.webp', goal: 8500, raised: 5525, ends_on: null, guardian: null, has_guardian: false, demo: true },
  { slug: 'jan', status: 'oczekujaca', title: 'Samotny senior', category: 'Senior', lead: 'Zgłoszenie dotyczące starszej osoby. Czeka na weryfikację.', demo: true },
  { slug: 'rodzina', status: 'oczekujaca', title: 'Nowy start dla rodziny', category: 'Rodzina', lead: 'Zgłoszenie dotyczące rodziny. Czeka na weryfikację.', demo: true }
];
async function loadStories() {
  try {
    const key = 'sb_publishable_0IcmisY-2NQp2FJobj1mJQ_xKuKep-J';
    const res = await fetch('https://xvbtglmwzsmlqgpmvacw.supabase.co/rest/v1/rpc/public_stories', {
      method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) throw new Error(res.status);
    return { stories: await res.json(), live: true };
  } catch { return { stories: DEMO_STORIES, live: false }; }
}

/* lista Aniołów do banera „Nasze Anioły”; przy błędzie baner pokazuje się bez awatarów */
async function loadAngelsList() {
  try {
    const key = 'sb_publishable_0IcmisY-2NQp2FJobj1mJQ_xKuKep-J';
    const res = await fetch('https://xvbtglmwzsmlqgpmvacw.supabase.co/rest/v1/rpc/public_angels', {
      method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) throw new Error(res.status);
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch { return []; }
}

/* kamera przy zweryfikowanych historiach: zielona, gdy trwa transmisja na TikTok LIVE; czerwona przekreślona, gdy nie */
const TIKTOK_URL = /^https:\/\/((www|vm|vt|m)\.)?tiktok\.com\//;
/* „Mój Anioł” na zdjęciu zweryfikowanej historii; przy 2 i więcej Aniołach dochodzi okrągła ikonka z liczbą */
function angelChip(s, tag = 'span') {
  const names = Array.isArray(s.angels) && s.angels.length ? s.angels : (s.guardian ? [s.guardian] : []);
  if (s.status !== 'zweryfikowana' || !names.length) return null;
  const chip = document.createElement(tag);
  chip.className = 'angel-chip';
  chip.innerHTML = '<svg aria-hidden="true"><use href="#logo"/></svg>';
  const t = document.createElement('span'), small = document.createElement('small'), b = document.createElement('b');
  small.textContent = 'Mój Anioł'; b.textContent = names[0];
  if ((s.angels_online || [])[0]) { const d = document.createElement('i'); d.className = 'dot on'; d.title = 'Online'; b.append(d); }
  t.append(small, b); chip.append(t);
  if (names.length > 1) {
    const n = document.createElement('i'); n.className = 'count'; n.textContent = names.length;
    chip.append(n); chip.setAttribute('aria-label', `Mój Anioł: ${names[0]}. Liczba Aniołów: ${names.length}`);
  } else chip.setAttribute('aria-label', 'Mój Anioł: ' + names[0]);
  return chip;
}
function liveChip(s) {
  if (s.status !== 'zweryfikowana') return null;
  const on = TIKTOK_URL.test(s.live_url || '');
  const chip = document.createElement(on ? 'a' : 'span');
  chip.className = 'live-chip ' + (on ? 'on' : 'off');
  chip.innerHTML = `<svg aria-hidden="true"><use href="#${on ? 'live' : 'live-off'}"/></svg>`;
  chip.append(on ? 'NA ŻYWO' : 'LIVE OFF');
  if (on) { chip.href = s.live_url; chip.target = '_blank'; chip.rel = 'noopener'; chip.setAttribute('aria-label', 'Transmisja na żywo na TikToku: ' + s.title); }
  else chip.title = 'Transmisja nie trwa teraz';
  return chip;
}

/* kolejność: najpierw zweryfikowane (od najnowszej), potem pozostałe (od najnowszej); baza daje od najstarszej */
function sortStories(list) {
  const newest = list.slice().reverse();
  return [...newest.filter(s => s.status === 'zweryfikowana'), ...newest.filter(s => s.status !== 'zweryfikowana')];
}

/* karta historii: strona główna i lista wszystkich historii */
const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
function storyCard(s) {
  const li = h('li', 'card'), image = safeImage(s.image);
  if (image) { const img = h('img'); img.src = image; img.alt = ''; li.append(img); }
  else { const ph = h('div', 'no-photo'); ph.innerHTML = '<svg aria-hidden="true"><use href="#logo"/></svg>'; li.append(ph); }
  if (s.example) li.append(h('span', 'pill', 'Przykład, nie prawdziwa historia'));
  else if (s.demo) li.append(h('span', 'pill', 'Dane demonstracyjne'));
  const chip = liveChip(s);
  if (chip) li.append(chip);
  const ac = angelChip(s);
  if (ac) li.append(ac);
  const body = h('div'), more = h(s.example ? 'span' : 'a', 'more', s.example ? 'Tu pojawi się kolejna historia' : 'Czytaj więcej →');
  if (!s.example) { more.href = 'historia.html#' + encodeURIComponent(s.slug); more.append(h('span', 'sr', ': ' + s.title)); }
  body.append(statusBar(s.status), h('h3', '', s.title), h('p', '', s.lead), more);
  li.append(body);
  return li;
}

