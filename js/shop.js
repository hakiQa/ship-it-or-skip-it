// The fake product page. Used inside the game and on its own in shop.html.
// Elements with data-spot can be reported by the player.

const UNIT_PRICE = 30;
const MAX_QTY = 9;
const DUCK_COLORS = { yellow: '#ffcf24', blue: '#3b82f6', green: '#3fae5a' };

const DUCK_SVG = `
<svg viewBox="0 0 240 210" role="img" aria-label="Rubber duck">
  <ellipse cx="118" cy="196" rx="86" ry="9" fill="#0b1250" opacity=".12"/>
  <path class="duck-body" d="M28 108c-6 48 28 84 88 84 58 0 92-30 92-72 0-14-5-25-12-33-12 14-30 21-49 17-10-2-20-5-31-5-34 0-54 26-88 9z"/>
  <circle class="duck-body" cx="150" cy="62" r="46"/>
  <path d="M190 54c16-4 33-1 42 7-6 13-24 19-42 15-6-6-6-16 0-22z" fill="#ff7a1a"/>
  <circle cx="164" cy="50" r="8" fill="#0b1250"/>
  <circle cx="167" cy="47" r="2.6" fill="#fff"/>
  <path d="M66 132c14 26 52 30 72 6" fill="none" stroke="#0b1250" stroke-opacity=".28" stroke-width="7" stroke-linecap="round"/>
</svg>`;

// Everything the duck can do. Nobody got around to the quack.
const duck = {};

function euro(value) {
  return (value < 0 ? '-' : '') + '€' + Math.abs(value);
}

