// The page inside the phone behaves like on a real phone when it is used with a mouse: a touch dot instead of the
// pointer, no selecting of text, and press and drag to scroll.
// The layer lies exactly over the frame, so the dot is above everything, also above the dialogs of the page.

const TAP = 6; // A press that moves more than this many pixels scrolls and does not click.

function simulateTouch(frame, layer) {
  const win = frame.contentWindow;
  const page = frame.contentDocument;
  const listen = (type, handler) => win.addEventListener(type, handler, { capture: true, passive: type === 'wheel' });

  page.documentElement.classList.add('as-phone');
  // A phone has no hover, so the block with the hover styles is switched off, only in this document.
  [...page.styleSheets].flatMap((sheet) => [...sheet.cssRules])
    .filter((rule) => rule.media?.mediaText === '(hover: hover)')
    .forEach((rule) => { rule.media.mediaText = 'not all'; });

  const dot = document.createElement('i');
  dot.hidden = true;
  layer.replaceChildren(dot);
  function showDot({ clientX: x, clientY: y }, pressed) {
    dot.hidden = x < 0 || y < 0 || x >= win.innerWidth || y >= win.innerHeight;
    dot.classList.toggle('pressed', pressed);
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
  }

  // Everything a finger could scroll, from the pressed element up to the whole page.
  function scrollers(from) {
    const list = [];
    for (let element = from; element; element = element.parentElement) {
      const css = win.getComputedStyle(element);
      const can = (axis, size) => element[`scroll${size}`] > element[`client${size}`]
        && (element === page.documentElement ? axis === 'Y' : /auto|scroll/.test(css[`overflow${axis}`]));
      const [x, y] = [can('X', 'Width'), can('Y', 'Height')];
      if (x || y) list.push({ element, x, y, last: css.overscrollBehaviorY === 'contain' });
    }
    return list;
  }

  // Scrolls by (dx, dy): the nearest element first, and what it cannot take goes to the next one.
  // The phone can be scaled down, so parts of a pixel wait for the next call. Answers whether something moved.
  function mover(list) {
    const rest = { x: 0, y: 0 };
    return (dx, dy) => {
      rest.x += dx;
      rest.y += dy;
      let asked = false;
      let moved = false;
      for (const [axis, side, position] of [['x', 'left', 'scrollLeft'], ['y', 'top', 'scrollTop']]) {
        let left = Math.round(rest[axis]);
        rest[axis] -= left;
        if (left) asked = true;
        for (const item of list) {
          if (!left || !item[axis]) continue;
          const before = item.element[position];
          item.element.scrollBy({ [side]: left, behavior: 'instant' });
          const done = item.element[position] - before;
          if (done) moved = true;
          left = item.last || Math.abs(left - done) < 1 ? 0 : left - done;
        }
      }
      return moved || !asked; // Less than a pixel is not the end of the way.
    };
  }

  let press = null;
  let swallow = false; // The next click belongs to a drag, not to a tap.
  let glide = 0;
  let speed = 0; // Of the glide, in pixels per millisecond.

  // After letting go the page glides on and slows down, at the pace of iOS.
  function fling(move, vx, vy) {
    let last = win.performance.now();
    const step = (now) => {
      const time = Math.max(0, now - last);
      last = now;
      vx *= 0.998 ** time;
      vy *= 0.998 ** time;
      speed = Math.hypot(vx, vy);
      glide = speed > 0.02 && move(vx * time, vy * time) ? win.requestAnimationFrame(step) : 0;
    };
    glide = win.requestAnimationFrame(step);
  }

  function stopGlide() {
    const moving = glide !== 0 && speed > 0.1;
    win.cancelAnimationFrame(glide);
    glide = 0;
    return moving;
  }

  function release(event) {
    if (!press) return;
    const { move, lock, trail } = press;
    press = null;
    showDot(event, false);
    setTimeout(() => { swallow = false; }); // The click comes right after pointerup, so before this.
    const [time, x, y] = trail.find(([at]) => event.timeStamp - at < 100) || [];
    const span = event.timeStamp - time;
    const pace = (way) => Math.max(-4, Math.min(4, way / span));
    if (move && span > 0) fling(move, lock === 'y' ? 0 : pace(x - event.clientX), lock === 'x' ? 0 : pace(y - event.clientY));
  }

  listen('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return; // A real finger needs no help.
    swallow = stopGlide(); // The touch that stops a glide does not press what is under it.
    press = { x: event.clientX, y: event.clientY, target: event.target, trail: [[event.timeStamp, event.clientX, event.clientY]] };
    showDot(event, true);
  });

  listen('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    if (press && !(event.buttons & 1)) release(event); // The button went up where this page could not see it.
    showDot(event, press !== null);
    if (!press) return;
    const { clientX: x, clientY: y, timeStamp } = event;
    const [dx, dy] = [press.x - x, press.y - y];
    if (!press.move) {
      if (Math.hypot(dx, dy) <= TAP) return;
      const list = scrollers(press.target);
      // One direction per drag, unless the thing under the finger scrolls both ways, like a zoomed picture.
      press.lock = list[0]?.x && list[0].y ? '' : Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      press.move = mover(list);
      swallow = true;
      page.documentElement.setPointerCapture(event.pointerId);
    }
    press.move(press.lock === 'y' ? 0 : dx, press.lock === 'x' ? 0 : dy);
    Object.assign(press, { x, y, trail: [...press.trail.filter(([at]) => timeStamp - at < 100), [timeStamp, x, y]] });
  });

  listen('pointerup', release);
  listen('pointercancel', release);
  listen('pointerout', (event) => { if (!event.relatedTarget && !press) dot.hidden = true; });
  listen('wheel', stopGlide);
  listen('dragstart', (event) => event.preventDefault());
  listen('click', (event) => {
    if (!swallow || !event.isTrusted) return; // The game itself also clicks, for example in the replay.
    event.preventDefault();
    event.stopImmediatePropagation();
  });
}
