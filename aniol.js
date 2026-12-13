/* wspólne dla wszystkich stron: stan logowania i okienko „Zostań Aniołem” */
(() => {
  const logged = () => { try { return !!localStorage.getItem('sb-xvbtglmwzsmlqgpmvacw-auth-token'); } catch { return false; } };
  const account = document.querySelector('[data-account]');
  if (account && logged()) { account.textContent = 'Moje konto'; account.href = 'konto.html#konto'; }

  const box = document.createElement('dialog');
  box.id = 'angel-box';
  box.setAttribute('aria-labelledby', 'angel-title');
  box.innerHTML = `<h2 id="angel-title">Zostań <em>Aniołem</em></h2>
    <ol><li><b>Krok 1</b>Załóż konto na naszej stronie.</li><li><b>Krok 2</b>Po założeniu konta wybierz historię, w której chcesz zostać Aniołem. Administrator zatwierdzi Twoje zgłoszenie.</li></ol>
    <a class="btn solid" id="angel-go">Załóż konto</a><button class="btn line" id="angel-close">Zamknij</button>`;
  document.body.append(box);
  const go = box.querySelector('#angel-go');
  box.querySelector('#angel-close').addEventListener('click', () => box.close());
  go.addEventListener('click', () => box.close());

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-aniol]');
    if (!t) return;
    e.preventDefault();
    try { if (t.dataset.story) sessionStorage.setItem('story', t.dataset.story); } catch {}
    if (logged()) { location.href = 'konto.html#aniol'; return; }
    go.href = 'konto.html#rejestracja';
    box.showModal();
  });
})();
