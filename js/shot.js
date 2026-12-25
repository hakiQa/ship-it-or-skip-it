// The marked screenshot over the whole screen. First all of it, then a tap, the magnifier or a pinch zooms into it.

const CLOSE_UP = () => (narrow.matches ? 0.54 : 0.94); // How big a tap makes the picture, as a share of its real size.
const WIDEST = 2880; // More than that only blurs.

function openShot(items, start) {
  let index = start;
  const dialog = openDialog('shot', `
    <header><p></p><button type="button" class="x" data-close aria-label="Close">&times;</button></header>
    <div class="shot-stage"><img alt="" draggable="false"></div>
    <div class="shot-text"></div>
    <nav>
      <button type="button" class="ghost" data-turn="-1">Previous</button>
      <button type="button" class="primary" data-zoom></button>
      <button type="button" class="ghost" data-turn="1">Next</button>
    </nav>`);
  const find = (selector) => dialog.querySelector(selector);
  const stage = find('.shot-stage');
  const image = find('img');
  const zoomed = () => dialog.classList.contains('zoomed');
  const between = (low, value, high) => Math.max(low, Math.min(value, high));
  let fit = 0; // The width of the whole picture. A pinch goes from there to four times as much.

  // The spot is a point of the picture, from 0 to 1. It stays at (x, y) on the screen, as far as the edges of the picture allow.
  // Without x and y it goes to the middle.
  function resize(width, [across, down], x, y) {
    if (!zoomed()) fit = image.offsetWidth;
    const on = width > fit * 1.03; // Fingers rarely stop exactly at the whole picture.
    dialog.classList.toggle('zoomed', on);
    find('[data-zoom]').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M7.5 10.5h6${on ? '' : 'M10.5 7.5v6'}"/></svg>${on ? 'Fit' : 'Zoom'}`;
    image.removeAttribute('style');
    if (!on) return;
    image.style.width = `${width}px`;
    const frame = stage.getBoundingClientRect();
    const left = (x ?? frame.left + frame.width / 2) - frame.left - across * width;
    const top = (y ?? frame.top + frame.height / 2) - frame.top - down * image.offsetHeight;
    // The margin places a picture that is smaller than the stage, the scroll a bigger one.
    image.style.margin = `${between(0, top, Math.max(0, frame.height - image.offsetHeight))}px 0 0 ${between(0, left, Math.max(0, frame.width - width))}px`;
    stage.scrollTo({ left: -left, top: -top, behavior: 'instant' });
  }

  // ---------- Pinch: a trackpad, two fingers, or Safari on a Mac ----------

  let pinch = null; // The spot under the fingers and the width of the picture when they came down.

  function grab(x, y, more) {
    const box = image.getBoundingClientRect();
    if (!zoomed()) fit = box.width;
    pinch = { spot: [between(0, (x - box.left) / box.width, 1), between(0, (y - box.top) / box.height, 1)], width: box.width, ...more };
  }

  // Answers with the new width.
  function spread(scale, x, y) {
    const width = between(fit, pinch.width * scale, Math.min(fit * 4, WIDEST));
    resize(width, pinch.spot, x, y);
    return width;
  }
  const fingers = ({ touches: [a, b] }) => [Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2];

  const gestures = {
    // A trackpad pinch arrives as a wheel with Ctrl, in many small steps. The steps of a real wheel are big, so they are cut.
    wheel(event) {
      const { ctrlKey, clientX: x, clientY: y, deltaY, timeStamp } = event;
      if (!ctrlKey) return;
      event.preventDefault();
      if (!(timeStamp - pinch?.time < 300)) grab(x, y);
      pinch.width = spread(Math.exp(-between(-25, deltaY, 25) / 100), x, y);
      pinch.time = timeStamp;
    },
    touchstart(event) {
      if (event.touches.length !== 2) return;
      const [apart, x, y] = fingers(event);
      grab(x, y, { apart });
    },
    touchmove(event) {
      if (!pinch?.apart || event.touches.length !== 2) return;
      event.preventDefault();
      const [apart, x, y] = fingers(event);
      spread(apart / pinch.apart, x, y);
    },
    touchend(event) { if (!event.touches.length) pinch = null; },
    // iOS sends these next to the touches, and then the touches do the work.
    gesturestart(event) {
      event.preventDefault();
      if (!pinch?.apart) grab(event.clientX, event.clientY);
    },
    gesturechange(event) {
      event.preventDefault();
      if (pinch && !pinch.apart) spread(event.scale, event.clientX, event.clientY);
    },
  };
  Object.entries(gestures).forEach(([type, handler]) => dialog.addEventListener(type, handler, { passive: false }));

  // ---------- Pictures and buttons ----------

  function zoom(on, spot = items[index].report.zoom) {
    pinch = null;
    resize(on ? image.naturalWidth * CLOSE_UP() : 0, spot);
  }

  function show() {
    const { title, actual, expected, file } = items[index].report;
    image.src = SHOTS + file;
    find('header p').textContent = `Screenshot ${index + 1} of ${items.length}`;
    find('.shot-text').innerHTML = `<h3><b class="${items[index].ai === 'missed' ? 'ask' : ''}">${items[index].report.n}</b>${title}</h3><p class="actual">Actual: ${actual}</p><p class="expected">Expected: ${expected}</p>`;
    zoom(false);
  }

  const turn = (step) => { index = (index + step + items.length) % items.length; show(); };
  dialog.addEventListener('click', (event) => {
    const step = event.target.closest('[data-turn]')?.dataset.turn;
    if (step) turn(Number(step));
    if (event.target.closest('[data-zoom]')) zoom(!zoomed());
  });
  image.onclick = (event) => {
    const box = image.getBoundingClientRect();
    zoom(!zoomed(), [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height]);
  };
  dialog.onkeydown = (event) => {
    if (event.key === 'ArrowLeft') turn(-1);
    if (event.key === 'ArrowRight') turn(1);
  };
  // Esc first leaves the zoom, then the screenshot.
  dialog.addEventListener('cancel', (event) => {
    if (!zoomed()) return;
    event.preventDefault();
    zoom(false);
  });
  show();
}
