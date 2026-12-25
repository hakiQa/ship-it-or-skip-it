const app = document.querySelector('#app');
const back = document.querySelector('#back');
const homeLink = document.querySelector('#home');
const who = document.querySelector('#who');
const meet = document.querySelector('#meet');
const BUG_COUNT = BUGS.length;
const SAVE_KEY = 'ship-it-or-skip-it';
// Minutes after 4 PM. Reports in triage fill the time between the hunt and the release call.
const TIME = { home: 25, hunt: 28, triage: 45, summary: 55, release: 57, message: 59, result: 60 };

const find = (selector) => app.querySelector(selector);

// ---------- State. Kept in the session, so a refresh does not lose the game. ----------

function canSave() {
  try {
    sessionStorage.setItem(`${SAVE_KEY}-test`, '1');
    sessionStorage.removeItem(`${SAVE_KEY}-test`);
    return true;
  } catch {
    return false;
  }
}

function newGame(hunter = null) {
  return { hunter, found: [], handedOver: null, huntDone: false, seconds: 0, triage: {}, shipped: null, message: null, tried: [], cheered: false, step: 0, tool: null };
}

function load() {
  try { return JSON.parse(sessionStorage.getItem(SAVE_KEY)); } catch { return null; }
}

function save() {
  try { sessionStorage.setItem(SAVE_KEY, JSON.stringify(game)); } catch { /* Storage is blocked: the game still works until a refresh. */ }
}

let game = { ...newGame(), ...load() };
document.querySelector('#mobile').hidden = !canSave(); // The phone gets the game through the storage.
let nextStop = 0; // Where the duck in the city goes on this screen.
let leave = () => {}; // Cleans up the current screen (timers, the replay) before the next one.

const triaged = () => BUGS.every((bug) => game.triage[bug.id]);
// handedOver is the number of bugs you had when the AI took over. Whoever comes back after that has seen its work, so later finds do not count.
const ownFinds = () => game.found.slice(0, game.handedOver ?? BUG_COUNT);
// Reports the visitor sorted. The ones left to me are saved as 'me'.
const sorted = () => BUGS.filter((bug) => game.triage[bug.id] in VERDICTS).length;
const triageScore = () => BUGS.filter((bug) => game.triage[bug.id] === bug.mine).length;
const blockers = (key) => BUGS.filter((bug) => bug[key] === 'blocker').length;
const huntTime = (seconds) => TIME.hunt + Math.floor((seconds * 16) / HUNT_SECONDS); // Sixteen minutes, until the triage starts.
const ENOUGH = 3; // Three bugs show the idea: the AI is right, the AI panics, the AI misses one. Then the offer to sort the rest gets louder.
const reportTime = (index) => {
  const start = game.hunter === 'ai' ? huntTime(game.seconds) + 2 : TIME.triage;
  return start + Math.floor((index * (TIME.summary - start)) / BUG_COUNT);
};

// ---------- Navigation: every screen has its own address, so Back and refresh work. ----------

const SCREENS = {
  '': { draw: home, open: () => true },
  hunt: { draw: hunt, open: () => game.hunter === 'you' || (game.handedOver !== null && !game.huntDone), step: 'hunt' },
  watch: { draw: watch, open: () => true, step: 'hunt' },
  triage: { draw: triage, open: () => game.huntDone, step: 'triage' },
  release: { draw: releaseCall, open: triaged, step: 'release' },
  saturday: { draw: saturday, open: () => triaged() && game.shipped === true, step: 'release' },
  message: { draw: pickMessage, open: () => triaged() && game.shipped !== null, step: 'release' },
  result: { draw: result, open: () => Boolean(game.message) },
  human: { draw: human, open: () => true },
};

const address = (name) => location.pathname + location.search + (name && `#${name}`);
const current = () => location.hash.slice(1);

function go(name, card) {
  if (name && name !== current()) countEvent(`Screen: ${name}`);
  history.pushState({ depth: (history.state?.depth || 0) + 1, card }, '', address(name));
  render();
}

