const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const data = {
  nadia: { title: 'Mała Nadia i jej mama', cat: 'Rodzina', lead: 'Razem możemy więcej...', angel: 'Kasia', goal: 8500, raised: 5525, donors: 47, btn: 'Pomóż tej rodzinie',
    text: ['Nadia ma 6 lat i nie rozstaje się ze swoim misiem. Mieszka z mamą w wynajętym pokoju na skraju miasta.', 'Mama Nadii straciła pracę i od kilku miesięcy trudno jej opłacić czynsz i rachunki. Szuka nowego zajęcia, ale potrzebuje czasu.', 'Chcemy pomóc im przetrwać zimę w ciepłym domu, żeby Nadia mogła spokojnie chodzić do szkoły.'],
    budget: [['Czynsz na trzy miesiące', 4500], ['Ogrzewanie i prąd', 1500], ['Ubrania i wyprawka szkolna', 1500], ['Żywność', 1000]] },
  jan: { title: 'Pan Jan – samotność', cat: 'Senior', lead: 'Nie zostawiajmy go samego...', angel: 'Tomek', goal: 3000, raised: 1200, donors: 19, btn: 'Pomóż panu Janowi',
    text: ['Pan Jan od wielu lat mieszka sam. Zimą rzadko wychodzi z domu, bo schody są dla niego coraz trudniejsze.', 'Najbardziej brakuje mu rozmowy. Potrzebuje też pomocy w zakupach i drobnych naprawach w mieszkaniu.'],
    budget: [['Zakupy na trzy miesiące', 1500], ['Ciepła odzież i koc', 700], ['Drobne naprawy', 800]] },
  rodzina: { title: 'Nowy start dla rodziny', cat: 'Rodzina', lead: 'Rodzina zasługuje na lepsze jutro...', angel: 'Magda', goal: 6000, raised: 1500, donors: 12, btn: 'Pomóż tej rodzinie',
    text: ['Ta rodzina po trudnym roku przeprowadza się do nowego mieszkania. Na początek nie mają prawie nic.', 'Rodzice pracują, ale pierwsze koszty są dla nich za duże. Pomoc na starcie pozwoli im stanąć na nogi.'],
    budget: [['Kaucja za mieszkanie', 3000], ['Łóżka i podstawowe meble', 2000], ['Potrzeby szkolne dzieci', 1000]] }
};
const zl = n => n.toLocaleString('pl-PL') + ' zł';
let key, amount = 50;
function preview() {
  const d = data[key];
  $('#pay span').textContent = amount > 0 ? `${d.btn}: ${zl(amount)}` : d.btn;
  $('#result').textContent = '';
}
function pick(a) {
  amount = a;
  $$('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === a));
  preview();
}
function show() {
  const h = location.hash.slice(1);
  if (h === 'zbiorka' && key) return;
  key = data[h] ? h : 'nadia';
  const d = data[key], pct = Math.round(d.raised / d.goal * 100);
  document.title = d.title + ' – Street Angel';
  $('#cover').src = `images/story-${key}.webp`;
  $('#title').textContent = d.title; $('#cat').textContent = d.cat; $('#lead').textContent = d.lead; $$('.angel-name').forEach(n => n.textContent = d.angel);
  $('#text').replaceChildren(...d.text.map(t => Object.assign(document.createElement('p'), { textContent: t })));
  $('#budget').innerHTML = d.budget.map(([n, v]) => `<li><span>${n}</span><b>${zl(v)}</b></li>`).join('');
  $('#raised').textContent = zl(d.raised); $('#goal').textContent = zl(d.goal);
  $('#fill').style.width = pct + '%'; $('.bar').setAttribute('aria-valuenow', pct);
  $('#pct').textContent = pct + '% celu'; $('#donors').textContent = d.donors + ' wpłat (przykład)';
  $('#others').innerHTML = Object.entries(data).filter(([k]) => k !== key)
    .map(([k, v]) => `<a href="#${k}"><img src="images/story-${k}.webp" alt="">${v.title}</a>`).join('');
  $('#own').value = '';
  $('#be-angel').dataset.story = key;
  pick(50);
  scrollTo(0, 0);
}
$$('[data-a]').forEach(b => b.addEventListener('click', () => { $('#own').value = ''; pick(+b.dataset.a); }));
$('#own').addEventListener('input', e => pick(Math.min(100000, Math.floor(+e.target.value) || 0)));
$('#pay').addEventListener('click', () => {
  const d = data[key];
  $('#result').textContent = amount > 0
    ? `To tylko demo, nie pobraliśmy pieniędzy. Po wpłacie ${zl(amount)} zebrane byłoby ${zl(d.raised + amount)}.`
    : 'Wpisz kwotę większą od zera.';
});
$('#share').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); $('#result').textContent = 'Skopiowano adres. Inni otworzą go dopiero po publikacji strony.'; }
  catch { $('#result').textContent = 'Skopiuj adres z paska przeglądarki.'; }
});
$$('.jump').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $('#zbiorka').scrollIntoView(); }));
$$('.write').forEach(b => b.addEventListener('click', () => $('#info').showModal()));
$('#info-close').addEventListener('click', () => $('#info').close());
addEventListener('hashchange', show);
show();
