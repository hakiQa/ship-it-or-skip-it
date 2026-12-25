// All game content that is not layout.

const PRESS = matchMedia('(hover: none)').matches || window !== window.top ? 'Tap' : 'Click'; // In a frame it is the Mobile view.

// One blind run of my QA workflow on shop.html on December 25, 2026: Claude Code with Claude Sonnet 5.6.
// It saw only the page, not the source code or the bug list. The whole story: ai-run/README.md
const AI_RUN = {
  seconds: 260,
  reports: 45,
  page: 'https://github.com/hakiQa/ship-it-or-skip-it/tree/main/ai-run',
};

const HUNT_SECONDS = AI_RUN.seconds; // You get the same time the AI had.

const VERDICTS = { blocker: 'Stops the release', later: 'Can wait' };

// What the robot duck says next to each report, based on what the AI wrote in the real run.
const AI_SAYS = {
  blocker: 'My AI says this <b>stops the release</b>.<br>What do you say?',
  later: 'My AI says this <b>can wait</b>.<br>What do you say?',
  missed: 'My AI <b>missed this one</b>.<br>What do you say?',
};

// What the robot duck says while you hunt: at the start, after 20 seconds without a find, and when the time runs out.
const OFFERS = {
  start: '<b>Got a meeting?</b> Go. I&nbsp;wasn\'t invited anyway.',
  idle: '<b>Let\'s speed this up.</b> Last time I found nine.',
  late: '<b>Nervous?</b> I\'m a robot. I&nbsp;don\'t&nbsp;sweat.',
};

const SNIPPETS = {
  stepper: (quantity) => `<div class="shop-row"><span>Quantity</span><span class="stepper"><i>-</i><output>${quantity}</output><i>+</i></span></div>`,
  total: (amount) => `<div class="shop-row shop-total"><span>Total</span><strong>${amount}</strong></div>`,
  blue: '<div class="shop-row"><span>Color: <b>Blue</b></span><span class="swatches"><i style="--c:#ffcf24"></i><i class="picked" style="--c:#3b82f6"></i></span></div>',
  ordered: '<div class="shop-ordered"><p>Order 1041 placed. €30 charged to your saved card.</p></div>',
};

