const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const zl = n => n.toLocaleString('pl-PL') + ' zł';
let list = [], story, amount = 50;

function preview() {
  $('#pay span').textContent = amount > 0 ? `Wpłać ${zl(amount)}` : 'Wpłać';
  $('#result').textContent = '';
}
function pick(a) {
  amount = a;
  $$('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === a));
  preview();
}
function show() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'zbiorka' && story) return;
  story = list.find(s => s.slug === h) || list[0];
  if (!story) { $('#title').textContent = 'Nie ma jeszcze historii.'; return; }
  const s = story, verified = s.status === 'zweryfikowana', image = verified && /^images\/[\w-]+\.webp$/.test(s.image || '') ? s.image : null;
  document.title = s.title + ' – Street Angel';
  $('#state').replaceChildren(statusBar(s.status));
  $('#cover').hidden = !image; $('#nophoto').hidden = !!image;
  if (image) $('#cover').src = image;
  $('#nophoto span').textContent = verified ? 'Brak zdjęcia' : 'Zdjęcie pojawi się po weryfikacji';
  renderLive(s);
  $('#cat').textContent = s.category; $('#demo').hidden = !s.demo;
  $('#title').textContent = s.title; $('#lead').textContent = s.lead || '';
  const paragraphs = verified ? (s.description || '').split('\n') : ['Pełny opis i zbiórka pojawią się, gdy opiekun potwierdzi zgłoszenie, a administrator zatwierdzi jego raport.'];
  $('#text').replaceChildren(...paragraphs.map(t => Object.assign(document.createElement('p'), { textContent: t })));
  /* przycisk widoczny, dopóki administrator nie wyłączy próśb; kolejne osoby mogą się zgłaszać */
  $('#be-angel').hidden = s.accepting === false; $('#be-angel').dataset.story = s.slug;
  $('#be-angel').textContent = s.has_guardian ? 'Zgłoś się jako kolejny Anioł' : 'Zostań opiekunem tej historii';
  /* pasek i lista Aniołów tylko przy historii zweryfikowanej; pierwszy Anioł to ten, który pomógł ją zweryfikować */
  $('#angelbar').hidden = !(verified && s.has_guardian); $('#angel').textContent = s.guardian || 'Opiekun';
  { const d = dotNode((s.angels_online || [])[0]); if (d) $('#angel').append(d); }
  renderAngels(s);
  const ac = angelChip(s, 'button'), slot = $('#cover-angel');
  if (ac) { ac.type = 'button'; ac.addEventListener('click', () => { const b = $('#angels'); b.scrollIntoView({ behavior: 'smooth', block: 'center' }); const t = b.querySelector('.count button'); if (t && t.getAttribute('aria-expanded') === 'false') t.click(); }); }
  slot.replaceChildren(...(ac ? [ac] : []));
  const fund = verified && s.goal > 0;
  $('#jump').hidden = !fund;
  $('#zbiorka').hidden = !fund;
  if (fund) {
    const pct = Math.min(100, Math.round(s.raised / s.goal * 100));
    $('#raised').textContent = zl(s.raised); $('#goal').textContent = zl(s.goal);
    $('#fill').style.width = pct + '%'; $('.bar').setAttribute('aria-valuenow', pct);
    $('#pct').textContent = pct + '% celu';
    const days = s.ends_on ? Math.ceil((new Date(s.ends_on + 'T23:59:59') - Date.now()) / 864e5) : null;
    $('#ends').textContent = days === null ? '' : days > 0 ? `Koniec zbiórki za ${days} dni` : 'Zbiórka zakończona';
    $('#own').value = ''; pick(50);
  }
  $('#others').replaceChildren(...list.filter(o => o.slug !== s.slug).map(o => {
    const a = document.createElement('a');
    a.href = '#' + encodeURIComponent(o.slug);
    a.append(statusBar(o.status), o.title);
    return a;
  }));
  scrollTo(0, 0);
}
function renderAngels(s) {
  const box = $('#angels'), names = Array.isArray(s.angels) && s.angels.length ? s.angels : (s.guardian ? [s.guardian] : []), ids = s.angel_ids || [], online = s.angels_online || [];
  box.hidden = s.status !== 'zweryfikowana' || !names.length;
  if (box.hidden) return;
  const mk = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text, className: cls || '' });
  const first = document.createElement('p'); first.className = 'first';
  const f = ids[0] ? mk('a', names[0]) : mk('span', names[0]); if (ids[0]) { f.href = 'profil-aniola.html#' + ids[0]; f.className = 'who'; }
  const fb = document.createElement('b'); fb.append(f); { const d = dotNode(online[0]); if (d) fb.append(d); }
  first.append(mk('small', 'Anioł tej historii'), fb, mk('em', 'Pomógł zweryfikować historię'));
  box.replaceChildren(first);
  if (names.length < 2) return;
  const bar = document.createElement('div'); bar.className = 'count';
  const btn = mk('button', 'Zobacz wszystkich', 'btn line small'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'angel-all');
  bar.append(mk('span', 'Liczba Aniołów: ' + names.length), btn);
  const ol = document.createElement('ol'); ol.id = 'angel-all'; ol.hidden = true;
  ol.replaceChildren(...names.map((n, i) => { const li = document.createElement('li'); const nm = ids[i] ? mk('a', n) : mk('b', n); if (ids[i]) { nm.href = 'profil-aniola.html#' + ids[i]; nm.className = 'who'; } li.append(nm); { const d = dotNode(online[i]); if (d) li.append(d); } if (i === 0) li.append(mk('small', ' – pierwszy Anioł, pomógł zweryfikować historię')); return li; }));
  btn.addEventListener('click', () => { ol.hidden = !ol.hidden; btn.textContent = ol.hidden ? 'Zobacz wszystkich' : 'Zwiń listę'; btn.setAttribute('aria-expanded', String(!ol.hidden)); });
  box.append(bar, ol);
}
/* sekcja o transmisji; link do TikToka widać tylko wtedy, gdy administrator zatwierdził transmisję i jest ona aktywna */
function renderLive(s) {
  const box = $('#livebox');
  box.hidden = s.status !== 'zweryfikowana';
  if (box.hidden) return;
  const chip = liveChip(s), on = chip.tagName === 'A', p = document.createElement('p');
  p.textContent = on ? 'Anioł jest teraz na żywo z administracją Street Angel. Dołącz do transmisji na TikToku i dowiedz się więcej, komu pomagamy.'
    : 'Czasem Anioł prowadzi transmisję na żywo z miejsca spotkania, za zgodą osoby potrzebującej. Gdy będzie aktywna, ikona zmieni kolor na zielony i pojawi się link do TikToka.';
  box.className = 'livebox ' + (on ? 'on' : 'off');
  box.replaceChildren(chip, p);
  if (on) { const go = document.createElement('a'); go.className = 'btn solid'; go.textContent = 'Oglądaj na TikTok LIVE'; go.href = s.live_url; go.target = '_blank'; go.rel = 'noopener'; box.append(go); }
}
function open(title, text, extra = '') {
  $('#dt').textContent = title; $('#dp').textContent = text; $('#ds').textContent = extra;
  $('#info').showModal();
}
$$('[data-a]').forEach(b => b.addEventListener('click', () => { $('#own').value = ''; pick(+b.dataset.a); }));
$('#own').addEventListener('input', e => pick(Math.min(100000, Math.floor(+e.target.value) || 0)));
$('#pay').addEventListener('click', () => {
  $('#result').textContent = amount > 0 ? 'Wpłaty nie są jeszcze uruchomione. Nie pobraliśmy pieniędzy.' : 'Wpisz kwotę większą od zera.';
});
$('#share').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); $('#result').textContent = 'Skopiowano link do historii.'; }
  catch { $('#result').textContent = 'Skopiuj adres z paska przeglądarki.'; }
});
$('#jump').addEventListener('click', e => { e.preventDefault(); $('#zbiorka').scrollIntoView(); });
$('#support').addEventListener('click', () => open('Wsparcie Anioła', 'Tutaj zobaczysz, jak pomaga i pracuje Opiekun.', STORY_STATUS[story.status].note));
$('#write').addEventListener('click', () => {
  const id = (story.angel_ids || [])[0];
  if (id) location.href = 'wiadomosci.html#' + id; else open('Napisz do Anioła', 'Ten Anioł nie przyjmuje teraz wiadomości.');
});
$('#wings-btn').addEventListener('click', () => {
  const ids = story.angel_ids || [], on = story.angels_online || [];
  openWings((story.angels || []).map((name, i) => ({ id: ids[i], name, online: on[i] })), story.slug);
});
$('#info-close').addEventListener('click', () => $('#info').close());
loadStories().then(({ stories, live }) => {
  list = stories;
  $('#notice').hidden = false;
  $('#notice').textContent = live ? 'Wersja testowa. Wpłaty nie są uruchomione.' : 'Podgląd z danymi przykładowymi. Wpłaty nie są uruchomione.';
  addEventListener('hashchange', show);
  show();
});
/* status transmisji odświeżamy co pół minuty bez przeładowania strony */
setInterval(async () => {
  if (document.hidden || !story) return;
  const { stories, live } = await loadStories();
  if (!live) return;
  const fresh = stories.find(x => x.slug === story.slug);
  if (fresh) { story = fresh; list = stories; renderLive(fresh); }
}, 30000);
