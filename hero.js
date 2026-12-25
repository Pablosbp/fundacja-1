/* tło strony głównej: do 3 zdjęć ustawianych przez administratora; bez nich zostaje zdjęcie domyślne */
(() => {
  const SB = 'https://xvbtglmwzsmlqgpmvacw.supabase.co', KEY = 'sb_publishable_0IcmisY-2NQp2FJobj1mJQ_xKuKep-J';
  const first = document.querySelector('.hero-img');
  if (!first) return;
  fetch(`${SB}/rest/v1/site_hero?select=slot,path,alt&order=slot`, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
    .then(r => r.ok ? r.json() : [])
    .then(rows => {
      const list = (rows || []).filter(r => /^hero-[1-3]-\d+\.webp$/.test(r.path));
      if (!list.length) return;
      const url = r => `${SB}/storage/v1/object/public/strona/${r.path}`;
      const wrap = first.parentNode, imgs = list.map((r, i) => {
        const img = first.cloneNode(false);
        img.src = url(r); img.alt = r.alt || ''; img.classList.add('hero-slide');
        if (i) img.loading = 'lazy';
        return img;
      });
      first.replaceWith(...imgs);
      if (imgs.length < 2) { imgs[0].classList.add('on'); return; }
      const dots = document.createElement('div');
      dots.className = 'hero-dots'; dots.setAttribute('role', 'group'); dots.setAttribute('aria-label', 'Zdjęcia na stronie głównej');
      let cur = 0, timer;
      const show = i => {
        cur = (i + imgs.length) % imgs.length;
        imgs.forEach((m, k) => { m.classList.toggle('on', k === cur); });
        [...dots.children].forEach((d, k) => d.setAttribute('aria-current', k === cur));
      };
      imgs.forEach((_, i) => {
        const d = document.createElement('button');
        d.type = 'button'; d.setAttribute('aria-label', 'Zdjęcie ' + (i + 1));
        d.addEventListener('click', () => { show(i); restart(); });
        dots.append(d);
      });
      const restart = () => { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => show(cur + 1), 6500); };
      wrap.append(dots); show(0); restart();
    }).catch(() => {});
})();
