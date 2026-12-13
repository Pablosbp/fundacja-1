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

/* karuzela: telefon przewija, komputer zmienia kolejność */
const track = $('.carousel'), cards = $$('.card'), wide = matchMedia('(min-width:900px)'), dots = $('.dots');
let index = 0;
const mark = () => [...dots.children].forEach((d, i) => d.setAttribute('aria-current', i === index));
function go(i) {
  index = (i + cards.length) % cards.length;
  cards.forEach((c, n) => c.style.order = wide.matches ? (n - index + cards.length) % cards.length : '');
  track.scrollTo({ left: wide.matches ? 0 : cards[index].offsetLeft - cards[0].offsetLeft });
  mark();
}
cards.forEach((_, i) => {
  const d = document.createElement('button');
  d.setAttribute('aria-label', `Historia ${i + 1}`);
  d.addEventListener('click', () => go(i));
  dots.append(d);
});
$('.slider>.prev').addEventListener('click', () => go(index - 1));
$('.slider>.next').addEventListener('click', () => go(index + 1));
track.addEventListener('scrollend', () => {
  if (wide.matches) return;
  index = Math.round(track.scrollLeft / (cards[1].offsetLeft - cards[0].offsetLeft)); mark();
});
wide.addEventListener('change', () => go(0));
go(0);