// mark: where the red outline goes. needsUse: shows only after the visitor uses that part of the page.
// ai: the verdict from the real run. mine: my call. evidence: the piece of the page the report is about.
// report: what the AI wrote when I asked it to mark the bugs and propose fixes (check: name, before, after).
// zoom: where the red label and mark are on the screenshot, as a share of its width and height.
// small: the height for the small picture, when the label is too far from the mark for both.
// steps and tools: how to get the page into the state that shows the bug.
// focus: what the report tool shows for this bug, when the mark alone is not enough.
const BUGS = [
  {
    id: 'total', mark: '.shop-total', ai: 'blocker', mine: 'blocker', needsUse: true,
    title: 'Two €30 ducks cost €90. Anyone buying two or more pays for one extra',
    why: 'Customers lose money on every larger order. That stops a release on any day of the week.',
    evidence: SNIPPETS.stepper(2) + SNIPPETS.total('€90'),
    report: { n: 3, title: 'Total too high by €30', actual: '2 ducks cost €90', expected: '2 ducks cost €60', fix: 'Calculate the total as quantity times €30, without any extra unit.', check: ['Total for 2', '€90', '€60'], file: '03-total-30-too-high.png', zoom: [0.78, 0.78], small: 0.55 },
    steps: ['[data-step="1"]'],
  },
  {
    id: 'color', mark: '.shop-photo', ai: 'blocker', mine: 'later', needsUse: true,
    title: 'Choosing Blue shows a green duck',
    why: 'Annoying, but the label says Blue and the price is right. Fix it next.',
    evidence: `<div class="shop-row"><span>Color: <b>Blue</b></span><span class="green-duck">${DUCK_SVG}</span></div>`,
    report: { n: 4, title: 'Blue duck is green', actual: 'Blue selected, duck shows green', expected: 'Blue selected, duck shows blue', fix: 'Give the Blue option a blue duck color, matching its swatch.', check: ['Duck color', 'green', 'blue'], file: '04-blue-duck-shown-green.png', zoom: [0.17, 0.25] },
    steps: ['[data-color="blue"]'],
  },
  {
    id: 'locked', mark: '.shop-color', ai: 'missed', mine: 'later', needsUse: true,
    title: 'The color can still be changed after the order is placed',
    why: 'Confusing, but the order is already in. My AI caught this one in an earlier run and missed it now. That is why I look too.',
    evidence: SNIPPETS.ordered + SNIPPETS.blue,
    report: { n: 10, title: 'Color changes after order', actual: 'Yellow order placed, page can show Blue', expected: 'Color locked after order, stays Yellow', fix: 'Lock the color buttons from Continue until Order another duck.', check: ['Color after order', 'Blue', 'Yellow'], file: '10-color-changes-after-order.png', zoom: [0.63, 0.4] },
    steps: ['order', '[data-color="blue"]'],
  },
  {
    id: 'discount', mark: '.shop-price', ai: 'blocker', mine: 'later',
    title: 'The badge says -50%, but €40 to €30 is -25%',
    why: 'Nobody pays a wrong price. But a false discount is a legal risk, so I would hide the badge today and fix it on Monday.',
    evidence: '<div class="shop-price"><strong>€30</strong><s>€40</s><span class="badge">-50%</span></div>',
    report: { n: 5, title: 'Wrong discount badge', actual: 'Badge says -50% for €40 to €30', expected: 'Badge says -25% for €40 to €30', fix: 'Calculate the badge percentage from the old and current price.', check: ['Discount badge', '-50%', '-25%'], file: '05-badge-says-50-percent.png', zoom: [0.62, 0.44] },
  },
  {
    id: 'quack', mark: '[data-spot="quack"]', ai: 'later', mine: 'later', needsUse: true,
    title: '"Hear it quack" does nothing and throws an error in the console',
    why: 'Red text in the console looks scary. But nobody loses money over a silent duck.',
    evidence: `<ul class="tools"><li class="console-row">${toolRow({ text: 'Uncaught TypeError: duck.quack is not a function', note: 'shop.js' })}</li></ul>`,
    report: { n: 8, title: 'Quack button broken', actual: 'No sound, error: duck.quack is not a function', expected: 'Click plays a quack, no console error', fix: 'Make the button call an existing sound function that plays the quack.', check: ['Errors per click', '1', '0'], file: '08-quack-button-dead.png', zoom: [0.55, 0.83] },
    tools: 'console', steps: ['.quack'],
  },
  {
    id: 'qty', mark: '.shop-row[data-spot="qty"]', ai: 'later', mine: 'later', needsUse: true,
    title: 'Quantity goes to zero and below',
    why: 'Looks scary. But nobody can place that order, so nobody gets hurt.',
    evidence: SNIPPETS.stepper(-1) + SNIPPETS.total('-€30'),
    report: { n: 6, title: 'Negative quantity allowed', actual: 'Quantity goes to -3, total -€90', expected: 'Quantity stops at 1, total €30', fix: 'Disable the minus button when quantity is 1.', check: ['Lowest quantity', 'below 0', '1'], file: '06-quantity-below-zero.png', zoom: [0.56, 0.44] },
    steps: ['[data-step="-1"]', '[data-step="-1"]'],
  },
  {
    id: 'double', mark: '[data-spot="double"]', focus: '.shop-ordered, [data-spot="double"]', ai: 'blocker', mine: 'blocker',
    title: 'One click sends two orders. The page shows only the first',
    why: 'The page looks fine, but customers may be charged twice.',
    evidence: `${SNIPPETS.ordered}<ul class="tools">${[1041, 1042].map((id) => `<li class="network-row">${toolRow({ text: `Order ${id}`, amount: '€30', note: '200 OK' })}</li>`).join('')}</ul>`,
    report: { n: 1, title: 'Order sent twice', actual: 'One click sends 2 orders: 1041, 1042', expected: 'One click sends 1 order', fix: 'Send one order request per click and reject duplicates server-side.', check: ['Orders per click', '2', '1'], file: '01-order-sent-twice.png', zoom: [0.2, 0.59] },
    tools: 'network', steps: ['order'],
  },
  {
    id: 'stars', mark: '.shop-rating', ai: 'later', mine: 'later',
    title: 'Rating is 4.8 out of 5, but only 3 stars are filled',
    why: 'The duck looks worse than it is. Nobody is harmed.',
    evidence: '<div class="shop-rating"><span class="stars">★★★★★<i>★★★★★</i></span><span>4.8 out of 5 (126 reviews)</span></div>',
    report: { n: 7, title: 'Stars don\'t match', actual: '3 stars filled, text says 4.8', expected: '4.8 stars filled, matching the text', fix: 'Set the filled star width to rating divided by 5, here 96%.', check: ['Stars filled', '3', '4.8'], file: '07-stars-3-of-5.png', zoom: [0.2, 0.2] },
  },
  {
    id: 'delivery', mark: '.shop-delivery', ai: 'later', mine: 'later',
    title: 'The delivery text is cut off',
    why: 'Fix it soon. But it does not stop anyone from ordering or change what they pay.',
    evidence: '<div class="shop-delivery"><p>Free delivery on every order. Usually arrives in 2 to 4 working days.</p></div>',
    report: { n: 9, title: 'Delivery text cut', actual: 'Text is cut off', expected: 'Full sentence visible', fix: 'Let the delivery line wrap: remove nowrap and hidden overflow.', check: ['Hidden text', 'yes', 'none'], file: '09-delivery-text-cut-off.png', zoom: [0.57, 0.81] },
  },
  {
    id: 'pay', mark: '[data-spot="pay"]', ai: 'blocker', mine: 'blocker', needsUse: true,
    title: '"Continue" charges the card. No warning, no review step',
    why: 'People expect one more step, not a charge. Nobody should pay by surprise.',
    evidence: `<span class="shop-pay">Continue</span>${SNIPPETS.ordered}`,
    report: { n: 2, title: 'Continue charges instantly', actual: 'Continue charges €30 at once', expected: 'Review step first, then a Pay button', fix: 'Make Continue open the review step; charge only after Pay.', check: ['Orders on Continue', '2', '0'], file: '02-continue-charges-instantly.png', zoom: [0.2, 0.59] },
    steps: ['.shop-pay'],
  },
];

