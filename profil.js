/* profil Anioła: liczba historii, skrzydła, napisz, podaruj skrzydła */
const id = decodeURIComponent(location.hash.slice(1));
let angel = null;
async function loadProfile() {
  let rows = [];
  try { rows = await rpcPub('public_angels'); } catch {}
  angel = rows.find(a => a.id === id);
  document.getElementById('missing').hidden = !!angel;
  document.getElementById('card').hidden = !angel;
  if (!angel) return;
  document.title = angel.name + ' – Anioł – Street Angel';
  document.getElementById('name').textContent = angel.name;
  const st = document.getElementById('state'); st.className = 'state' + (angel.online ? ' on' : '');
  st.replaceChildren(...(angel.online ? [dotNode(true), ' Online'] : ['Offline']));
  const bio = document.getElementById('bio'); bio.textContent = angel.bio || ''; bio.hidden = !angel.bio;
  document.getElementById('n-stories').textContent = angel.stories;
  document.getElementById('n-wings').textContent = angel.wings;
  document.getElementById('p-write').href = 'wiadomosci.html#' + angel.id;
}
async function loadStories() {
  const box = document.getElementById('p-stories');
  let rows = [];
  try { rows = await rpcPub('public_angel_stories', { p_id: id }); } catch {}
  const label = { zweryfikowana: 'Zweryfikowana', oczekujaca: 'Oczekująca' };
  box.replaceChildren(...rows.map(s => {
    const a = node('a', null, 'a-story'); a.href = 'historia.html#' + encodeURIComponent(s.slug);
    if (s.image && /^images\/[\w-]+\.webp$/.test(s.image)) { const im = node('img'); im.src = s.image; im.alt = ''; a.append(im); }
    const t = node('div'); t.append(node('small', label[s.status] || s.status, 'chip ' + s.status), node('b', s.title), node('p', s.lead || ''));
    a.append(t); return a;
  }));
}
document.getElementById('p-wings').addEventListener('click', () => angel && openWings([{ id: angel.id, name: angel.name, online: angel.online }], null));
document.addEventListener('wings-sent', () => loadProfile());
addEventListener('hashchange', () => { location.reload(); });
loadProfile(); loadStories();
setInterval(() => { if (!document.hidden) loadProfile(); }, 30000);
