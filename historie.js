/* wspólne dla strony głównej, historii i konta */
const STORY_STATUS = {
  niezweryfikowana: { label: 'Niezweryfikowana', note: 'Ta historia czeka na opiekuna.' },
  oczekujaca: { label: 'Oczekująca', note: 'Opiekun weryfikuje tę historię.' },
  zweryfikowana: { label: 'Zweryfikowana', note: 'Opiekun zweryfikował historię.' }
};
function statusBar(status) {
  const n = document.createElement('p');
  n.className = 'state-bar ' + status;
  n.textContent = STORY_STATUS[status].label;
  return n;
}
const safeImage = src => /^images\/[\w-]+\.webp$/.test(src || '') ? src : null;

/* przykład pokazywany, gdy baza jest niedostępna */
const DEMO_STORIES = [
  { slug: 'nadia', status: 'zweryfikowana', title: 'Mała Nadia i jej mama', category: 'Rodzina', lead: 'Razem możemy więcej...', description: 'Nadia ma 6 lat i nie rozstaje się ze swoim misiem. Mieszka z mamą w wynajętym pokoju.\nMama Nadii straciła pracę i trudno jej opłacić czynsz i rachunki.\nChcemy pomóc im przetrwać zimę w ciepłym domu.', image: 'images/story-nadia.webp', goal: 8500, raised: 5525, ends_on: null, guardian: null, has_guardian: false, demo: true },
  { slug: 'jan', status: 'niezweryfikowana', title: 'Samotny senior', category: 'Senior', lead: 'Zgłoszenie dotyczące starszej osoby. Czeka na weryfikację.', demo: true },
  { slug: 'rodzina', status: 'niezweryfikowana', title: 'Nowy start dla rodziny', category: 'Rodzina', lead: 'Zgłoszenie dotyczące rodziny. Czeka na weryfikację.', demo: true }
];
async function loadStories() {
  try {
    const key = 'sb_publishable_0IcmisY-2NQp2FJobj1mJQ_xKuKep-J';
    const res = await fetch('https://xvbtglmwzsmlqgpmvacw.supabase.co/rest/v1/rpc/public_stories', {
      method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) throw new Error(res.status);
    return { stories: await res.json(), live: true };
  } catch { return { stories: DEMO_STORIES, live: false }; }
}
