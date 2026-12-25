/* lista Aniołów; odświeżana co 30 s, żeby zielona kropka online była aktualna */
const listEl = document.getElementById('list'), emptyEl = document.getElementById('empty');
async function loadAngels() {
  let rows;
  try { rows = await rpcPub('public_angels'); } catch { listEl.replaceChildren(node('p', 'Nie udało się wczytać listy. Spróbuj odświeżyć stronę.', 'empty')); return; }
  emptyEl.hidden = rows.length > 0;
  listEl.replaceChildren(...rows.map(a => {
    const c = node('a', null, 'a-card'); c.href = 'profil-aniola.html#' + a.id;
    const av = node('span', null, 'a-avatar'); av.innerHTML = '<svg aria-hidden="true"><use href="#logo"/></svg>';
    const d = dotNode(a.online); if (d) av.append(d);
    const top = node('div', null, 'a-top'), nm = node('b', a.name, 'a-name');
    top.append(nm, node('small', a.online ? 'Online' : 'Offline', a.online ? 'on' : ''));
    const stats = node('p', null, 'a-stats');
    const s1 = node('span'), s2 = node('span');
    s1.append(node('b', a.stories), ' ', a.stories === 1 ? 'historia' : 'historii');
    s2.innerHTML = '<svg class="i" aria-hidden="true"><use href="#wings"/></svg>'; s2.append(node('b', a.wings), ' skrzydeł');
    stats.append(s1, s2);
    const body = node('div', null, 'a-body'); body.append(top, stats);
    if (a.bio) body.append(node('p', a.bio, 'a-bio'));
    c.append(av, body); return c;
  }));
}
loadAngels();
setInterval(() => { if (!document.hidden) loadAngels(); }, 30000);
