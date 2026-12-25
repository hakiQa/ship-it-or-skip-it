// Counts visits without cookies, so I can see how far people get: https://www.goatcounter.com
// Only on the public address. A copy anywhere else loads nothing and counts nothing.

if (location.hostname === 'hakiqa.github.io' && window === window.top) {
  // I open the page once with ?me on each of my devices, and the counter leaves them out from then on.
  try {
    if (new URLSearchParams(location.search).has('me')) localStorage.setItem('skipgc', 't');
  } catch { /* Storage is blocked, then my own visit counts too. */ }
  const script = document.createElement('script');
  script.dataset.goatcounter = 'https://ship-it-or-skip-it.goatcounter.com/count';
  script.src = 'https://gc.zgo.at/count.v5.js';
  script.crossOrigin = 'anonymous';
  script.integrity = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ'; // Exactly this version, or the browser does not run it.
  document.head.append(script);
}

// Counting must never stop the game: the script can be blocked, and it fails where the browser blocks storage.
function countEvent(name) {
  try {
    const page = window.frameElement ? window.parent : window; // The Mobile view uses the counter of the page around it.
    page.goatcounter?.count?.({ path: name, title: name, event: true });
  } catch { /* Not counted. */ }
}

document.addEventListener('click', (event) => {
  const name = event.target.closest('[data-count]')?.dataset.count;
  if (name) countEvent(`Button: ${name}`);
});
