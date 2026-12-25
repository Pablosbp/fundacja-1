/* wspólne dla nowych stron: klient bazy, zapytania publiczne, zalogowany użytkownik */
const SB_URL = 'https://xvbtglmwzsmlqgpmvacw.supabase.co', SB_KEY = 'sb_publishable_0IcmisY-2NQp2FJobj1mJQ_xKuKep-J';
const sb = window.supabase?.createClient(SB_URL, SB_KEY);
async function rpcPub(fn, args = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error('Nie udało się pobrać danych.');
  return r.json();
}
async function currentUser() { try { return (await sb.auth.getSession()).data.session?.user || null; } catch { return null; } }
const errMsg = e => (e && e.message && !/fetch|network|JWT|schema/i.test(e.message)) ? e.message : 'Coś poszło nie tak. Spróbuj ponownie za chwilę.';
function node(tag, text, cls) { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
function dotNode(on) { if (!on) return null; const i = node('i', null, 'dot on'); i.title = 'Online'; i.setAttribute('aria-label', 'online'); return i; }
