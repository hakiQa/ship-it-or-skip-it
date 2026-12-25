// What the AI hands me after a test: the page with every bug marked, the list, and two switches, Fix and Marks.
// It is the game version of the panel I use on real sites, with the same keys (F and M).

const SHOTS = 'ai-run/screenshots/';
const MY_TOOL = '<b>I taught my AI a skill:</b> mark every bug and preview the fix, so I can check its work.<span class="more"> Flip Fix and see for yourself.</span>';
const narrow = matchMedia('(max-width: 999px)');

// Green tags are the bugs the visitor found.
function createReport(root, browser) {
  const items = [...BUGS].sort((a, b) => a.report.n - b.report.n);
  const label = (bug) => String(bug.report.n);
  const place = (bug) => bug.focus || bug.mark;
  const own = ownFinds();
  const yours = (bug) => own.includes(bug.id);
  const byAi = game.hunter === 'ai'; // Then nothing is called missed by you.
  // Nothing selected means all bugs at once. One selected bug has the page for itself.
  let selected = items.find((bug) => bug.id === game.tool?.id) || null;
  let fix = game.tool?.fix ?? false;
  let marks = game.tool?.marks ?? true;

  root.innerHTML = `
    <div class="tool all-bugs">
      <div class="tool-switches">
        <button type="button" role="switch" data-switch="fix"><i></i>Fix<kbd class="keys">F</kbd></button>
        <button type="button" role="switch" data-switch="marks"><i></i>Marks<kbd class="keys">M</kbd></button>
      </div>
      <p class="hint"><span class="more">My AI missed number ${BUG_COUNT}. "Order another duck" was a false alarm.</span><span class="less">${own.length ? `Green ones are yours. My AI missed number ${BUG_COUNT}.` : `My AI missed number ${BUG_COUNT} and had one false alarm.`}</span></p>
      <ol>
        <li><button type="button" class="every" data-id="all"><b>0</b><span>All<span class="more"> bugs</span></span></button></li>
        ${items.map((bug) => {
          const unseen = bug.ai === 'missed';
          const you = yours(bug) ? 'found' : byAi ? '' : game.found.includes(bug.id) ? 'peeked' : 'missed';
          const note = !byAi ? you : you ? (unseen ? 'only you' : 'you too') : unseen ? 'missed' : '';
          return `<li hidden><button type="button" class="${you} ${unseen ? 'unseen' : ''}" data-id="${bug.id}" aria-label="${bug.report.title}${note && `, ${note}`}"><b>${label(bug)}</b><span>${bug.report.title}</span>${note && `<em>${note}</em>`}</button></li>`;
        }).join('')}
      </ol>
    </div>`;
  const tool = root.firstElementChild;
  tool.inert = true; // While the AI is still marking, the list waits.
  const switches = tool.querySelector('.tool-switches');

  // The real marked screenshots from the run. They land on a pile while the AI marks the page.
  const pile = document.createElement('div');
  pile.className = 'pile';
  pile.innerHTML = items.map((bug, index) => `<img src="${SHOTS}${bug.report.file}" alt="" style="--turn:${((index * 7) % 13) - 6}deg" hidden>`).join('');
  browser.element.append(pile);

  const card = document.createElement('div');
  card.className = 'label-card';
  card.hidden = true;
  const bar = document.createElement('div');
  bar.className = 'state-bar';
  bar.innerHTML = '<p></p>';
  browser.view.before(bar);
  browser.element.classList.add('in-report');

  const press = (selector) => browser.element.querySelector(selector).click();
  const step = (name) => {
    if (name !== 'order') return press(name);
    press('.shop-pay');
    if (fix) press('.shop-confirm');
  };
  const target = () => selected && [...browser.element.querySelectorAll(place(selected))].find((element) => element.offsetWidth);

  // On a desktop the text sits next to the marked element, never on top of it. A phone has no room for that,
  // so there it goes between the page and the numbers, and the switches go right above the page they change.
  function arrange() {
    const phone = narrow.matches;
    if (switches.parentNode !== (phone ? bar : tool)) (phone ? bar.append(switches) : tool.prepend(switches));
    if (card.parentNode !== (phone ? tool : browser.element)) (phone ? tool.prepend(card) : browser.element.append(card));
    const element = target();
    card.hidden = !marks || !element;
    card.removeAttribute('style');
    if (card.hidden || phone) return;
    const frame = browser.element.getBoundingClientRect();
    const view = browser.view.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = card;
    const left = box.left - frame.left - width - 22;
    const right = box.right - frame.left + 22;
    // Next to the big photo it stands at the bottom, so the chosen color stays readable.
    const top = box.height > 2 * height ? box.bottom - height : box.top + (box.height - height) / 2;
    card.style.left = `${left < 8 && right + width <= frame.width ? right : Math.max(8, left)}px`;
    card.style.top = `${Math.max(view.top + 8, Math.min(top, view.bottom - height - 8)) - frame.top}px`;
  }

  function describe() {
    const { title, actual, expected, fix: proposal, check, file, zoom, small = zoom[1] } = selected.report;
    const unseen = selected.ai === 'missed';
    card.classList.toggle('unseen', unseen);
    card.innerHTML = `<p><b>${label(selected)}</b>${title}</p>${unseen ? `<p>My AI missed this one.${yours(selected) ? ' You found it.' : ''}</p>` : ''}<p class="actual">Actual: ${actual}</p><p class="expected">Expected: ${expected}</p>
      <p>${fix ? `<b class="expected">✓</b> ${check[0]}: ${check[1]} → ${check[2]}` : `Fix: ${proposal}`}</p>
      <button type="button" class="shot-thumb" aria-label="Open the marked screenshot"><img src="${SHOTS}${file}" alt="" style="object-position: 50% ${Math.round(((small - 0.17) / 0.66) * 100)}%"><span>Open screenshot</span></button>`;
    card.querySelector('.shot-thumb').onclick = () => openShot(items, items.indexOf(selected));
  }

  // Loads the page again and repeats the steps that show the selected bug, with the fix off or on.
  function show() {
    game.tool = { id: selected?.id, fix, marks };
    save();
    browser.reload();
    browser.shop.setFixed(fix);
    browser.openTools(selected?.tools || null);
    (selected?.steps || []).forEach(step);
    // Bugs 1 and 2 both start with the same button, so with all bugs on the page they share a mark.
    browser.setMarks(selected ? [[place(selected), label(selected)]] : items.map((bug) => [bug.mark, bug.id === 'pay' ? '1, 2' : label(bug)]));
    Object.entries({ 'fix-on': fix, 'marks-off': !marks, 'one-bug': selected }).forEach(([name, on]) => browser.element.classList.toggle(name, Boolean(on)));
    tool.classList.toggle('all-bugs', !selected);
    bar.firstChild.innerHTML = `<span class="on-desktop">DEV <b>|</b> /quackmaster-3000 <b>|</b> ${selected ? `${label(selected)} ${selected.report.title}` : `All ${items.length} marks`} <b>|</b> </span>${fix ? 'PROPOSED FIX' : 'CURRENT PAGE'}`;
    if (selected) describe();
    switches.querySelector('[data-switch="fix"]').setAttribute('aria-checked', fix);
    switches.querySelector('[data-switch="marks"]').setAttribute('aria-checked', marks);
    tool.querySelectorAll('[data-id]').forEach((button) => button.setAttribute('aria-pressed', button.dataset.id === (selected?.id || 'all')));
    arrange(); // On a phone the text takes height from the shop, so it has to be there before the scroll.
    if (target()) browser.reveal(target(), calm.matches ? 'instant' : 'smooth');
    arrange();
    browser.answered().then(arrange); // The answer to an order can change the height of the page.
  }

  // The number of the open bug brings all of them back.
  function pick(bug = null) {
    selected = bug === selected ? null : bug;
    marks = true;
    show();
  }

  const flip = {
    fix: () => { fix = !fix; show(); },
    marks: () => { marks = !marks; show(); },
  };

  switches.onclick = (event) => flip[event.target.closest('button')?.dataset.switch]?.();
  tool.querySelector('ol').onclick = (event) => {
    const id = event.target.closest('[data-id]')?.dataset.id;
    if (id) pick(items.find((bug) => bug.id === id));
  };
  // With all bugs on the page, a mark works like its number in the list.
  browser.view.addEventListener('click', (event) => {
    const mark = !selected && marks && event.target.closest('.flagged')?.dataset.mark;
    if (!mark) return;
    event.stopPropagation();
    pick(items.find((bug) => label(bug) === mark.split(',')[0]));
  }, true);
  const keys = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key.toLowerCase() === 'f') flip.fix();
    if (event.key.toLowerCase() === 'm') flip.marks();
  };
  browser.view.onscroll = arrange;
  // The shop changes its size after a refresh or when the window changes, and the open bug has to stay in sight.
  new ResizeObserver(() => {
    arrange();
    if (target()) browser.reveal(target(), calm.matches ? 'instant' : 'smooth');
  }).observe(browser.element);

  return {
    // Marks the bugs one by one, each with its screenshot, and then shows all of them.
    async open(wait = () => {}) {
      for (const [index, bug] of items.entries()) {
        browser.openTools(bug.tools || null);
        browser.mark(bug.mark, label(bug));
        const element = browser.element.querySelector(bug.mark);
        if (element) browser.reveal(element);
        bar.firstChild.innerHTML = `<span class="on-desktop">Screenshot saved: ${bug.report.file.replace('.png', '')}</span><span class="on-phone">Marking ${index + 1} of ${items.length}</span>`;
        tool.querySelector(`[data-id="${bug.id}"]`).parentNode.hidden = false;
        tool.querySelector('.every b').textContent = index + 1;
        browser.element.classList.remove('flash');
        void browser.element.offsetWidth;
        browser.element.classList.add('flash');
        pile.children[index].hidden = false;
        await wait(330);
      }
      await wait(500);
      browser.element.classList.remove('flash');
      pile.remove();
      browser.view.scrollTop = 0;
      tool.inert = false;
      document.onkeydown = keys;
      show();
    },
  };
}
