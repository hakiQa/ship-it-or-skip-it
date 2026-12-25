// The world around the game: the clock in the header, the evening sky, and the duck that hops across the roofs.

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Skyline ----------

// [x, width, height] of every building, far row first. Windows light up as the evening goes on.
const BUILDINGS = {
  far: [[0, 110, 120], [120, 80, 160], [210, 130, 105], [420, 90, 175], [520, 120, 130], [700, 100, 165], [880, 130, 120], [1020, 80, 185], [1180, 120, 140], [1330, 90, 170], [1440, 160, 115]],
  near: [[40, 130, 90], [190, 100, 135], [310, 150, 75], [480, 110, 118], [610, 170, 84], [800, 120, 140], [940, 160, 70], [1120, 110, 125], [1250, 170, 92], [1440, 120, 132]],
};
const CITY = { width: 1600, height: 240 };

function skyline() {
  const windows = ([x, width, height], building) => {
    let cells = '';
    for (let row = 0; row * 22 < height - 34; row += 1) {
      for (let column = 0; column * 20 < width - 26; column += 1) {
        const lit = (building * 7 + row * 5 + column * 3) % 11;
        if (lit < 6) cells += `<rect class="w${lit}" x="${x + 13 + column * 20}" y="${CITY.height - height + 14 + row * 22}" width="9" height="12"/>`;
      }
    }
    return cells;
  };
  const block = ([x, width, height]) => `<rect x="${x}" y="${CITY.height - height}" width="${width}" height="${height}"/>`;
  return `
  <div class="city"><svg viewBox="0 0 ${CITY.width} ${CITY.height}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <circle class="sun" cx="1045" cy="100" r="54"/>
    <g class="far">${BUILDINGS.far.map(block).join('')}</g>
    <g class="near">${BUILDINGS.near.map(block).join('')}</g>
    <g class="windows">${BUILDINGS.near.map(windows).join('')}</g>
  </svg></div>
  <svg class="roof-duck" viewBox="0 0 240 190" aria-hidden="true"><g>
    <path d="M28 108c-6 48 28 84 88 84 58 0 92-30 92-72 0-14-5-25-12-33-12 14-30 21-49 17-10-2-20-5-31-5-34 0-54 26-88 9z" fill="#ffcf24"/>
    <circle cx="150" cy="62" r="46" fill="#ffcf24"/><path d="M190 54c16-4 33-1 42 7-6 13-24 19-42 15-6-6-6-16 0-22z" fill="#ff7a1a"/><circle cx="164" cy="50" r="9" fill="#0b1250"/>
    <path class="flap" d="M60 126c8 34 66 44 90 0-20 8-38 6-52-8-10 10-24 12-38 8z" fill="#f2b200"/>
  </g></svg>`;
}

// ---------- The duck on the roofs: one hop to the right for every report ----------

const LAST_STOP = 10;
const smallScreen = matchMedia('(max-width: 760px)');
const duckSize = () => (smallScreen.matches ? { width: 52, height: 41 } : { width: 70, height: 55 });
const ground = document.querySelector('.skyline');
ground.insertAdjacentHTML('afterbegin', skyline()); // The link to my page is already in there.
const city = ground.querySelector('.city svg');
const roofDuck = ground.querySelector('.roof-duck');
let duckStop = 0;

// The spot for a stop, in pixels of the city: evenly spread over the part this screen shows, then moved to the nearest roof.
function roofSpot(stop) {
  const scale = Math.max(city.clientWidth / CITY.width, city.clientHeight / CITY.height);
  const half = city.clientWidth / scale / 2;
  const target = CITY.width / 2 + (half - 42) * ((2 * stop) / LAST_STOP - 1);
  const spots = BUILDINGS.near.map(([x, width, height]) => ({
    x: Math.min(Math.max(target, x + 20), x + width - 20),
    y: CITY.height - height,
  }));
  const spot = spots.reduce((best, next) => (Math.abs(next.x - target) < Math.abs(best.x - target) ? next : best));
  const { width } = duckSize();
  const x = (spot.x - CITY.width / 2 + half) * scale - width / 2;
  return {
    x: Math.min(Math.max(0, x), city.clientWidth - width), // Never past the edge of the screen.
    y: spot.y * scale,
  };
}

const place = ({ x, y }) => `translate(${x}px, ${y}px)`;

// Puts the duck on its roof. When there is little room under the text, first the empty sky is cut,
// and then the city moves up until the roof with the duck is in sight.
function standOn() {
  const spot = roofSpot(duckStop);
  const room = ground.clientHeight;
  const shift = Math.min(0, Math.max(-42, room - CITY.height), room - 14 - spot.y);
  const feet = { x: spot.x, y: shift + spot.y - duckSize().height };
  city.style.marginTop = `${shift}px`;
  roofDuck.style.transform = place(feet);
  roofDuck.style.display = room < 26 ? 'none' : '';
  return feet;
}

