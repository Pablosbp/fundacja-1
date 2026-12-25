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
const card = storyCard;
/* na stronie głównej karuzela pokazuje 3 najnowsze historie, reszta jest pod „Zobacz wszystko” */
const SHOWN = 3;
/* baner „Nasze Anioły” pod karuzelą: liczba Aniołów, awatary, link do listy */
function renderAnglesBanner() {
  const box = $('#cb-angels-body'), n = angels.length;
  const word = n === 1 ? 'Anioł' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'Anioły' : 'Aniołów');
  $('#cb-count').textContent = n ? `${n} ${word}, którzy pomagają` : 'Ludzie, którzy pomagają';
  const faces = $('#cb-faces'); faces.replaceChildren();
  angels.slice(0, 6).forEach((a, i) => {
    const f = el('i', 'ac-face', (a.name || 'A').trim().charAt(0).toUpperCase());
    f.title = a.name; f.style.zIndex = 10 - i;
    if (a.online) f.append(el('b', 'dot on'));
    faces.append(f);
  });
  if (n > 6) faces.append(el('i', 'ac-face more-n', '+' + (n - 6)));
}
/* dwie przykładowe karty uzupełniają widok, gdy zweryfikowanych historii jest mniej niż 3; znikają same, gdy pojawią się prawdziwe */
const EXAMPLES = [
  { example: true, status: 'zweryfikowana', slug: 'przyklad-1', title: 'Samotny senior', lead: 'Przykładowa karta. Tutaj pojawi się zweryfikowana historia.', image: 'images/story-jan.webp' },
  { example: true, status: 'zweryfikowana', slug: 'przyklad-2', title: 'Nowy start dla rodziny', lead: 'Przykładowa karta. Tutaj pojawi się zweryfikowana historia.', image: 'images/story-rodzina.webp' }
];
function render(filter) {
  let list = all.filter(s => !filter || s.status === filter).slice(0, SHOWN);
  if (filter === 'zweryfikowana') list = [...list, ...EXAMPLES].slice(0, SHOWN);
  cards = list.map(card);
  track.replaceChildren(...cards);
  $('.empty').hidden = cards.length > 0;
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
Promise.all([loadStories(), loadAngelsList()]).then(([{ stories }, list]) => { all = sortStories(stories); angels = list; renderAnglesBanner();
  /* start: 3 najnowsze zweryfikowane; gdy żadnej jeszcze nie ma, pokazujemy oczekujące */
  if (!all.some(s => s.status === 'zweryfikowana')) $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x.dataset.filter === 'oczekujaca'));
  render($('[data-filter][aria-pressed=true]').dataset.filter); });
