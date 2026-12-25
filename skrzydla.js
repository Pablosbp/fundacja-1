/* „Wesprzyj”: podaruj skrzydła Aniołowi (3 na dobę na osobę) */
function openWings(angels, story) {
  let d = document.getElementById('wings-box');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'wings-box'; d.setAttribute('aria-labelledby', 'wings-title');
    document.body.append(d);
  }
  const list = (angels || []).filter(a => a && a.id);
  const head = node('div', null, 'w-head');
  head.innerHTML = '<svg class="w-icon" aria-hidden="true"><use href="#wings"/></svg>';
  const title = node('h2', 'Podaruj skrzydła'); title.id = 'wings-title'; head.append(title);
  const intro = node('p', 'Skrzydła to nasz sposób na powiedzenie „dziękuję”. Każdy Anioł zbiera je na swoim profilu.');
  const left = node('p', '', 'w-left'), rows = node('div', null, 'w-rows'), msg = node('p', '', 'w-msg'); msg.setAttribute('role', 'status');
  const close = node('button', 'Zamknij', 'btn line'); close.addEventListener('click', () => d.close());
  d.replaceChildren(head, intro, left, rows, msg, close);
  if (!d.open) d.showModal();
  const setLeft = n => { left.textContent = n == null ? '' : `Dziś możesz podarować jeszcze: ${n} z 3`; };
  if (!list.length) { rows.append(node('p', 'Ten Anioł nie przyjmuje teraz skrzydeł.')); return; }
  currentUser().then(async user => {
    if (!user) {
      const a = node('a', 'Zaloguj się', 'btn solid'); a.href = 'konto.html#logowanie';
      rows.append(node('p', 'Zaloguj się, aby podarować skrzydła.'), a); return;
    }
    const { data } = await sb.rpc('wings_left'); setLeft(typeof data === 'number' ? data : null);
    list.forEach(a => {
      const row = node('div', null, 'w-row'), nm = node('b', a.name); const dt = dotNode(a.online); if (dt) nm.append(dt);
      const go = node('button', 'Podaruj skrzydła', 'btn solid small');
      go.insertAdjacentHTML('afterbegin', '<svg class="i" aria-hidden="true"><use href="#wings"/></svg>');
      go.addEventListener('click', async () => {
        go.disabled = true; msg.textContent = '';
        const { data: rest, error } = await sb.rpc('gift_wings', { p_to: a.id, p_story: story || null });
        if (error) { msg.textContent = errMsg(error); go.disabled = false; return; }
        setLeft(rest); msg.textContent = `Skrzydła poleciały do: ${a.name}. Dziękujemy!`;
        head.classList.remove('fly'); void head.offsetWidth; head.classList.add('fly');
        go.disabled = rest <= 0 ? true : false;
        document.dispatchEvent(new CustomEvent('wings-sent', { detail: a.id }));
      });
      row.append(nm, go); rows.append(row);
    });
  });
}
