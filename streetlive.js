/* intro „Jak działa STREET LIVE”: animowana grafika + 4 kroki; wstawiana w każde miejsce z atrybutem data-streetlive */
(() => {
  const steps = [
    ['Zgoda', 'Anioł pyta osobę potrzebującą o zgodę na publiczną transmisję. Bez zgody nie ma LIVE.',
      '<path d="M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>'],
    ['Prośba', 'W panelu wybierasz, jak chcesz pomóc, zaznaczasz zgodę i wysyłasz prośbę o STREET LIVE.',
      '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.500l5-3v9l-5-3z"/>'],
    ['Na żywo', 'Po akceptacji dostajesz link do TikTok LIVE administracji. Łączycie się i razem dostarczacie pomoc.',
      '<circle cx="12" cy="12" r="2.500"/><path d="M7.500 7.500a6.400 6.400 0 000 9M16.500 7.500a6.400 6.400 0 010 9M4.500 4.500a10.600 10.600 0 000 15M19.500 4.500a10.600 10.600 0 010 15"/>'],
    ['Efekt', 'Pierwszy Anioł weryfikuje w ten sposób historię oczekującą. Kolejni pokazują swoją pomoc.',
      '<path d="M12 21s-7-4.400-7-10a4 4 0 017-2.500A4 4 0 0119 11c0 5.600-7 10-7 10z"/>']
  ];
  const phone = `<svg class="sl-phone" viewBox="0 0 140 220" aria-hidden="true" focusable="false">
    <defs><linearGradient id="slg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a05"/><stop offset="1" stop-color="#0b1320"/></linearGradient></defs>
    <rect class="sl-ring" x="22" y="12" width="96" height="196" rx="18" fill="none" stroke="#ff9d0a" stroke-width="2"/>
    <rect x="22" y="12" width="96" height="196" rx="18" fill="#060b14" stroke="#ff9d0a" stroke-width="3"/>
    <rect x="29" y="22" width="82" height="176" rx="12" fill="url(#slg)"/>
    <g class="sl-badge"><rect x="36" y="30" width="38" height="16" rx="8" fill="#e5322d"/><circle class="sl-dot" cx="46" cy="38" r="3.200" fill="#fff"/><text x="52" y="42" font-size="9" font-weight="800" fill="#fff" font-family="sans-serif">LIVE</text></g>
    <g fill="#ff9d0a"><circle cx="56" cy="104" r="11"/><path d="M38 150c0-14 8-24 18-24s18 10 18 24z"/><circle cx="88" cy="112" r="9" opacity=".8"/><path d="M73 152c0-12 7-20 15-20s15 8 15 20z" opacity=".8"/></g>
    <path class="sl-halo" d="M46 86a10 4 0 0120 0" fill="none" stroke="#ffd08a" stroke-width="2.500"/>
    <g class="sl-hearts" fill="#ff5a6e"><path class="h1" d="M96 170c-3-2-5-4-5-6a3 3 0 015-2 3 3 0 015 2c0 2-2 4-5 6z"/><path class="h2" d="M84 176c-3-2-5-4-5-6a3 3 0 015-2 3 3 0 015 2c0 2-2 4-5 6z"/><path class="h3" d="M102 178c-3-2-5-4-5-6a3 3 0 015-2 3 3 0 015 2c0 2-2 4-5 6z"/></g>
  </svg>`;
  const html = `<div class="sl">
    <div class="sl-stage">${phone}</div>
    <div class="sl-body">
      <p class="sl-head"><b>STREET LIVE</b><span class="sl-live"><i></i>LIVE</span></p>
      <p class="sl-tag">Pomagasz na żywo, razem z nami.</p>
      <div class="sl-modes"><p><b>Historia oczekująca</b>STREET LIVE pomaga ją zweryfikować. Prowadzi go pierwszy Anioł.</p><p><b>Historia zweryfikowana</b>Nie wymaga kolejnej weryfikacji. Kolejny Anioł, po zgodzie administratora, może poprosić o STREET LIVE i pokazać, jak pomaga od siebie: żywność, odzież, zabawki.</p></div>
      <ol class="sl-steps">${steps.map(([t, d, ic], i) => `<li style="--i:${i}"><span class="sl-orb"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ic}</svg></span><span class="sl-txt"><b>${i + 1}. ${t}</b>${d}</span></li>`).join('')}</ol>
      <p class="sl-note">Transmisja zawsze za zgodą osoby potrzebującej. TikTok LIVE jest publiczny, więc nie pokazujemy twarzy dzieci ani adresów bez wyraźnej zgody.</p>
    </div></div>`;
  document.querySelectorAll('[data-streetlive]').forEach(n => { n.innerHTML = html; n.classList.add('sl-wrap'); });
})();