function hop(from, to, duration = 620) {
  const jump = Math.abs(from.y - to.y) / 2 + 40;
  const face = to.x < from.x ? -1 : 1; // It looks where it goes.
  roofDuck.animate(Array.from({ length: 13 }, (_, index) => {
    const t = index / 12;
    return {
      transform: place({
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t - 4 * jump * t * (1 - t),
      }),
    };
  }), { duration });
  roofDuck.firstElementChild.animate([
    { transform: `scale(${face * 1.14}, .8)` },
    { transform: `scale(${face * 0.92}, 1.1)`, offset: 0.25 },
    { transform: `scale(${face}, 1)`, offset: 0.8 },
    { transform: `scale(${face * 1.16}, .8)`, offset: 0.92 },
    { transform: `scale(${face}, 1)` },
  ], { duration: duration + 60 });
}

// A long way, for example from the last roof back to the first one: the duck turns, flies over the city and lands.
function fly(from, to, duration) {
  const face = to.x < from.x ? -1 : 1;
  const flaps = Math.round(duration / 260);
  const lift = Math.min(42, Math.max(12, from.y, to.y)); // Not into the text above the city.
  roofDuck.animate(Array.from({ length: 49 }, (_, index) => {
    const t = index / 48;
    const way = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; // Speeds up, then slows down.
    const height = lift * Math.sin(Math.PI * t) ** 0.7 + 4 * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * flaps * t);
    return { transform: place({ x: from.x + (to.x - from.x) * way, y: from.y + (to.y - from.y) * way - height }) };
  }), { duration });
  roofDuck.firstElementChild.animate([
    { transform: 'scale(1, 1) rotate(0deg)' },
    { transform: `scale(${face * 1.14}, .8) rotate(0deg)`, offset: 0.05 },
    { transform: `scale(${face}, 1) rotate(-12deg)`, offset: 0.16 },
    { transform: `scale(${face}, 1) rotate(0deg)`, offset: 0.55 },
    { transform: `scale(${face}, 1) rotate(8deg)`, offset: 0.88 },
    { transform: `scale(${face * 1.16}, .8) rotate(0deg)`, offset: 0.96 },
    { transform: 'scale(1, 1) rotate(0deg)' },
  ], { duration: duration + 120 });
  roofDuck.querySelector('.flap').animate({ transform: ['scaleY(1)', 'scaleY(-.9)', 'scaleY(1)'] }, { duration: duration / flaps, iterations: flaps });
}

// Answers how long the duck is on its way.
function moveRoofDuck(stop, duration = 620) {
  roofDuck.getAnimations({ subtree: true }).forEach((move) => move.cancel());
  const from = standOn();
  const stops = Math.abs(stop - duckStop);
  duckStop = stop;
  const to = standOn();
  if (!stops || calm.matches) return 0;
  if (stops <= 3) {
    hop(from, to, duration);
    return duration;
  }
  const flight = 1100 + Math.abs(to.x - from.x) * 1.1;
  fly(from, to, flight);
  return flight;
}

// The roofs move when the window or the text above them changes.
const keepUp = new ResizeObserver(standOn);
keepUp.observe(ground);
keepUp.observe(document.querySelector('#app'));
roofDuck.onclick = () => {
  quack();
  const feet = standOn();
  if (!calm.matches) hop(feet, feet);
};

// ---------- Clock: the colored part of the dial is the time left until the release ----------

// Friday is given in minutes after 4 PM, and the release is at 60. The other days have fixed times.
const RELEASE = 60;
const OTHER_DAYS = {
  sat: { label: 'Saturday, 9:12 AM', hour: 9, minute: 12 },
};
const clock = document.querySelector('#clock');
let shownMinute = null;
let running;

function writeTime(minute) {
  shownMinute = minute;
  const time = minute < 60 ? `4:${String(minute).padStart(2, '0')}` : '5:00';
  clock.querySelector('b').innerHTML = `<span class="more">Friday, </span>${time} PM`;
  clock.querySelector('small').innerHTML = minute < RELEASE ? `${RELEASE - minute} min<span class="more"> to release</span><span class="less"> left</span>` : 'Time is up';
}

function setTime(time) {
  const day = OTHER_DAYS[time];
  const left = RELEASE - time;
  const stages = [[20, 'day'], [10, 'early'], [3, 'sunset'], [0, 'late']];
  document.body.dataset.stage = day ? time : (stages.find(([limit]) => left > limit)?.[1] ?? 'night');
  document.body.style.setProperty('--sun', `${day ? 20 : (time - 25) * 3.2 + (left ? 0 : 90)}px`);
  clock.style.setProperty('--hour', day ? day.hour : 4);
  clock.style.setProperty('--minute', day ? day.minute : time);
  clearInterval(running);

  if (day) {
    shownMinute = null;
    clock.querySelector('b').innerHTML = day.label.replace(/^(\w{3})(\w+), /, '$1<span class="more">$2,</span> ');
    clock.querySelector('small').textContent = '';
    return;
  }
  if (shownMinute === null || shownMinute === time || calm.matches) return writeTime(time);

  // The digits run to the new time together with the hand.
  clock.classList.remove('tick');
  void clock.offsetWidth;
  clock.classList.add('tick');
  const direction = Math.sign(time - shownMinute);
  const pace = Math.min(260, 800 / Math.abs(time - shownMinute));
  running = setInterval(() => {
    writeTime(shownMinute + direction);
    if (shownMinute === time) clearInterval(running);
  }, pace);
}
