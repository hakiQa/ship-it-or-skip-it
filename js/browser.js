// The browser window around the shop, with a small DevTools panel.
// Nothing in the panel is made up: the same error and requests are in the real DevTools too.

const TOOLS = {
  console: { hint: 'Errors the page ran into.', empty: 'No errors so far.' },
  network: { hint: 'What the page sent to the server.', empty: 'Nothing sent so far.' },
};

function toolRow({ text, amount = '', note, count = 1 }) {
  return `<b>${text}</b>${count > 1 ? `<i>x${count}</i>` : ''}<span>${amount}</span><span>${note}</span>`;
}

function createBrowser(root, options = {}) {
  const entries = { console: [], network: [] };
  const marks = {};
  let replies = []; // One per order, done when the server has answered.
  let tab = null;

  root.innerHTML = `
  <div class="browser">
    <div class="browser-bar">
      <span class="dots" aria-hidden="true"></span>
      <span class="address">duckduckship.it</span>
      <button type="button" class="tools-button">DevTools<b hidden></b></button>
    </div>
    <div class="view"></div>
    <div class="tools" hidden>
      <div class="tabs" role="group" aria-label="DevTools">
        <button type="button" data-tab="console">Console</button>
        <button type="button" data-tab="network">Network</button>
        <p></p>
      </div>
      <ul></ul>
    </div>
  </div>`;

  const $ = (selector) => root.querySelector(selector);

  function draw() {
    const errors = entries.console.length;
    $('.tools-button').setAttribute('aria-expanded', Boolean(tab));
    $('.tools-button b').hidden = !errors;
    $('.tools-button b').textContent = errors;
    $('.tools').hidden = !tab;
    if (!tab) return;
    root.querySelectorAll('[data-tab]').forEach((button) => button.setAttribute('aria-pressed', button.dataset.tab === tab));
    $('.tabs p').textContent = entries[tab].length ? TOOLS[tab].hint : TOOLS[tab].empty;
    $('.tabs p').className = entries[tab].length ? '' : 'empty';
    $('.tools ul').innerHTML = entries[tab].map((entry) => `<li class="${tab}-row" data-spot="${entry.spot}">${toolRow(entry)}</li>`).join('');
    drawMarks();
  }

  function drawMarks() {
    Object.entries(marks).forEach(([selector, number]) => {
      root.querySelectorAll(selector).forEach((element) => {
        element.classList.add('flagged');
        if (number) element.dataset.mark = number;
      });
    });
  }

  function openTools(name) {
    tab = name;
    draw();
  }

  function openByHand(name) {
    openTools(name);
    if (name) $('.tools').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  window.onerror = (message, file, line) => {
    if (!file?.endsWith('shop.js')) return;
    const last = entries.console.at(-1);
    if (last?.text === message) last.count += 1;
    else entries.console.push({ spot: 'quack', text: message, note: `${file.split('/').pop()}:${line}`, count: 1 });
    draw();
  };

  const shop = createShop($('.view'), {
    ...options,
    onRequest(order, response) {
      const entry = { spot: 'double', text: `Order ${order.id}`, amount: euro(order.total), note: 'sending' };
      entries.network.push(entry);
      draw();
      replies.push(response
        .then((reply) => { entry.note = reply.ok ? `${reply.status} OK` : reply.status; }, () => { entry.note = 'failed'; })
        .then(draw));
    },
  });

  $('.tools-button').onclick = () => openByHand(tab ? null : 'console');
  $('.tabs').onclick = (event) => {
    const name = event.target.closest('[data-tab]')?.dataset.tab;
    if (name) openByHand(name);
  };
  draw();

  return {
    shop,
    entries,
    openTools,
    answered: () => Promise.all(replies),
    reload() {
      entries.console = [];
      entries.network = [];
      replies = [];
      shop.reload();
      draw();
    },
    element: $('.browser'),
    view: $('.view'),
    // On a phone the shop is taller than its window, so scroll the element to the middle of it.
    reveal(element, behavior = 'instant') {
      const view = $('.view');
      if (!view.contains(element)) return;
      const frame = view.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      const inSight = box.top >= frame.top + 16 && box.bottom <= frame.bottom - 16;
      if (!inSight) view.scrollBy({ top: box.top + box.height / 2 - frame.top - frame.height / 2, behavior });
    },
    // Red outline on the page, with the report number when there is one.
    mark(selector, number) {
      marks[selector] = number;
      drawMarks();
    },
    // The same for a whole list of [selector, number], instead of the marks that are there now.
    setMarks(list) {
      root.querySelectorAll('.flagged').forEach((element) => {
        element.classList.remove('flagged');
        delete element.dataset.mark;
      });
      Object.keys(marks).forEach((selector) => { delete marks[selector]; });
      list.forEach(([selector, number]) => { marks[selector] = number; });
      drawMarks();
    },
  };
}
