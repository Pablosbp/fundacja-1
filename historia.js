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
  $('#cat').textContent = s.category; $('#demo').hidden = !s.demo;
  $('#title').textContent = s.title; $('#lead').textContent = s.lead || '';
  const paragraphs = verified ? (s.description || '').split('\n') : ['Pełny opis i zbiórka pojawią się, gdy opiekun potwierdzi zgłoszenie, a administrator zatwierdzi jego raport.'];
  $('#text').replaceChildren(...paragraphs.map(t => Object.assign(document.createElement('p'), { textContent: t })));
  /* przycisk widoczny, dopóki administrator nie wyłączy próśb; kolejne osoby mogą się zgłaszać */
  $('#be-angel').hidden = s.accepting === false; $('#be-angel').dataset.story = s.slug;
  $('#be-angel').textContent = s.has_guardian ? 'Zgłoś się jako kolejny Anioł' : 'Zostań opiekunem tej historii';
  $('#angelbar').hidden = !s.has_guardian; $('#angel').textContent = s.guardian || 'Opiekun';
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
$('#write').addEventListener('click', () => open('Napisz do Anioła', 'Wiadomości do opiekuna są w przygotowaniu.'));
$('#info-close').addEventListener('click', () => $('#info').close());
loadStories().then(({ stories, live }) => {
  list = stories;
  $('#notice').hidden = false;
  $('#notice').textContent = live ? 'Wersja testowa. Wpłaty nie są uruchomione.' : 'Podgląd z danymi przykładowymi. Wpłaty nie są uruchomione.';
  addEventListener('hashchange', show);
  show();
});
