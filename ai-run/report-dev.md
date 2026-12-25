# Duck & Cover shop, report for the developer

Bugs: 10 (1-10), questions: 1

DEV, `shop.html`. All items apply to desktop (1440x900) and mobile (390x800). Steps start from a fresh load.

Release blockers: 1, 2, 3. The rest can wait, but hide the badge in 5 today (legal risk).

Causes are judged from the outside (rendered page, network, console), without the source code. Snippets show the intent; function and variable names in them are placeholders.

## Release blockers

### 1. One click places two orders

- Selector: `button.shop-pay`
- Steps: open the Network tab, click Continue once.
- Actual: 2 requests to `/api/order.json` (id 1041 and 1042), both answer `"status": "paid"`; the page shows only 1041. Same with tap, Enter and Space.
- Expected: 1 click, 1 request, 1 order.
- Likely cause: the order is sent twice per click, for example by two click listeners on the button.
- Fix: keep one listener, ignore clicks while an order is in flight, and reject duplicates on the server.

```js
let sending = false;
async function placeOrder() {
  if (sending) return;
  sending = true;
  try { await sendOrder(); } finally { sending = false; }
}
```

- Verify: one click, double click and Enter each give exactly 1 request. Do this after fix 2, on the Pay button.

### 2. Continue charges the card without a review step

- Selectors: `button.shop-pay`, `div.shop-review[hidden]`, `button.shop-confirm`
- Steps: click Continue.
- Actual: the order is sent at once and the page says "€30 charged to your saved card". The review block with "Pay €30" and "Back" stays hidden.
- Expected: Continue shows the review block, only Pay sends the order.
- Likely cause: the Continue handler calls the order function instead of opening the review block.
- Fix:

```js
document.querySelector('.shop-pay').onclick = () => {
  document.querySelector('.shop-pay').hidden = true;
  document.querySelector('.shop-review').hidden = false;
};
document.querySelector('.shop-confirm').onclick = placeOrder;
```

- Verify: Continue gives 0 requests and shows the review with the right color, quantity and total; Back returns to the form; Pay gives 1 request.

### 3. Total is €30 too high from quantity 2 up

- Selector: `.shop-total strong`
- Steps: click "+" (`button[data-step="1"]`) once.
- Actual: quantity 2 shows €90, quantity 9 shows €300. The wrong value is also sent as `total=` and shown in the confirmation.
- Expected: quantity x €30, so €60 and €270.
- Likely cause: one extra unit is added when quantity is above 1.
- Fix:

```js
const total = quantity * 30;
```

- Verify: check 1, 2 and 9 (€30, €60, €270) on the page, on the Pay button, in the request and in the confirmation.

## Can wait

### 4. Blue option shows a green duck

- Selectors: `.shop[style*="--duck"]`, `button[data-color="blue"]`
- Steps: click the blue swatch and wait one second.
- Actual: `--duck` is `#3fae5a` (green); the swatch is `#3b82f6`.
- Expected: a blue duck, `#3b82f6`.
- Likely cause: wrong color value mapped to "blue".
- Fix:

```js
const duckColors = { yellow: '#ffcf24', blue: '#3b82f6' };
```

- Verify: select Blue, the computed fill of `.duck-body` is `rgb(59, 130, 246)`.

### 5. Discount badge says -50% (hide today)

- Selector: `.shop-price .badge`
- Steps: load the page.
- Actual: -50% next to €30, old price €40.
- Expected: -25%.
- Likely cause: the percentage is typed in by hand or calculated wrong.
- Fix today:

```css
.shop-price .badge { display: none; }
```

- Fix later: `Math.round((1 - 30 / 40) * 100)` gives 25.
- Verify: today the badge is not visible; after the proper fix it reads -25%.

### 6. Quantity goes to zero and below

- Selector: `button[data-step="-1"]`
- Steps: click "-" four times.
- Actual: quantity -3, total -€90. Continue is disabled, so no order is sent.
- Expected: quantity stops at 1, total €30.
- Likely cause: the lower limit is missing or wrong. Only the upper limit of 9 works.
- Fix:

```js
quantity = Math.min(9, Math.max(1, quantity + step));
minusButton.setAttribute('aria-disabled', quantity === 1);
```

- Verify: at 1, "-" looks disabled and neither value changes on click.

### 7. Rating stars do not match the score

- Selector: `.shop-rating .stars i`
- Steps: load the page.
- Actual: filled layer is 57px of 94px (3 stars) next to "4.8 out of 5".
- Expected: 4.8 stars filled, 96% of the width.
- Likely cause: fixed width of 60% that does not follow the score.
- Fix:

```css
.shop-rating .stars i { width: 96%; }
```

- Verify: four full stars and most of the fifth are filled.

### 8. "Hear it quack" does nothing

- Selectors: `button.quack`, `b.quack-bubble[hidden]`
- Steps: open the console, click "Hear it quack".
- Actual: no sound, `duck.quack is not a function` in the console.
- Expected: a quack sound (and likely the "Quack!" bubble), no error.
- Likely cause: the handler calls a method that does not exist on `duck`, for example after a rename.
- Fix:

```js
quackButton.onclick = () => { bubble.hidden = false; playQuack(); };
```

- Verify: sound is heard on a real device, the console stays empty, a second click works too.

### 9. Delivery line is cut off

- Selector: `.shop-delivery p`
- Steps: load the page.
- Actual: text is 460px wide in a 407px box at 1440 (ends "workir") and a 254px box at 390 (ends "Usually").
- Expected: the full sentence, ending "working days."
- Likely cause: `white-space: nowrap` with `overflow: hidden` (both are in the computed style).
- Fix:

```css
.shop-delivery p { white-space: normal; overflow: visible; }
```

- Verify: full sentence at 1440 and 390, `scrollWidth` equals `clientWidth`.

### 10. Color can be changed after the order

- Selector: `.shop-color button[data-color]`
- Steps: click Continue with Yellow, then click the blue swatch.
- Actual: the page shows "Color: Blue" and a changed duck next to the confirmation of a `color=yellow` order. Also possible while "Placing your order..." is shown.
- Expected: color locked from the order until "Order another duck".
- Likely cause: the lock after ordering covers the quantity buttons but not the swatches.
- Fix:

```js
document.querySelectorAll('.shop-color button')
  .forEach(b => b.setAttribute('aria-disabled', 'true'));
// The click handler must return early when aria-disabled is "true".
// Set it back to "false" on "Order another duck".
```

- Verify: swatch clicks do nothing during and after the order, and work again after "Order another duck".

## Question

The order is a GET request with `total` in the URL. Does the server recalculate the price? It should not trust this value, and creating an order should be a POST.
