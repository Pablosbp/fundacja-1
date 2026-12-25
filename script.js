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
let all = [], cards = [], index = 0;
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
function render(filter) {
  cards = all.filter(s => !filter || s.status === filter).map(card);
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
loadStories().then(({ stories }) => { all = stories; render($('[data-filter][aria-pressed=true]').dataset.filter); });
