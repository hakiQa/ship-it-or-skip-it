// "My AI at work": replays the real run from ai-run/README.md on the visitor's own copy of the shop.
// The steps and the times come from that run. The clicks and the values are live:
// every note is built from what the page shows at that moment.
// The rules are mine. They are part of the instructions the AI works with.

const PACE = 0.61; // How long the pauses are. Lower is faster.
const PILE_PACE = 0.87; // The screenshots that land at the end keep their own rhythm.
const LENGTH = 26890 * PACE + 3800 * PILE_PACE; // All pauses of the steps and of the screenshots, in milliseconds. A new pause belongs in here too, or the line in Skip ends too early.
const FORWARD = '<svg class="forward" viewBox="0 0 22 16" aria-hidden="true"><path d="M1 1l9 7-9 7zM12 1l9 7-9 7z"/></svg>';
const plus = '[data-step="1"]';
const minus = '[data-step="-1"]';

const AI_STEPS = [
  {
    at: '0:10', text: 'Loads my checklist and opens the shop on a desktop and a phone screen.',
    rule: 'Always check the console and the network.',
    run: (ai) => ai.wait(900),
  },
  { at: '0:13', text: 'Looks at both screenshots.', run: (ai) => ai.scan() },
  {
    at: '0:20', text: 'First test: the quack button and the colors.',
    async run(ai) {
      await ai.click('.quack');
      ai.tools('console');
      ai.mark('quack');
      await ai.note(`Console: ${ai.browser.entries.console.at(-1)?.text}`);
      ai.tools(null);
      await ai.click('[data-color="blue"]');
      await ai.note('Then its own script gets stuck. It fixes the script and goes on.');
    },
  },
  {
    at: '1:33', text: 'Tests the quantity, one click at a time.',
    rule: 'Test the minimum, the maximum and one past it.',
    async run(ai) {
      await ai.click(plus);
      const two = ai.read('.shop-total strong');
      for (let i = 0; i < 8; i += 1) await ai.click(plus, 60);
      ai.mark('total');
      await ai.note(`2 ducks: ${two}. ${ai.read('.stepper output')} ducks: ${ai.read('.shop-total strong')}. Each duck is ${ai.read('.shop-price strong')}.`);
      for (let i = 0; i < 12; i += 1) await ai.click(minus, 40);
      ai.mark('qty');
      await ai.note(`Quantity ${ai.read('.stepper output')}, total ${ai.read('.shop-total strong')}.`);
    },
  },
  {
    at: '1:42', text: 'Looks at the new screenshots.',
    async run(ai) {
      await ai.move('.shop-photo svg');
      ai.mark('color');
      await ai.note(`The label says ${ai.read('.color-name')}. The duck is green.`);
    },
  },
  {
    at: '1:56', text: 'Orders two blue ducks: one click on Continue.',
    async run(ai) {
      await ai.reload();
      await ai.click('[data-color="blue"]', 200);
      await ai.click(plus, 200);
      await ai.click('.shop-pay');
      ai.mark('pay');
      await ai.note(`The page: "${ai.read('.shop-ordered:not([hidden]) p, .shop-failed:not([hidden])')}" No review step.`);
    },
  },
  {
    at: '2:05', text: 'Watches the network.',
    async run(ai) {
      ai.tools('network');
      ai.mark('double');
      await ai.note(`One click, ${ai.browser.entries.network.length} orders: ${ai.browser.entries.network.map((order) => order.text.replace('Order ', '')).join(' and ')}.`);
    },
  },
  {
    at: '2:21', text: 'Orders in 13 ways: a double click, the Enter key, a slow server, no server.',
    rule: 'Reproduce every bug before you report it.',
    async run(ai) {
      const orders = [];
      for (const order of [ai.click, ai.doubleClick, ai.pressEnter]) {
        await ai.reload();
        ai.tools('network');
        await order('.shop-pay');
        orders.push(ai.browser.entries.network.length);
        await ai.wait(200);
      }
      await ai.note(`One click, a double click, Enter: ${orders.join(', ')} orders.`);
    },
  },
  {
    at: '2:53', text: 'Measures the stars and the delivery text.',
    rule: 'Never estimate from a screenshot. Measure.',
    async run(ai) {
      ai.tools(null);
      const stars = await ai.move('.stars');
      ai.mark('stars');
      await ai.note(`Stars filled: ${Math.round((stars.querySelector('i').offsetWidth / stars.offsetWidth) * 5)} of 5. The text says ${ai.read('.shop-rating span:last-child').slice(0, 12)}.`);
      const text = await ai.move('.shop-delivery p');
      ai.mark('delivery');
      await ai.note(`The text needs ${text.scrollWidth} px. It gets ${text.clientWidth}.`);
    },
  },
  {
    at: '3:38', text: 'Its script says that "Order another duck" works before the order is done.',
    async run(ai) {
      await ai.move('.shop-ordered button');
      await ai.note('I checked: a false alarm. The script had clicked too late.', true);
    },
  },
  {
    at: '4:20', text: 'Writes the report.',
    rule: 'One line per bug. A developer must be able to reproduce it from that line.',
    async run(ai) {
      await ai.move('.badge');
      ai.mark('discount');
      await ai.note(`The badge says ${ai.read('.badge')}. ${ai.read('.shop-price s')} to ${ai.read('.shop-price strong')} is -25%.`);
    },
  },
];