function createShop(root, { fixed = false, onTrigger = () => {}, onRequest = () => {} } = {}) {
  const state = { fixed, qty: 1, color: 'yellow', review: false, order: null, failed: false };
  let nextOrder = 1041;

  root.innerHTML = `
  <div class="shop">
    <div class="shop-top"><b>Duck &amp; Cover</b><span>Desk companions for people who debug</span></div>
    <div class="shop-main">
      <div class="shop-photo" data-spot="color">
        ${DUCK_SVG}
        <button type="button" class="quack" data-spot="quack">Hear it quack</button>
        <b class="quack-bubble" hidden>Quack!</b>
      </div>
      <div class="shop-info">
        <h3>Quackmaster 3000</h3>
        <div class="shop-rating" data-spot="stars">
          <span class="stars" aria-hidden="true">★★★★★<i>★★★★★</i></span>
          <span>4.8 out of 5 (126 reviews)</span>
        </div>
        <p>Explain your code to the duck. The duck listens, never interrupts and never says "works on my machine".</p>
        <div class="shop-price" data-spot="discount">
          <strong>€30</strong><s>€40</s><span class="badge"></span>
        </div>
        <div class="shop-row shop-color" data-spot="color">
          <span class="shop-label">Color: <b class="color-name"></b></span>
          <span class="swatches">
            <button type="button" data-color="yellow" aria-label="Yellow" style="--c:#ffcf24"></button>
            <button type="button" data-color="blue" aria-label="Blue" style="--c:#3b82f6"></button>
          </span>
        </div>
        <div class="shop-row" data-spot="pink">
          <span class="shop-label">Pink: sold out, back in spring</span>
          <span class="swatches"><button type="button" class="sold-out" aria-disabled="true" aria-label="Pink, sold out" style="--c:#f9a8d4"></button></span>
        </div>
        <div class="shop-row" data-spot="qty">
          <span class="shop-label">Quantity <small>(max ${MAX_QTY})</small></span>
          <span class="stepper">
            <button type="button" data-step="-1" aria-label="Fewer">-</button>
            <output></output>
            <button type="button" data-step="1" aria-label="More">+</button>
          </span>
        </div>
        <div class="shop-row shop-total" data-spot="total"><span>Total</span><strong></strong></div>
        <p class="shop-failed" hidden>We could not confirm your order. Please try again in a minute.</p>
        <button type="button" class="shop-pay" data-spot="pay">Continue</button>
        <div class="shop-review" data-spot="pay" hidden>
          <p></p><button type="button" class="shop-confirm"></button><button type="button" class="link">Back</button>
        </div>
        <div class="shop-ordered" data-spot="pay" hidden>
          <p></p><button type="button" class="link">Order another duck</button>
        </div>
        <div class="shop-delivery" data-spot="delivery"><p>Free delivery on every order. Usually arrives in 2 to 4 working days.</p></div>
      </div>
    </div>
  </div>`;

  const $ = (selector) => root.querySelector(selector);

  function total() {
    const billed = !state.fixed && state.qty > 1 ? state.qty + 1 : state.qty;
    return billed * UNIT_PRICE;
  }

  // GitHub Pages has no server code, so the "order API" is a JSON file. The request is real.
  function sendOrder() {
    const order = { id: nextOrder, color: state.color, quantity: state.qty, total: total() };
    nextOrder += 1;
    const response = fetch(`api/order.json?${new URLSearchParams(order)}`, { cache: 'no-store', signal: AbortSignal.timeout?.(10000) });
    onRequest(order, response);
    // "Placed" shows only after the server says yes. An answer to an order that is not on the page any more changes nothing.
    response.then((reply) => reply.ok, () => false).then((ok) => {
      if (state.order !== order) return;
      if (ok) order.paid = true;
      else Object.assign(state, { order: null, review: false, failed: true });
      render();
    });
    return order;
  }

  function render() {
    const shown = state.color === 'blue' && !state.fixed ? 'green' : state.color;
    const ordered = state.order !== null;
    root.classList.toggle('is-fixed', state.fixed);
    $('.shop').style.setProperty('--duck', DUCK_COLORS[shown]);
    $('.badge').textContent = state.fixed ? '-25%' : '-50%';
    $('.color-name').textContent = state.color === 'blue' ? 'Blue' : 'Yellow';
    root.querySelectorAll('[data-color]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.color === state.color);
      button.setAttribute('aria-disabled', state.fixed && ordered);
    });
    $('.stepper output').textContent = state.qty;
    $('[data-step="-1"]').setAttribute('aria-disabled', ordered || (state.fixed && state.qty <= 1));
    $('[data-step="1"]').setAttribute('aria-disabled', ordered || state.qty >= MAX_QTY);
    $('.shop-total strong').textContent = euro(total());
    $('.shop-pay').setAttribute('aria-disabled', state.qty < 1);
    $('.shop-pay').hidden = ordered || state.review;
    $('.shop-review').hidden = ordered || !state.review;
    $('.shop-failed').hidden = !state.failed;
    $('.shop-review p').textContent = `${state.qty} x ${state.color} duck to your home address. Card ending 4242.`;
    $('.shop-confirm').textContent = `Pay ${euro(total())}`;
    $('.shop-ordered').hidden = !ordered;
    $('.shop-ordered p').textContent = state.order?.paid ? `Order ${state.order.id} placed. ${euro(total())} charged to your saved card.` : 'Placing your order...';
    $('.shop-ordered button').setAttribute('aria-disabled', !state.order?.paid);
  }

  root.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    state.failed = false;

    if (button.classList.contains('quack')) {
      onTrigger('quack');
      if (!state.fixed) duck.quack();
      quack();
      $('.quack-bubble').hidden = false;
      setTimeout(() => { $('.quack-bubble').hidden = true; }, 1200);
    } else if (button.dataset.color) {
      if (state.order !== null) onTrigger('locked');
      state.color = button.dataset.color;
      if (state.color === 'blue') onTrigger('color');
    } else if (button.dataset.step) {
      state.qty = Math.max(-9, state.qty + Number(button.dataset.step));
      if (state.qty < 1) onTrigger('qty');
      if (state.qty > 1) onTrigger('total');
    } else if (button.classList.contains('shop-pay') && state.fixed) {
      state.review = true;
    } else if (button.classList.contains('shop-pay')) {
      // The planted bug: the order goes out twice, and the page shows only the first one.
      state.order = sendOrder();
      sendOrder();
      onTrigger('pay');
    } else if (button.classList.contains('shop-confirm')) {
      state.order = sendOrder();
    } else if (state.order === null) {
      state.review = false; // Back from the review.
    } else {
      Object.assign(state, { qty: 1, review: false, order: null }); // Order another duck.
    }
    render();
  };

  render();
  return {
    // Same as loading the page again.
    reload() {
      Object.assign(state, { qty: 1, color: 'yellow', review: false, order: null, failed: false });
      nextOrder = 1041;
      render();
    },
    setFixed(value) {
      Object.assign(state, { fixed: value, qty: value ? Math.max(1, state.qty) : state.qty });
      render();
    },
  };
}