// What the AI found in the run, and the verdicts where I overruled it.
const AI_FOUND = BUGS.filter((bug) => bug.ai !== 'missed').length;
const OVERRULED = BUGS.filter((bug) => bug.ai === 'blocker' && bug.mine !== 'blocker');

const MESSAGES = [
  { id: 'technical',
    text: 'Release blocked. The order request fires twice per click (IDs 1041, 1042), total resolves to (qty + 1) * unitPrice for qty > 1, and the CTA has no confirm state. 7 more defects of lower severity, see the log.',
    feedback: 'All true. But the PM now has to ask what it means for customers, and the client is waiting on the other line.' },
  { id: 'clear',
    text: 'I would not ship at five. Three problems cost customers money: one click sends two orders, two ducks cost as much as three, and "Continue" charges the card without a review. If the fixes come tonight, I\'ll retest and we ship tonight. If not, on Monday. The rest can wait, but let\'s hide the false -50% today.',
    feedback: 'I would send this one. Decision first, then the reason, then the options. The PM can forward it as it is.' },
  { id: 'panic',
    text: 'DO NOT RELEASE!!! Checkout is completely broken, there are bugs everywhere. I said we needed more time for testing!',
    feedback: 'The decision is right, but the PM has nothing to work with. How bad is it? What happens next?' },
];

// ---------- About me. Real numbers and stories from my work, without the names of clients. ----------

// The start page: fast, not fooled, on time. A few big words, a text of at most 75 characters and a small drawing.
const WORK = [
  ['6.5 min', "is the usual time from a ticket to my AI's first report. Then I&nbsp;check&nbsp;it.",
    '<circle cx="24" cy="27" r="17"/><path d="M24 17v10l7 5M19 4h10M24 4v6"/>'],
  ['11 of 27', 'repaired links opened, but led to the wrong page. I&nbsp;test what people get.',
    '<path d="m20 28 8-8M17 21l-5 5a8.5 8.5 0 0 0 12 12l5-5M31 27l5-5a8.5 8.5 0 0 0-12-12l-5 5M37 33l7 7M44 33l-7 7"/>'],
  ['0 days late', 'with the relaunch of a 5,270-page site. I&nbsp;told the PM what to fix first.',
    '<path d="M8 11h32v31H8zM8 20h32M16 6v9M32 6v9M17 31l5 5 9-9"/>'],
];

