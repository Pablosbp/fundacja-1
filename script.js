const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const burger = $('.burger'), nav = $('#nav');
const setMenu = on => { nav.classList.toggle('on', on); burger.setAttribute('aria-expanded', on); };
burger.addEventListener('click', () => setMenu(!nav.classList.contains('on')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

const info = $('#info');
const texts = {
  join: ['Zostań Aniołem', 'Zapisy dla wolontariuszy są w przygotowaniu.'],
  report: ['Zgłoś osobę potrzebującą', 'Formularz zgłoszeń nie jest jeszcze aktywny. Jeśli czyjeś życie lub zdrowie jest zagrożone, zadzwoń pod numer 112.'],
  pay: ['Wpłaty nieaktywne', 'To historia demonstracyjna. Strona nie przyjmuje teraz żadnych wpłat.'],
  soon: ['Wkrótce', 'Ta część strony jest w przygotowaniu.']
};
$$('[data-dialog]').forEach(b => b.addEventListener('click', () => {
  [$('#dt').textContent, $('#dp').textContent] = texts[b.dataset.dialog];
  info.showModal();
}));
$$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

/* historie: pobranie, filtr statusu, karuzela */
const track = $('.carousel'), dots = $('.dots');
let all = [], cards = [], index = 0, angels = [];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const step = () => cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
const mark = () => [...dots.children].forEach((d, i) => d.setAttribute('aria-current', i === index));
function go(i) {
  if (!cards.length) return;
  index = (i + cards.length) % cards.length;
  track.scrollTo({ left: cards[index].offsetLeft - cards[0].offsetLeft });
  mark();
}
function card(s) {
  const li = el('li', 'card'), image = safeImage(s.image);
  if (image) { const img = el('img'); img.src = image; img.alt = ''; li.append(img); }
  else { const ph = el('div', 'no-photo'); ph.innerHTML = '<svg aria-hidden="true"><use href="#logo"/></svg>'; li.append(ph); }
  if (s.demo) li.append(el('span', 'pill', 'Dane demonstracyjne'));
  const chip = liveChip(s);
  if (chip) li.append(chip);
  const ac = angelChip(s);
  if (ac) li.append(ac);
  const body = el('div'), more = el('a', 'more', 'Czytaj więcej →');
  more.href = 'historia.html#' + encodeURIComponent(s.slug);
  more.append(el('span', 'sr', ': ' + s.title));
  body.append(statusBar(s.status), el('h3', '', s.title), el('p', '', s.lead), more);
  li.append(body);
  return li;
}
/* baner „Nasze Anioły”: ostatni element karuzeli, prowadzi do listy Aniołów */
function angelsCard() {
  const li = el('li', 'card angels-card');
  li.innerHTML = '<svg class="ac-wings" aria-hidden="true"><use href="#wings"/></svg>';
  const body = el('div'), n = angels.length;
  const count = n ? `${n} ${n === 1 ? 'Anioł' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'Anioły' : 'Aniołów')}, którzy pomagają` : 'Ludzie, którzy pomagają';
  const faces = el('span', 'ac-faces');
  angels.slice(0, 5).forEach((a, i) => {
    const f = el('i', 'ac-face', (a.name || 'A').trim().charAt(0).toUpperCase());
    f.style.zIndex = 10 - i;
    f.title = a.name;
    if (a.online) f.append(el('b', 'dot on'));
    faces.append(f);
  });
  if (n > 5) faces.append(el('i', 'ac-face more-n', '+' + (n - 5)));
  const more = el('a', 'more', 'Zobacz wszystkich →');
  more.href = 'aniolowie.html';
  body.append(el('h3', '', 'NASZE ANIOŁY'), el('p', '', count), faces, more);
  li.append(body);
  return li;
}
function render(filter) {
  cards = [...all.filter(s => !filter || s.status === filter).map(card), angelsCard()];
  track.replaceChildren(...cards);
  $('.empty').hidden = cards.length > 1;
  dots.replaceChildren(...cards.map((_, i) => {
    const d = el('button');
    d.setAttribute('aria-label', `Historia ${i + 1}`);
    d.addEventListener('click', () => go(i));
    return d;
  }));
  index = 0; track.scrollLeft = 0; mark();
}
$$('[data-filter]').forEach(b => b.addEventListener('click', () => {
  $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x === b));
  render(b.dataset.filter);
}));
$('.slider>.prev').addEventListener('click', () => go(index - 1));
$('.slider>.next').addEventListener('click', () => go(index + 1));
track.addEventListener('scrollend', () => { index = Math.round(track.scrollLeft / step()); mark(); });
Promise.all([loadStories(), loadAngelsList()]).then(([{ stories }, list]) => { all = stories; angels = list; render($('[data-filter][aria-pressed=true]').dataset.filter); });
