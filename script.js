const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const burger = $('.burger'), nav = $('#nav');
const setMenu = on => { nav.classList.toggle('on', on); burger.setAttribute('aria-expanded', on); };
burger.addEventListener('click', () => setMenu(!nav.classList.contains('on')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

const info = $('#info'), story = $('#story');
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

/* widok historii (dane demonstracyjne) */
const data = [
  ['nadia', 'Rodzina', 'Mała Nadia i jej mama', 'Razem możemy więcej...', 'Nadia ma tylko 6 lat. Jej mama samotnie walczy o lepsze jutro dla córki. Liczy się każda pomoc, ciepło i spokój.', '8 500 zł', 65, 'Pomóż tej rodzinie'],
  ['jan', 'Senior', 'Pan Jan – samotność', 'Nie zostawiajmy go samego...', 'Pan Jan od dawna mieszka sam. Potrzebuje rozmowy, pomocy w zakupach i kogoś, kto o nim pamięta.', '3 000 zł', 40, 'Pomóż panu Janowi'],
  ['rodzina', 'Rodzina', 'Nowy start dla rodziny', 'Rodzina zasługuje na lepsze jutro...', 'Po trudnym czasie ta rodzina próbuje stanąć na nogi. Potrzebuje wsparcia na początek nowej drogi.', '6 000 zł', 25, 'Pomóż tej rodzinie']
];
let current = 0;
function show(i) {
  current = (i + data.length) % data.length;
  const [img, cat, title, lead, text, need, pct, btn] = data[current];
  $('#sp').src = $$('.card img')[0].closest('.carousel').querySelector(`[data-story="${current}"]`).closest('.card').querySelector('img').src;
  $('#sc').textContent = cat; $('#st').textContent = title; $('#sl').textContent = lead; $('#sx').textContent = text;
  $('#sn').textContent = need; $('#sb').style.width = pct + '%'; $('#spc').textContent = pct + '%'; $('#sbt').textContent = btn;
  $$('[data-go]').forEach((t, n) => t.setAttribute('aria-current', n === current));
}
$$('[data-story]').forEach(b => b.addEventListener('click', () => { show(+b.dataset.story); story.showModal(); }));
$$('[data-go]').forEach(b => b.addEventListener('click', () => show(+b.dataset.go)));
$$('[data-step]').forEach(b => b.addEventListener('click', () => show(current + +b.dataset.step)));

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
