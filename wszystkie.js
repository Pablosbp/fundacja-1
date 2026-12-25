/* lista wszystkich historii: filtr statusu i wyszukiwanie po tytule; najnowsze na początku */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
let all = [], filter = ['zweryfikowana', 'oczekujaca'].includes(location.hash.slice(1)) ? location.hash.slice(1) : '';
const norm = t => (t || '').toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function draw() {
  const q = norm($('#q').value.trim());
  const rows = all.filter(s => (!filter || s.status === filter) && (!q || norm(s.title).includes(q) || norm(s.lead).includes(q)));
  $('#grid').replaceChildren(...rows.map(storyCard));
  $('#none').hidden = rows.length > 0;
  $('#n').textContent = rows.length ? `Historii: ${rows.length}` : '';
}
$$('[data-filter]').forEach(b => {
  b.setAttribute('aria-pressed', b.dataset.filter === filter);
  b.addEventListener('click', () => { filter = b.dataset.filter; $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
});
$('#q').addEventListener('input', draw);
loadStories().then(({ stories }) => { all = stories.slice().reverse(); draw(); });
