// Mobile view: the same game, on the same step, inside a phone. An iframe with the exact screen size of the device,
// which is also how I check responsive pages at work.

// The newest models at the end of 2026.
const DEVICES = {
  galaxy: { name: 'Galaxy S26', width: 360, height: 780 },
  iphone: { name: 'iPhone 18 Pro', width: 402, height: 874 },
};

// Set while the phone is open. It runs when the browser goes back past the step that opened the phone.
let closeDevice = null;

function openDevice(onClose) {
  history.pushState({ ...history.state, depth: (history.state?.depth || 0) + 1 }, '');
  const view = document.createElement('div');
  view.className = 'device-view';
  view.innerHTML = `
    <div class="device-text">
      <h2>Same game, on a phone</h2>
      <p>You are on the same step, so just keep playing. Drag to scroll, like with a finger.</p>
      <p>I test pages the same way: desktop and phone by default, tablet when the task needs it.</p>
      <div class="device-picks" role="group" aria-label="Phone">${Object.entries(DEVICES).map(([id, device]) => `<button type="button" data-device="${id}">${device.name}<small>${device.width} x ${device.height}</small></button>`).join('')}</div>
      <button type="button" class="primary" id="desktop">Back to desktop</button>
    </div>
    <div class="device-stage">
      <div class="device">
        <p class="device-status"><b></b><i></i></p>
        <p class="device-address">${location.host}${location.pathname}</p>
        <div class="device-screen">
          <iframe title="The game on a phone" src="${location.href}"></iframe>
          <div class="device-touch"></div>
        </div>
      </div>
    </div>`;
  document.body.append(view);
  document.body.classList.add('on-device');
  // The keyboard stays in this view too.
  const behind = [...document.body.children].filter((element) => element !== view);
  behind.forEach((element) => { element.inert = true; });

  const phone = view.querySelector('.device');
  const page = view.querySelector('iframe');
  let device = DEVICES.galaxy;
  page.onload = () => {
    simulateTouch(page, view.querySelector('.device-touch'));
    // The keyboard is usually inside the phone, where Esc first closes the window that is open there.
    page.contentWindow.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !page.contentDocument.querySelector('dialog[open]')) backToDesktop();
    });
  };

  // The phone keeps its real pixels and is only scaled down when the window is lower than the phone.
  function fit() {
    const frame = 22;
    phone.style.width = `${device.width + frame}px`;
    phone.style.height = `${device.height + frame}px`;
    const scale = Math.min(1, (view.clientHeight - 32) / (device.height + frame));
    phone.style.transform = `scale(${scale})`;
    phone.parentNode.style.width = `${(device.width + frame) * scale}px`;
    phone.parentNode.style.height = `${(device.height + frame) * scale}px`;
  }

  function pick(id) {
    device = DEVICES[id];
    phone.classList.toggle('iphone', id === 'iphone');
    view.querySelectorAll('[data-device]').forEach((button) => button.setAttribute('aria-pressed', button.dataset.device === id));
    fit();
  }

  // The clock on the phone shows the time from the game.
  const ticking = setInterval(() => {
    const time = page.contentDocument?.querySelector('.time b')?.textContent.match(/\d+:\d+/)?.[0];
    if (time) view.querySelector('.device-status b').textContent = time;
  }, 200);

  // The screen the phone is on. Before the phone has loaded, that is still the one on the desktop.
  function step() {
    const from = page.contentWindow.location.href === 'about:blank' ? window : page.contentWindow;
    return { hash: from.location.hash, ...from.history.state };
  }

  let last = null;
  const close = () => {
    const { hash, card } = last || step();
    closeDevice = null;
    clearInterval(ticking);
    window.removeEventListener('resize', fit);
    view.remove();
    behind.forEach((element) => { element.inert = false; });
    document.body.classList.remove('on-device');
    onClose(hash, card);
  };
  closeDevice = close;

  // The steps made on the phone are steps in this browser too. Leaving takes them all back at once,
  // so the browser's Back works on the first press afterwards.
  function backToDesktop() {
    if (last) return;
    last = step();
    const made = page.contentWindow.location.href === 'about:blank' ? 0 : (last.depth || 0) + (last.dialog ? 1 : 0);
    history.go(-1 - made);
    setTimeout(() => { if (closeDevice === close) close(); }, 500); // In case a browser counts the steps differently.
  }

  view.onclick = (event) => {
    const id = event.target.closest('[data-device]')?.dataset.device;
    if (id) pick(id);
    if (event.target.closest('#desktop')) backToDesktop();
  };
  document.onkeydown = (event) => { if (event.key === 'Escape') backToDesktop(); };
  window.addEventListener('resize', fit);
  pick('galaxy');
}
