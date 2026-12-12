const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const views = ['rejestracja', 'logowanie', 'zgloszenie', 'panel'];
function route() {
  const id = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'rejestracja';
  $$('.view').forEach(v => v.classList.toggle('on', v.id === id));
  $$('.tabs a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();

/* makieta: nic nie jest zapisywane ani wysyłane */
$$('form').forEach(form => form.addEventListener('submit', e => {
  e.preventDefault();
  const p2 = form.elements.haslo2;
  if (p2 && p2.value !== form.elements.haslo.value) {
    p2.setCustomValidity('Hasła nie są takie same.'); p2.reportValidity(); return;
  }
  form.reset();
  if (form.dataset.go) location.hash = form.dataset.go;
  else form.querySelector('.done').textContent = form.dataset.done;
}));
$$('[name=haslo2]').forEach(i => i.addEventListener('input', () => i.setCustomValidity('')));

const panel = {
  aniol: { title: 'Zgłoszenia do weryfikacji', yes: 'Zweryfikowane', done: 'Przekazano do administratora', items: [
    ['Zgłoszenie przykładowe 1', 'Starszy mężczyzna, okolice dworca. Potrzebna ciepła odzież.'],
    ['Zgłoszenie przykładowe 2', 'Rodzina potrzebuje żywności.']] },
  admin: { title: 'Do zatwierdzenia', yes: 'Zatwierdź', done: 'Zatwierdzone', items: [
    ['Nowy Anioł: konto przykładowe', 'Czeka na zatwierdzenie konta.'],
    ['Historia przykładowa', 'Zweryfikowana przez Anioła, czeka na publikację.']] }
};
let role = 'aniol';
function render() {
  const r = panel[role], count = s => r.items.filter(i => i[2] === s).length;
  $('#panel h2').textContent = r.title;
  $('.stats').innerHTML = [['Oczekuje', count(undefined)], ['Przyjęte', count('yes')], ['Odrzucone', count('no')]]
    .map(([t, n]) => `<div><b>${n}</b>${t}</div>`).join('');
  $('.list').innerHTML = r.items.map(([t, d, s], n) => `<li><span class="demo-tag">Dane demonstracyjne</span><h3>${t}</h3><p>${d}</p>${
    s ? `<p class="state">${s === 'yes' ? r.done : 'Odrzucone'}</p>`
      : `<div class="row"><button class="yes" data-n="${n}" data-s="yes">${r.yes}</button><button data-n="${n}" data-s="no">Odrzuć</button></div>`}</li>`).join('');
}
$('.list').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) { panel[role].items[b.dataset.n][2] = b.dataset.s; render(); }
});
$$('[data-role]').forEach(b => b.addEventListener('click', () => {
  role = b.dataset.role;
  $$('[data-role]').forEach(x => x.setAttribute('aria-pressed', x === b));
  render();
}));
render();
