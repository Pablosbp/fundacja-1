/* wspólne dla wszystkich stron: stan logowania i okienko „Zostań Aniołem” */
(() => {
  const logged = () => { try { return !!localStorage.getItem('sb-xvbtglmwzsmlqgpmvacw-auth-token'); } catch { return false; } };
  const account = document.querySelector('[data-account]');
  if (account && logged()) { account.textContent = 'Moje konto'; account.href = 'konto.html#konto'; }

  /* zalogowany użytkownik zapisuje, że jest aktywny; stąd zielona kropka „online” przy Aniołach */
  const token = () => { try { const t = JSON.parse(localStorage.getItem('sb-xvbtglmwzsmlqgpmvacw-auth-token') || 'null'); return t && t.expires_at * 1000 > Date.now() + 5000 ? t.access_token : null; } catch { return null; } };
  const beat = () => {
    const t = token(); if (!t || document.hidden) return;
    fetch('https://xvbtglmwzsmlqgpmvacw.supabase.co/rest/v1/rpc/touch_seen', { method: 'POST', keepalive: true,
      headers: { apikey: 'sb_publishable_0IcmisY-2NQp2FJobj1mJQ_xKuKep-J', Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {});
  };
  beat(); setInterval(beat, 60000); document.addEventListener('visibilitychange', beat);

  const box = document.createElement('dialog');
  box.id = 'angel-box';
  box.setAttribute('aria-labelledby', 'angel-title');
  box.innerHTML = `<h2 id="angel-title">Zostań <em>Aniołem</em></h2>
    <ol><li><b>Krok 1</b>Załóż konto na naszej stronie.</li><li><b>Krok 2</b>Po założeniu konta wybierz historię, w której chcesz zostać Aniołem. Administrator zatwierdzi Twoje zgłoszenie.</li></ol>
    <p class="sl-note-box"><b><i class="live-pill">LIVE</i> STREET LIVE</b>Za zgodą osoby potrzebującej możesz połączyć się na żywo na TikToku z administracją Street Angel. Pierwszy Anioł w ten sposób pomaga zweryfikować historię, a kolejni Aniołowie pokazują, jak pomagają od siebie: żywnością, odzieżą lub zabawkami.</p>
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
