/* prosty komunikator 1 na 1 */
const $ = s => document.querySelector(s);
let me = null, peer = null, peerInfo = null, convs = [], lastSig = '';
const fmt = t => new Date(t).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadList() {
  const { data, error } = await sb.rpc('my_conversations');
  if (error) { $('#c-empty').hidden = false; $('#c-empty').textContent = errMsg(error); return; }
  convs = data || [];
  $('#c-empty').hidden = convs.length > 0;
  $('#c-items').replaceChildren(...convs.map(c => {
    const b = node('button', null, 'c-item' + (c.other_id === peer ? ' on' : ''));
    const n = node('b', c.other_name); const d = dotNode(c.online); if (d) n.append(d);
    if (c.unread) n.append(node('span', c.unread, 'badge'));
    b.append(n, node('small', c.last_body), node('time', fmt(c.last_at)));
    b.addEventListener('click', () => openRoom(c.other_id));
    return b;
  }));
}
async function openRoom(id) {
  peer = id; history.replaceState(null, '', '#' + id);
  document.body.classList.add('in-room');
  $('#c-room').hidden = false; $('#c-pick').hidden = true; $('#c-err').textContent = '';
  const { data } = await sb.rpc('peer_info', { p_id: id });
  peerInfo = data && data[0];
  if (!peerInfo) { $('#c-name').textContent = 'Nie znaleziono'; $('#c-msgs').replaceChildren(); return; }
  $('#c-name').textContent = peerInfo.name;
  $('#c-state').replaceChildren(...(peerInfo.online ? [dotNode(true), ' Online'] : []));
  $('#c-block').textContent = peerInfo.blocked ? 'Odblokuj' : 'Zablokuj';
  lastSig = ''; await loadMsgs(true); loadList();
}
async function loadMsgs(scroll) {
  if (!peer) return;
  const { data, error } = await sb.rpc('conversation', { p_other: peer });
  if (error) return;
  const rows = data || [], sig = rows.length + ':' + (rows.at(-1)?.id || 0);
  const info = $('#c-info'), form = $('#c-form');
  const can = peerInfo && peerInfo.can_write && !peerInfo.blocked;
  form.hidden = !can; info.hidden = can;
  info.textContent = peerInfo?.blocked ? 'Zablokowałeś tę osobę. Odblokuj ją, aby pisać.' : 'Ta osoba nie przyjmuje teraz wiadomości.';
  if (sig === lastSig) return;
  lastSig = sig;
  const box = $('#c-msgs'), atEnd = scroll || box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  box.replaceChildren(...(rows.length ? rows.map(m => { const p = node('p', null, 'msg ' + (m.mine ? 'mine' : 'their')); p.append(node('span', m.body), node('time', fmt(m.created_at))); return p; })
    : [node('p', 'Napisz pierwszą wiadomość.', 'c-empty')]));
  if (atEnd) box.scrollTop = box.scrollHeight;
}
$('#c-form').addEventListener('submit', async e => {
  e.preventDefault();
  const ta = e.target.body, btn = e.target.querySelector('button'), body = ta.value.trim();
  if (!body || !peer) return;
  btn.disabled = true; $('#c-err').textContent = '';
  const { error } = await sb.rpc('send_message', { p_to: peer, p_body: body });
  btn.disabled = false;
  if (error) { $('#c-err').textContent = errMsg(error); return; }
  ta.value = ''; peerInfo = (await sb.rpc('peer_info', { p_id: peer })).data?.[0] || peerInfo;
  lastSig = ''; await loadMsgs(true); loadList();
});
$('#c-form textarea').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#c-form').requestSubmit(); } });
$('#c-back').addEventListener('click', () => { document.body.classList.remove('in-room'); peer = null; history.replaceState(null, '', location.pathname); $('#c-room').hidden = true; $('#c-pick').hidden = false; loadList(); });
$('#c-block').addEventListener('click', async () => {
  if (!peer) return;
  const fn = peerInfo?.blocked ? 'unblock_user' : 'block_user';
  const { error } = await sb.rpc(fn, { p_id: peer });
  if (error) { $('#c-err').textContent = errMsg(error); return; }
  await openRoom(peer);
});
$('#c-report').addEventListener('click', async () => {
  if (!peer) return;
  const note = prompt('Co jest nie tak z tą rozmową? (krótko, nieobowiązkowo)');
  if (note === null) return;
  const { error } = await sb.rpc('report_conversation', { p_other: peer, p_note: note });
  $('#c-err').textContent = error ? errMsg(error) : 'Dziękujemy. Zgłoszenie trafiło do administracji.';
});
(async () => {
  me = sb ? await currentUser() : null;
  if (!me) { $('#gate').hidden = false; return; }
  $('#chat').hidden = false;
  await loadList();
  const h = decodeURIComponent(location.hash.slice(1));
  if (UUID.test(h)) await openRoom(h);
  setInterval(() => { if (!document.hidden) { loadMsgs(false); } }, 5000);
  setInterval(() => { if (!document.hidden) loadList(); }, 15000);
})();