function render() {
  leave();
  leave = () => {};
  document.onkeydown = null;
  document.querySelectorAll('.confetti').forEach((party) => party.remove());
  if (!SCREENS[current()]?.open?.()) history.replaceState(history.state, '', address(''));
  document.documentElement.dataset.screen = current() || 'home';
  SCREENS[current()].draw();
  arrive();
  // On a phone the link lies on the city, in the half without the duck. When the duck changes halves, the link waits until it has landed.
  const onTheRight = (stop) => stop >= LAST_STOP / 2;
  const crosses = onTheRight(duckStop) !== onTheRight(nextStop);
  const way = moveRoofDuck(nextStop); // After the whole screen is drawn, because its height moves the city.
  if (way && crosses) meet.animate([{ visibility: 'hidden', opacity: 0 }, { visibility: 'hidden', opacity: 0, offset: 0.8 }, { opacity: 1 }], way + 250);
  meet.classList.toggle('left', onTheRight(nextStop));
  // The phone view starts in the middle of a game, so it has nothing to go back to at first.
  back.hidden = current() === '' || (window !== window.top && !history.state?.depth);
  homeLink.hidden = current() === '';
  // Not while the clock of the hunt is running, and not where the page has its own way there.
  who.hidden = ['', 'human', 'result'].includes(current()) || (current() === 'hunt' && !game.huntDone);
  meet.hidden = who.hidden;
  drawSteps();
}

back.onclick = () => (history.state?.depth ? history.back() : go(''));
window.onpopstate = () => {
  const dialog = document.querySelector('dialog[open]');
  if (dialog) return dialog.close();
  if (closedByHand) {
    closedByHand = false;
    return;
  }
  if (closeDevice) return closeDevice();
  render();
};

// The phone gets the same saved game on the same address. Back on the desktop, the game continues from there.
document.querySelector('#mobile').onclick = () => {
  leave();
  leave = () => {};
  document.onkeydown = null;
  app.replaceChildren();
  const from = { hash: location.hash, card: history.state?.card };
  openDevice((hash, card) => {
    game = { ...newGame(), ...load() };
    if (hash === from.hash && card === from.card) return render();
    // The game moved on inside the phone, so its screen is a new step here and Back leads to the one before it.
    history.pushState({ depth: (history.state?.depth || 0) + 1, card }, '', address(hash.slice(1)));
    render();
  });
};

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  event.preventDefault();
  go(link.hash.slice(1));
});

function drawSteps() {
  const now = SCREENS[current()].step;
  const atHome = current() === '';
  const list = [
    { id: 'hunt', label: 'Hunt', screen: game.hunter === 'ai' ? 'watch' : 'hunt', done: game.huntDone, score: game.hunter === 'ai' ? 'by AI' : `${ownFinds().length}/${BUG_COUNT}` },
    { id: 'triage', label: 'Triage', screen: 'triage', done: triaged(), score: sorted() >= ENOUGH ? `${triageScore()}/${sorted()}` : 'by Vojislav' },
    { id: 'release', label: 'Release', screen: 'release', done: Boolean(game.message), score: game.shipped ? '2nd try' : 'held' },
  ];
  // Before a game has started there are no steps to show, and on my page no clock either.
  document.querySelector('#steps').classList.toggle('unused', atHome || current() === 'human' || !game.hunter);
  // A phone has no room for all of them, so it gets the name and the number of this one.
  const here = list.findIndex((step) => step.id === now);
  document.querySelector('#step').innerHTML = here < 0 ? '' : `<b>${list[here].label}</b><small>Step ${here + 1} of ${list.length}</small>`;
  document.querySelector('#clock').classList.toggle('unused', !atHome && !game.hunter);
  document.querySelector('#steps').replaceChildren(...list.map((step) => {
    const item = document.createElement('li');
    const done = step.done && !atHome;
    const state = step.id === now ? 'now' : done ? 'done' : 'todo';
    item.innerHTML = `<button type="button" class="${step.id === now && current() === 'saturday' ? 'failed' : state}"><i></i>${step.label}${done ? ` <b>${step.score}</b>` : ''}</button>`;
    const button = item.firstChild;
    button.disabled = atHome || !game.hunter || !SCREENS[step.screen].open();
    if (step.id === now) button.setAttribute('aria-current', 'step');
    button.onclick = () => { if (step.screen !== current() || step.id === 'triage') go(step.screen); };
    return item;
  }));
}

// A new screen often has a button right under the finger. The second half of a double tap must not press it.
let arrived = 0;
let lastTap = {};
const arrive = () => { arrived = performance.now(); };
document.addEventListener('click', (event) => {
  if (!event.detail) return; // The keyboard, or the game itself.
  const { clientX: x, clientY: y } = event;
  const samePlace = Math.hypot(x - lastTap.x, y - lastTap.y) < 30;
  lastTap = { x, y };
  // The header is the same on every screen, so it always answers.
  if (!samePlace || performance.now() - arrived > 350 || event.target.closest('body > header')) return;
  event.preventDefault();
  event.stopPropagation();
}, true);