const WITH_AI = [
  ['6.5 minutes', "from a ticket to my AI's first report. Median of 36 checks in one month. Then I check it."],
  ['2.5 hours', 'for a huge annual report against its design, my own check included. By hand, I estimate at least five days.'],
  ['66 open bugs', 'on one site. The AI ranked them, I picked what every visitor meets. The top one was fixed within a day.'],
];

const CAUGHT = [
  'It tested four tablet sizes. <b>I asked about the gap between them.</b> That is where the page broke the worst.',
  'It reported two design bugs. <b>I had it compare the other banners.</b> Both were false.',
  'I tested a chatbot too. Five times it said it had changed something. <b>I checked. It had not.</b>',
];

// Who did it: the AI or me.
const FRIDAY = [
  ['5:36 PM', 'The new site is live.', ''],
  ['5:57 PM', 'Three AI agents check that day\'s fixes again on the live site.', 'ai'],
  ['6:17 PM', 'They report one difference. I check it: changed content, not a bug.', 'me'],
  ['7:04 PM', 'I confirm that all of that day\'s fixes are live.', 'me'],
];

// The visitor just got a class. This is my character sheet.
const BUILD = [
  ['Special move', 'Bug reports in two versions, one for the developer and one for the PM. The first gets the bug fixed, the second gets it prioritized.'],
  ['Gear', 'My own AI workflow in Claude Code, connected to Jira, Confluence and Chrome. It lets me cover whole sites instead of samples and pick up new tools fast.'],
  ['Main quest', 'AI-driven QA. Next level: QA lead, shaping how a team tests with AI. I have already onboarded new QAs.'],
  ['Core stats', 'Communication, ownership and good judgment. To me, that is the most valuable stack right now.'],
  ['Side quest', 'PM, if the chance comes. On my last two projects I helped the PM with the status sheet and the dailies.'],
  ['Off duty', 'Dota, Catan, darts and fishing.'],
];

// The loop from ai-run/setup.md in short. The marked steps are mine.
const LOOP = [['Test'], ['Compare'], ['Prove'], ['I decide', true], ['Write'], ['I approve', true], ['Retest'], ['Learn']];

// share: what the visitor sends to others. # is the number of bugs they found.
const CLASSES = {
  captain: { name: 'The Release Captain', line: 'You know what matters and you say it clearly. People sleep well when you are on the release.', cheer: 'Smooth sailing until Monday.',
    share: 'I held back a launch on a Friday, and nobody got charged twice.' },
  magnet: { name: 'The Bug Magnet', line: 'Bugs come to you. Developers see your name in the inbox and take a deep breath.', cheer: 'I think I just stepped on another one.',
    share: 'I went shopping for a rubber duck and came back with # bugs.' },
  gatekeeper: { name: 'The Gatekeeper', line: 'You know what must be fixed tonight and what can wait. That saves more releases than speed does.', cheer: 'You shall not ship!',
    share: 'A duck shop wanted to go live on a Friday at five. Not on my watch.' },
  diplomat: { name: 'The Diplomat', line: 'Not every bug was on your radar, but everyone knows what is going on and nobody is shouting.', cheer: 'As per my last quack.',
    share: 'I stopped a release and nobody shouted at me.' },
  logfile: { name: 'The Log File', line: 'Every detail is in there. Someone just has to read all of it.', cheer: 'See attachment, page 47.',
    share: 'I stopped a release with a message nobody will read to the end.' },
  alarm: { name: 'The Fire Alarm', line: 'Everything is on fire. Sometimes it really is, but by now nobody can tell.', cheer: 'FIRE! Or maybe just a typo.',
    share: 'I stopped a release IN CAPITAL LETTERS.' },
  delegator: { name: 'The Delegator', line: 'You know who to hand the work to. Good managers hire for exactly that.', cheer: 'Someone should look into that.',
    share: 'Someone else sorted the bugs. I just pressed the big red button.' },
  optimist: { name: 'The Optimist', line: 'You took the chance. Most teams only do that once. My job is to say wait.', cheer: 'What could possibly go wrong?',
    share: `I shipped a duck shop on a Friday. With ${BUGS.length} bugs in it.` },
};

// What the duck on the result card says, click after click. The first line comes from the class.
const QUACKS = [
  (cheer) => `Quack! ${cheer}`,
  () => 'Quack! Still works. Were you hoping for a bug?',
  () => 'Quack! Third time on the same button. You are definitely QA.',
  () => 'Quack!',
];