function watch() {
  if (!game.huntDone) { // The AI takes over, also in the middle of your own hunt.
    if (game.hunter === 'you') game.handedOver ??= game.found.length;
    game.hunter = 'ai';
  }
  const start = huntTime(game.seconds); // After your own hunt the clock stays where you left it.
  showScreen(`
    <section class="work watch">
      <div class="side">
        <div class="watch-top">${character({ robot: true })}<h2>My AI at work</h2></div>
        <p class="watch-label">Replay of a real run<span class="more">: Claude Code, my rules</span>. <span class="together">I hid ${BUG_COUNT} bugs. It got no list and no code.</span></p>
        <div class="panel"><ol class="log" tabindex="0" aria-label="What the AI does"></ol></div>
        <div class="log-end"><button type="button" class="primary" id="skip" data-count="Skip the AI"><span>Skip<span class="more"> to the bugs</span></span>${FORWARD}</button></div>
      </div>
      <div id="browser"></div>
    </section>`, start, 0);

  const browser = createBrowser(find('#browser'));
  const log = find('.log');
  const skipButton = find('#skip');
  const cursor = document.createElement('div');
  cursor.className = 'ai-cursor';
  cursor.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l17 9-8 2-4 8z"/></svg><b>AI</b>';
  // While the AI works, the visitor's own clicks must not change what it sees.
  const shield = document.createElement('div');
  shield.className = 'shield';
  browser.element.append(shield, cursor);

  // Steps that were already shown, before a refresh or on the other device, go by at once.
  let seen = game.step;
  let rush = game.huntDone && game.hunter === 'ai'; // No waiting at all.
  let fast = rush || seen > 0;
  let landing = false; // The last part: the bugs land on the page one by one.
  let left = false;
  let waited = 0;
  let wake = () => {};
  let skip = () => {};
  const skipped = new Promise((resolve) => { skip = resolve; });
  leave = () => { left = true; };

  const ai = {
    browser,
    // After the visitor leaves this screen the wait never ends, so nothing more happens.
    wait: (ms, pace = PACE) => new Promise((resolve) => {
      const time = fast ? 0 : ms * pace;
      // Skip fills up only while the replay really moves on, so a slow server stops it too.
      waited += ms * pace;
      skipButton.style.setProperty('--time', `${time}ms`);
      skipButton.style.setProperty('--done', waited / LENGTH);
      if (fast) return resolve();
      wake = resolve;
      setTimeout(() => { if (!left) resolve(); }, time);
    }),
    read: (selector) => browser.element.querySelector(selector).textContent.trim(),
    mark(id) {
      const { mark } = BUGS.find((bug) => bug.id === id);
      browser.mark(mark, '');
      browser.reveal(browser.element.querySelector(mark));
    },
    tools: (tab) => browser.openTools(tab),
    async reload() {
      browser.reload();
      browser.view.classList.add('loading');
      await ai.wait(250);
      browser.view.classList.remove('loading');
    },
    async scan() {
      browser.view.style.setProperty('--scan', `${1100 * PACE}ms`);
      browser.view.classList.add('scanning');
      await ai.wait(1100);
      browser.view.classList.remove('scanning');
    },
    // mine: my own words, not something the AI saw.
    async note(text, mine) {
      const line = document.createElement(mine ? 'em' : 'p');
      line.textContent = text;
      log.lastElementChild.append(line);
      log.scrollTop = log.scrollHeight;
      await ai.wait(1000);
    },
    async move(selector, pause = 380) {
      const target = browser.element.querySelector(selector);
      browser.reveal(target);
      const box = target.getBoundingClientRect();
      const frame = browser.element.getBoundingClientRect();
      const x = box.left - frame.left + box.width / 2;
      cursor.classList.toggle('flip', x > frame.width - 70);
      cursor.style.transform = `translate(${x}px, ${box.top - frame.top + box.height / 2}px)`;
      await ai.wait(pause);
      return target;
    },
    async click(selector, pause) {
      const target = await ai.move(selector, pause);
      cursor.classList.add('press');
      target.click();
      // An order is placed when the server says so. A slow server gets a moment, and Skip does not wait at all.
      if (!rush) await Promise.race([browser.answered(), skipped, new Promise((resolve) => setTimeout(resolve, 1500))]);
      await ai.wait(Math.min(180, pause ?? 180));
      cursor.classList.remove('press');
    },
    async doubleClick(selector) {
      const box = (await ai.move(selector)).getBoundingClientRect();
      await ai.click(selector, 0);
      // The second click lands on whatever is in the same place by then.
      document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        .find((element) => browser.view.contains(element))
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    },
    async pressEnter(selector) {
      const target = await ai.move(selector);
      target.click(); // What the browser does when Enter is pressed on a button. No focus: the visitor's keyboard stays on Skip.
    },
  };

  // The second part of the run: I ask for marks and fixes, and the log makes room for the report.
  async function finish() {
    fast = rush;
    landing = true;
    skipButton.querySelector('.more').textContent = ' to the report';
    arrive(); // The second half of a double click must not skip the bugs too.
    browser.reload();
    cursor.hidden = true;
    const report = createReport(find('.panel'), browser);
    await report.open((ms) => ai.wait(ms, PILE_PACE));
    shield.remove();
    game.huntDone = true;
    game.step = 0;
    save();
    drawSteps();
    if (game.hunter === 'ai') setTime(start + 1);
    const byKeyboard = document.activeElement === skipButton;
    find('h2').textContent = `${AI_FOUND} bugs in ${AI_RUN.seconds} seconds`;
    find('.watch-label').innerHTML = MY_TOOL;
    find('.log-end').innerHTML = `
      <button type="button" class="primary" id="next">Now you decide</button>
      <button type="button" class="ghost" data-paper="setup">How it works</button>`;
    find('#next').onclick = () => go('triage');
    if (byKeyboard) find('#next').focus({ preventScroll: true });
    find('.log-end').scrollIntoView({ block: 'nearest' });
    arrive(); // The new button is where Skip was, and an impatient double click must not press both.
  }

  async function play() {
    await ai.wait(400);
    for (const [index, step] of AI_STEPS.entries()) {
      fast = rush || index < seen;
      game.step = index;
      save();
      const entry = document.createElement('li');
      entry.innerHTML = `<time>${step.at}</time><b>${step.text}</b>${step.rule ? `<em>My rule: ${step.rule}</em>` : ''}`;
      log.append(entry);
      log.scrollTop = log.scrollHeight;
      // A step that fails must not leave the visitor without the report.
      await step.run(ai).catch((error) => console.error(error));
      await ai.wait(250);
    }
    await finish();
  }

  // A click on the page means somebody has waited enough, so Skip waves.
  shield.onclick = () => {
    if (!calm.matches) skipButton.animate({ transform: ['none', 'translateY(-5px) rotate(-3deg)', 'translateY(-2px) rotate(3deg)', 'none'] }, 380);
  };
  // The first press goes to the bugs, the second one skips them too.
  skipButton.onclick = () => {
    rush = landing || calm.matches;
    seen = AI_STEPS.length;
    fast = true;
    skip();
    wake();
  };
  play();
}