// Draws a screen, moves the clock to its time and tells the duck in the city its next stop.
function showScreen(html, time, stop) {
  app.innerHTML = html;
  if (time !== undefined) {
    setTime(time);
    nextStop = stop;
  }
  window.scrollTo(0, 0);
  const heading = find('h1, h2');
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

// ---------- Home ----------

// My one sentence, on the start page and on the page about me: the AI in the color of the robot, me in yellow.
const CLAIM = '<b>AI does the fast part.</b> <b>I&nbsp;make&nbsp;the&nbsp;call and&nbsp;answer&nbsp;for&nbsp;it.</b>';

function home() {
  const from = new URLSearchParams(location.search).get('from'); // The link of a shared result, see share/.
  const unfinished = game.hunter && !game.message && (game.huntDone ? (!triaged() ? 'triage' : game.shipped === null ? 'release' : 'message') : game.hunter === 'you' ? 'hunt' : 'watch');
  showScreen(`
    <section class="home">
      <div class="pitch">
        <p class="tagline">${Object.hasOwn(CLASSES, from) ? `Sent by ${called(from)}. And you are?` : 'A CV you can play'}</p>
        <h1 class="logo"><span>Ship It</span> <i>or</i> <span>Skip It</span></h1>
        <p class="lead">It's Friday. A duck shop goes live at&nbsp;five, with ${BUG_COUNT} bugs in it. Do&nbsp;you ship&nbsp;it?</p>
        <p class="claim">${CLAIM}</p>
        <p>I'm <b>Vojislav, a QA engineer</b>, and this game shows how I work.</p>
      </div>
      <div class="players">
        <h2>But first, who tests the shop?</h2>
        <button type="button" class="player" data-hunter="you">
          ${character()}
          <span><b>I'll test it</b>Beat my AI: ${AI_FOUND} bugs in ${AI_RUN.seconds} seconds.</span>
          <i class="primary">Start testing</i>
        </button>
        <button type="button" class="player" data-hunter="ai">
          ${character({ robot: true })}
          <span><b>Let the AI test it</b>The real run, in 20 seconds.</span>
          <i class="dark">Watch it work</i>
        </button>
        ${unfinished ? `<p>You have an unfinished game. <a href="#${unfinished}">Continue</a>, or start a new one.</p>` : ''}
        <a class="player shortcut" href="#human">
          <img src="img/vojislav.jpg" width="92" height="92" alt="">
          <span><b>No time to play?</b>6 years in QA. <em>Available now, B2B too.</em></span>
          <i class="second">Meet the human</i>
        </a>
      </div>
      <div class="proof">
        <h2>The shop is made up. These numbers are not.</h2>
        <ul>${WORK.map(([number, text, drawing]) => `<li><b>${number}</b>${text}<svg viewBox="0 0 48 48" aria-hidden="true">${drawing}</svg></li>`).join('')}</ul>
      </div>
    </section>`, TIME.home, 0);
  find('.players').onclick = (event) => {
    const hunter = event.target.closest('[data-hunter]')?.dataset.hunter;
    if (!hunter) return;
    game = newGame(hunter);
    save();
    go(hunter === 'ai' ? 'watch' : 'hunt');
  };
}

// ---------- Level 1: hunt ----------

function hunt() {
  if (game.huntDone) return huntResult();
  game.hunter = 'you'; // Also after Back from the AI: the hunt goes on where you left it.
  showScreen(`
    <section class="work hunt">
      <div class="side">
        <h2>Find the bugs</h2>
        <p class="brief"><span class="more">Shop like a customer. </span>See something wrong? Press <b>Report a bug</b>, then ${PRESS.toLowerCase()} it. Some bugs show only in <b>DevTools</b>.</p>
        <div class="toolbar">
          <button type="button" id="report" aria-pressed="false">Report a bug</button>
          <div class="stats"><span id="count">0/${BUG_COUNT}</span><span id="time"></span></div>
          <button type="button" id="done">Done</button>
          <div class="voices">
            <div class="guide"><p id="toast" role="status">${PRESS} around. I'm listening.</p>${character()}</div>
            <div class="offers">${character({ robot: true })}<p></p><button type="button" class="primary" id="take" data-count="Let the AI do it">${character({ robot: true })}Let the AI do it${FORWARD}</button></div>
          </div>
        </div>
      </div>
      <div id="browser"></div>
    </section>`, TIME.hunt, 0);

  const used = new Set();
  const browser = createBrowser(find('#browser'), { onTrigger: (id) => used.add(id) });
  const guide = find('.guide .character');
  let reporting = false;
  let left = HUNT_SECONDS - game.seconds; // A refresh continues where it stopped.
  let gameTime = TIME.hunt;
  const count = () => { find('#count').textContent = `${ownFinds().length}/${BUG_COUNT}`; };

  const showTime = () => {
    find('#time').textContent = `${Math.max(0, left)}s`;
    const time = huntTime(HUNT_SECONDS - Math.max(0, left));
    if (time !== gameTime) setTime(time);
    gameTime = time;
    game.seconds = HUNT_SECONDS - Math.max(0, left);
    save();
  };
  // A phone has room for one voice at a time, so there the last one to speak has the line.
  const voice = (name) => { find('.voices').dataset.voice = name; };
  const say = (text, mood) => {
    voice('duck');
    find('#toast').textContent = text;
    guide.classList.remove('happy', 'shock');
    void guide.getBoundingClientRect(); // Restarts the animation when the same mood comes twice.
    if (mood) guide.classList.add(mood);
  };
  let idle = 0; // Seconds since the last find.
  const offer = (line) => {
    voice('robot');
    find('.offers p').innerHTML = OFFERS[line];
    app.querySelectorAll('.offers .character').forEach((robot) => { // One next to the text, one in the button for phones.
      robot.classList.remove('happy');
      void robot.getBoundingClientRect();
      if (line !== 'start') robot.classList.add('happy');
    });
  };
  const finish = () => {
    game.huntDone = true;
    save();
    render();
  };

  function setReporting(on) {
    reporting = on;
    browser.element.classList.toggle('reporting', on);
    find('#report').setAttribute('aria-pressed', on);
    find('#report').textContent = on ? `${PRESS} the bug` : 'Report a bug';
  }

  function report(target) {
    const spot = target.closest('[data-spot]')?.dataset.spot;
    let id = spot;
    // A total of zero or less is the quantity bug showing up in another place.
    if (spot === 'total' && Number(find('.stepper output').textContent) < 1) id = 'qty';
    // Two bugs live in the color picker: the wrong duck, and changing it after ordering.
    if (spot === 'color' && game.found.includes('color') && used.has('locked')) id = 'locked';
    const bug = BUGS.find((item) => item.id === id);
    if (!bug) {
      left -= 5;
      showTime();
      return say('False alarm, that works. 5\u00a0seconds lost.', 'shock');
    }
    if (game.found.includes(id)) return say('Already reported.');
    if (bug.needsUse && !used.has(id)) return say('Looks fine so far. Did you try using it?');
    game.found.push(id);
    idle = 0;
    browser.mark(bug.mark, '');
    count();
    save();
    say(`${game.handedOver === null ? 'Good catch.' : 'Right, but you peeked.'} ${bug.report.title}.`, 'happy');
    if (game.found.length === BUG_COUNT) finish();
  }

  // While reporting, the next tap on the page or on a DevTools row is the report. Then the page works again.
  browser.element.addEventListener('click', (event) => {
    if (!reporting || !event.target.closest('.view, .tools ul')) return;
    event.preventDefault();
    event.stopPropagation();
    setReporting(false);
    report(event.target);
  }, true);

  find('#report').onclick = () => {
    setReporting(!reporting);
    say(reporting ? `Show me. ${PRESS} what looks wrong.` : 'OK, back to the shop.');
  };
  find('#done').onclick = finish;
  // The AI takes over: what you found and the time you used stay.
  find('#take').onclick = () => go('watch');

  game.found.forEach((id) => browser.mark(BUGS.find((bug) => bug.id === id).mark, ''));
  count();
  showTime();
  offer('start');
  if (game.handedOver !== null) say('You peeked. I saw that.', 'happy');
  const timer = setInterval(() => {
    left -= 1;
    showTime();
    if (left <= 30 && !guide.classList.contains('nervous')) {
      say('Less than 30 seconds left.');
      guide.classList.add('nervous');
      idle = 16; // On a phone they share one line, so the robot waits four seconds.
    } else if (!reporting && (idle += 1) === 20) offer(left > 30 ? 'idle' : 'late');
    if (left <= 0) finish();
  }, 1000);
  leave = () => clearInterval(timer);
}

// After your own hunt you get the same report I would get from my AI, with your finds next to it.
function huntResult() {
  const found = ownFinds().length;
  showScreen(`
    <section class="work watch">
      <div class="side">
        <h2>${found === BUG_COUNT ? 'All 10. You beat my AI' : `You found ${found}/${BUG_COUNT}${game.handedOver === null ? '' : ' before you peeked'}`}</h2>
        <a class="rival" href="#watch">${character({ robot: true })}<span><b>My AI found ${AI_FOUND}/${BUG_COUNT}</b>in ${AI_RUN.seconds} seconds. Watch how.</span></a>
        <p class="watch-label">${MY_TOOL}</p>
        <div class="panel"></div>
        <div class="log-end">
          <button type="button" class="second" id="next">Now you decide</button>
          <button type="button" class="ghost" data-paper="setup">How it works</button>
        </div>
      </div>
      <div id="browser"></div>
    </section>`, huntTime(game.seconds), 0);
  createReport(find('.panel'), createBrowser(find('#browser'))).open();
  find('#next').onclick = () => go('triage');
}

// ---------- Level 2: triage, one report at a time ----------

function triage() {
  const answered = BUGS.findIndex((bug) => !game.triage[bug.id]);
  const open = answered < 0 ? BUG_COUNT : answered;
  // Every history entry stays on its own card, so Back goes one report back.
  // The phone view starts without a history, so it gets the card from the saved game.
  const start = window !== window.top && history.state === null ? game.card ?? open : open;
  if (history.state?.card === undefined) history.replaceState({ ...history.state, card: start }, '');
  const index = Math.min(history.state.card, open);
  game.card = index;
  save();
  if (index === BUG_COUNT) return triageSummary();

  const bug = BUGS[index];
  showScreen(`
    <section class="triage">
      <h2>What stops the release?</h2>
      ${ticket(bug, `${character({ robot: true })}<p>${AI_SAYS[bug.ai]}</p>`)}
      ${index + 1 < BUG_COUNT && sorted() < BUG_COUNT ? `<button type="button" class="${index + 1 < ENOUGH ? 'ghost' : 'second'}" id="rest">${index + 1 < ENOUGH ? 'Short on time?' : 'Seen enough?'} I'll sort the rest</button>` : ''}
    </section>`, reportTime(index), index);

  const choices = find('.choices');

  function answer(verdict) {
    game.triage[bug.id] = verdict;
    save();
    drawSteps();
    showAnswer();
    find('#next').focus({ preventScroll: true });
  }

  function showAnswer() {
    const verdict = game.triage[bug.id];
    document.onkeydown = null;
    find('.report').insertAdjacentHTML('beforeend', stamp(bug));
    find('.opinion').innerHTML = `<p><b>${verdict === bug.mine ? 'We agree.' : `You said it ${verdict === 'blocker' ? 'stops the release' : 'can wait'}. I disagree.`}</b> ${bug.why}</p>`;
    choices.innerHTML = `<button type="button" class="primary" id="next">${index + 1 < BUG_COUNT ? 'Next bug' : 'See the score'}</button>`;
    find('#next').onclick = () => go('triage', index + 1);
    arrive();
  }

  if (find('#rest')) find('#rest').onclick = leaveTheRestToMe;
  if (game.triage[bug.id] in VERDICTS) return showAnswer(); // The bugs I sorted still wait for your call.
  choices.innerHTML = `
    <button type="button" data-verdict="blocker"><kbd class="keys">&larr;</kbd> ${VERDICTS.blocker}</button>
    <button type="button" data-verdict="later">${VERDICTS.later} <kbd class="keys">&rarr;</kbd></button>`;
  choices.querySelectorAll('button').forEach((button) => { button.onclick = () => answer(button.dataset.verdict); });
  document.onkeydown = (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return; // Alt or Cmd with the left arrow is the browser's Back.
    if (event.key === 'ArrowLeft') answer('blocker');
    if (event.key === 'ArrowRight') answer('later');
  };
}

const stamp = (bug) => `<b class="stamp ${bug.mine}"><small>My call</small>${VERDICTS[bug.mine]}</b>`;

function ticket(bug, opinion, extra = '') {
  const index = BUGS.indexOf(bug);
  return `
      <div class="stack" style="--left:${BUG_COUNT - index - 1}">
        <div class="ticket">
          <div class="report">
            <p>${index + 1} of ${BUG_COUNT}</p>
            <h3>${bug.title}</h3>
            <div class="evidence shop" inert>${bug.evidence}</div>${extra}
          </div>
          <div class="ruling">
            <div class="opinion" aria-live="polite">${opinion}</div>
            <div class="choices"></div>
          </div>
        </div>
      </div>`;
}

// The remaining reports fly by with my stamps on them. The duck and the clock keep up.
async function leaveTheRestToMe() {
  const rest = BUGS.filter((bug) => !game.triage[bug.id]);
  rest.forEach((bug) => { game.triage[bug.id] = 'me'; });
  save();
  // Leaving now and coming back shows the score, and Back from there leads to this card.
  history.pushState({ ...history.state, depth: (history.state.depth || 0) + 1, card: BUG_COUNT }, '');
  document.onkeydown = null;
  find('#rest')?.remove();
  meet.hidden = true; // The duck hops over that corner now. The next screen brings the link back.
  find('.triage').classList.add('fast');
  let left = false;
  leave = () => { left = true; };
  for (const [count, bug] of (calm.matches ? [] : rest).entries()) {
    const index = BUGS.indexOf(bug);
    find('.stack').outerHTML = ticket(bug, `${character({ hat: 'gatekeeper', mood: 'happy' })}<p>Leave it to me.</p>`, stamp(bug));
    setTime(reportTime(index));
    moveRoofDuck(index, 360);
    // The first ones slowly enough to follow, the rest a little faster.
    await new Promise((resolve) => setTimeout(resolve, Math.max(420, 680 - count * 70)));
    if (left) return;
  }
  render();
}

function triageSummary() {
  const mine = BUGS.filter((bug) => bug.mine === 'blocker');
  const yours = BUGS.filter((bug) => game.triage[bug.id] === 'blocker').length;
  const own = sorted();
  const all = own === BUG_COUNT;
  const votes = [
    [character({ robot: true }), blockers('ai'), 'My AI'],
    [character(), yours, all ? 'You' : `You, on ${own} of ${BUG_COUNT}`],
    [character({ hat: 'gatekeeper' }), mine.length, 'Me'],
  ].filter((vote, index) => own || index !== 1);
  const title = all ? `You sorted ${triageScore()}&nbsp;of&nbsp;${BUG_COUNT} like I&nbsp;would`
    : own ? `<span class="together">You sorted ${own},</span> <span class="together">I sorted ${own === BUG_COUNT - 1 ? 'the last one' : `the other ${BUG_COUNT - own}`}</span>` : `I sorted all ${BUG_COUNT} for you`;
  showScreen(`
    <section class="summary">
      <h2>${title}</h2>
      <div>
        <p>How many bugs would stop this release?</p>
        <ul class="votes">${votes.map(([duck, count, name]) => `<li>${duck}<b>${count}</b><span>${name}</span></li>`).join('')}</ul>
      </div>
      <div>
        <p>My AI says ${blockers('ai')}. I say ${mine.length}, because each of these can cost customers money:</p>
        <ul class="results">${mine.map((bug) => `<li><b class="stop">Stop</b><span>${bug.title}</span></li>`).join('')}</ul>
        <button type="button" class="primary" id="next">Make the release call</button>
      </div>
    </section>`, TIME.summary, LAST_STOP);
  find('#next').onclick = () => go('release');
}

// ---------- Level 3: release call ----------

function releaseCall() {
  showScreen(`
    <section class="release">
      <h2>Do we ship?</h2>
      <blockquote><b>Your PM</b>The client is on the other line. Are we good to go at five?</blockquote>
      <p>The AI gets no vote here. This one is on you.</p>
      <div class="call">
        <button type="button" class="ship" data-ship="yes">Ship it<small>Go live at five</small></button>
        <button type="button" class="skip" data-ship="no">Skip it<small>Hold the release</small></button>
      </div>
    </section>`, TIME.release, LAST_STOP);
  find('.call').onclick = (event) => {
    const choice = event.target.closest('[data-ship]')?.dataset.ship;
    if (!choice) return;
    game.shipped = choice === 'yes';
    game.message = null;
    save();
    go(game.shipped ? 'saturday' : 'message');
  };
}

// Shipping has consequences. Then you get a second try.
function saturday() {
  const calls = [
    ['Support', '47 customers say they paid twice.'],
    ['Support', 'One of them ordered 2 ducks and paid for 6.'],
    ['The client', 'Call me. Now.'],
    ['Your PM', 'Who said we were good to go?'],
  ];
  showScreen(`
    <section class="saturday">
      <div class="phone" aria-live="polite">
        <p>9:12</p>
        <ul>${calls.map(([from, text], index) => `<li style="--n:${index}"><b>${from}</b>${text}</li>`).join('')}</ul>
      </div>
      <div>
        <h2>You shipped it.</h2>
        <p>Now your phone will not stop. All three money bugs went live, and they multiply.</p>
        <button type="button" class="primary" id="next">Rewind to Friday and hold it</button>
      </div>
    </section>`, 'sat', LAST_STOP);
  find('#next').onclick = () => go('message');
}

// Every answer can be tried and changed. The one that is picked at the end counts.
function pickMessage() {
  showScreen(`
    <section class="narrow">
      <h2>${game.shipped ? 'Second try. Now say it.' : 'Good call. Now say it.'}</h2>
      <p>Your PM has one minute to tell the client why. Which message do you send?</p>
      <div class="messages">
        ${MESSAGES.map((message) => `
        <button type="button" data-message="${message.id}"><span>${message.text}</span></button>
        <div class="feedback" hidden>${character({ hat: 'gatekeeper' })}<p>${message.feedback}</p></div>`).join('')}
      </div>
      <div class="after" role="status" hidden><button type="button" class="primary" id="next">See my result</button><p></p></div>
    </section>`, TIME.message, LAST_STOP);

  function showFeedback() {
    app.querySelectorAll('[data-message]').forEach((button) => {
      const picked = button.dataset.message === game.message;
      button.setAttribute('aria-pressed', picked);
      button.nextElementSibling.hidden = !picked;
    });
    find('.after').hidden = false;
    find('.after p').textContent = game.tried.length === MESSAGES.length ? 'You tested all three. Definitely QA.'
      : game.message === 'clear' ? 'Curious? Try the other two.'
        : 'You can change your mind. Pick another one.';
  }

  find('#next').onclick = () => go('result');
  find('.messages').onclick = (event) => {
    const id = event.target.closest('[data-message]')?.dataset.message;
    if (!id) return;
    game.message = id;
    if (!game.tried.includes(id)) game.tried.push(id);
    save();
    drawSteps();
    showFeedback();
    find('.feedback:not([hidden])').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  if (game.message) showFeedback();
}

// ---------- Result ----------

function playerClass() {
  const byAi = game.hunter === 'ai';
  const hunted = ownFinds().length;
  const held = !game.shipped;
  const own = sorted();
  if (own < ENOUGH) return hunted >= 6 ? 'magnet' : held ? 'delegator' : 'optimist';

  // "Everything can wait" is right for most bugs, so the ones that stop the release have to be right too.
  const caughtBlockers = BUGS.every((bug) => bug.mine !== 'blocker' || !(game.triage[bug.id] in VERDICTS) || game.triage[bug.id] === 'blocker');
  const share = triageScore() / own;
  const goodTriage = held && caughtBlockers && share >= 0.8;
  if (goodTriage && game.message === 'clear' && (byAi || hunted >= 7)) return 'captain';
  if (hunted >= 6 && !(goodTriage && share * BUG_COUNT > hunted)) return 'magnet';
  if (goodTriage) return 'gatekeeper';
  return held ? { clear: 'diplomat', technical: 'logfile', panic: 'alarm' }[game.message] : 'optimist';
}

function result() {
  const type = playerClass();
  const { name, line, cheer } = CLASSES[type];
  const byAi = game.hunter === 'ai';
  const own = sorted();
  const found = ownFinds().length;
  const facts = [
    ['Bugs found', !byAi ? `${found}/${BUG_COUNT}` : found ? `${found} + the AI` : 'By the AI'],
    own >= ENOUGH ? ['Sorted right', `${triageScore()}/${own}`] : ['Triage', 'By Vojislav'],
    ['Release', game.shipped ? 'Second try' : 'Held it'],
  ];
  if (game.tried.length === MESSAGES.length) facts.push(['Bonus', 'Tested every answer']);
  showScreen(`
    <section class="ending">
      <div class="card">
        <div>
          <p>Your QA class</p>
          <h2>${name}</h2>
          <p>${line}</p>
          <dl>${facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>
        </div>
        <button type="button" id="cheer" class="${type}"><span role="status">${PRESS} me to celebrate</span>${character({ hat: type })}</button>
      </div>
      <div class="actions">
        <button type="button" class="primary" id="human">Meet the human</button>
        <button type="button" class="second" id="share">Share my result</button>
        <button type="button" class="second" id="again">Play again</button>
      </div>
    </section>`, TIME.result, LAST_STOP);

  const duck = find('#cheer .character');
  const celebrate = () => {
    duck.classList.remove('happy');
    void duck.getBoundingClientRect();
    duck.classList.add('happy');
    confetti(duck);
  };
  let clicks = 0;
  find('#cheer').onclick = () => {
    find('#cheer span').textContent = QUACKS[Math.min(clicks, QUACKS.length - 1)](cheer);
    clicks += 1;
    quack();
    celebrate();
  };
  // The first time there is confetti, but no sound until the visitor asks for it.
  if (!game.cheered) {
    celebrate();
    countEvent(`Class: ${name}`);
  }
  game.cheered = true;
  save();

  find('#human').onclick = () => go('human');
  find('#again').onclick = () => go('');
  find('#share').onclick = () => openShare(type, found);
}

// ---------- The human ----------

const EMAIL = 'vojislavabramovic@gmail.com';
const CONTACT = `
        <a class="primary" href="https://www.linkedin.com/in/vojislav-abramovic" target="_blank" rel="noopener" data-count="LinkedIn">Message me on LinkedIn</a>
        <a class="second" href="mailto:${EMAIL}?subject=QA%20role" title="${EMAIL}" data-count="Email">Send me an email</a>`;

// Many computers have no mail app behind such a link, so the address is copied too.
document.addEventListener('click', async (event) => {
  const link = event.target.closest('a[href^="mailto:"]');
  if (!link || !(await copyText(EMAIL))) return;
  const { textContent } = link;
  if (textContent === 'Address copied') return;
  link.textContent = 'Address copied';
  setTimeout(() => { link.textContent = textContent; }, 3000);
});

function human() {
  const played = Boolean(game.message);
  showScreen(`
    <section class="human">
      <div class="intro">
        ${played ? '<h2>You just had my kind of Friday.</h2>' : `<h2 class="claim">${CLAIM}</h2>`}
        <div class="name">
          <img src="img/vojislav.jpg" width="92" height="92" alt="">
          <p><b>Vojislav Abramović</b><span>AI-driven QA engineer, Belgrade.</span> <span>6&nbsp;years, sole&nbsp;QA on 10+&nbsp;client&nbsp;projects.</span></p>
        </div>
        <p class="lead">AI can write a test in seconds. It can't get a PM and a developer to agree on what is urgent. <b>That's my job.</b></p>
      </div>
      <div class="offer">
        ${character({ hat: 'gatekeeper' })}
        <h3>Hire me with a&nbsp;rollback plan</h3>
        <p>I can work B2B, so a <span class="together">3-month</span> trial is easy to set up. If it does not work out, we roll back.</p>
        <ul><li>Employee or B2B contract</li><li>Remote, hybrid or on-site</li><li>Can start right away</li></ul>${CONTACT}
        <a class="cv" href="cv/Vojislav-Abramovic-QA-Engineer-CV.pdf" download data-count="CV"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>Download my CV (PDF)</a>
      </div>

      <div class="friday">
        <h3>One real launch, on a Friday</h3>
        <p>I ran the final testing for the relaunch of an enterprise website with <b>5,270&nbsp;pages</b>. The PM got a short list in plain words: what has to be fixed first. We launched on the <b>planned day</b>.</p>
        <ol>${FRIDAY.map(([time, text, by]) => `<li class="${by}"><time>${time}</time><span>${text}</span></li>`).join('')}</ol>
      </div>

      <div class="caught">
        <h3>Where I caught the AI</h3>
        <ul>${CAUGHT.map((story) => `<li>${story}</li>`).join('')}</ul>
      </div>

      <div class="build">
        <h3>My build</h3>
        <dl>${BUILD.map(([term, text]) => `<div><dt>${term}</dt><dd>${text}</dd></div>`).join('')}</dl>
      </div>

      <div class="with-ai">
        <h3>With AI, in my real job</h3>
        <ul>${WITH_AI.map(([number, text]) => `<li><b>${number}</b><span>${text}</span></li>`).join('')}</ul>
      </div>

      <div class="check">
        <h3>How I keep AI in check</h3>
        <p>I taught my AI five QA skills, and a sixth to learn from its mistakes. Two decisions stay mine: what stops the release, and what goes out. I use AI only where the company allows it, and on the company's account.</p>
        <button type="button" class="loop" data-paper="setup" aria-label="How it works">${LOOP.map(([name, mine]) => `<i${mine ? ' class="mine"' : ''}>${name}</i>`).join('')}</button>
        <p class="more-buttons"><button type="button" class="second" data-paper="setup">How it works</button><button type="button" class="ghost" data-paper="pm">Read a report</button></p>
      </div>

      <div class="last">
        <h3>Want this on your team?</h3>${CONTACT}
      </div>
    </section>`, played ? TIME.result : undefined, LAST_STOP);
}

// ---------- Ducks watch the pointer ----------

window.onpointermove = (event) => {
  document.querySelectorAll('.pupil').forEach((pupil) => {
    const box = pupil.parentNode.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const distance = Math.max(1, Math.hypot(x, y));
    pupil.style.transform = `translate(${(x / distance) * 5}px, ${(y / distance) * 5}px)`;
  });
};

setTime(TIME.home);
render();
if (history.state?.dialog) { // A refresh closed the window that was open, so its step in the history goes too.
  closedByHand = true;
  history.back();
}

console.log('%cQuack. You opened the real DevTools.', 'font: 700 18px sans-serif; color: #e09600');
console.log('The silent duck and the double order show up here too. Found a bug I did not plant? I would love to hear about it: https://www.linkedin.com/in/vojislav-abramovic');
