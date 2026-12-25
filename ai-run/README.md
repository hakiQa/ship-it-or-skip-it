# One test of this shop, from prompt to report

This is the test behind the AI replay in my game [Ship It or Skip It](https://hakiqa.github.io/ship-it-or-skip-it/). I planted 10 bugs in [a small shop page](https://hakiqa.github.io/ship-it-or-skip-it/shop.html). On December 25, 2026 my AI (Claude Code with Claude Sonnet 5.6) tested it in 260 seconds. It got the address of the page and a short message from me. It did not get the code or the list of bugs, and it was told not to look for them.

**It found 9 of the 10 bugs, missed one and reported one that does not exist.**

How I set it up: [how I work with AI, my skills, my rules and the prompt](setup.md)

## What I did with its report

It listed 11 bugs and wanted 6 of them fixed before the release.

- **I threw one of the six out.** It said that "Order another duck" works while an order is still being placed. A real click shows that the button is locked. Its script had waited until the order was done and clicked only then.
- **I dropped one more.** The order number starts at 1041 on every visit. True, but a demo has no server that could give out numbers.
- **I added the one it missed.** After an order the color can still be changed, so a yellow order can show "Blue".
- **I changed two calls.** The green "blue" duck and the wrong discount badge can wait. Nobody pays a wrong price because of them.
- **I sent the screenshots back once.** The labels covered the text of the page.

Then the AI marked all ten bugs, proposed a fix for each one and in 45 seconds wrote the same findings for two readers:

- [For the developer](report-dev.md): selectors, steps, likely cause, suggested fix, how to verify it
- [For the PM](report-pm.md): the recommendation, what a customer sees, what happens next. I reworded this one
- [The drafts](drafts/), exactly as the AI wrote them

## The final list

All of them on a desktop and on a phone screen.

**Stops the release**

1. Continue button - expected one order per click, actual two (1041 and 1042), and the page shows only the first
2. Continue button - expected a review step, actual one click charges the saved card
3. Total - expected €60 for two ducks, actual €90. Anyone buying two or more pays for one extra

**Can wait**

4. Color Blue - expected a blue duck, actual a green one (the AI wanted to stop the release)
5. Discount badge - expected -25% (€40 to €30), actual -50% (the AI wanted to stop the release). A false discount is a legal risk, so hide the badge today
6. Quantity - expected to stop at 1, actual goes below zero, -3 ducks cost -€90. Continue is blocked there
7. Rating stars - expected 4.8 of 5 filled, actual 3
8. "Hear it quack" - expected a quack, actual silence and `duck.quack is not a function` in the console
9. Delivery text - expected the full sentence, actual cut off (460 px of text, 407 px of room on desktop, 254 px on mobile)
10. Color after an order - expected locked, actual a yellow order can show "Blue" (the AI missed it)

## How the 260 seconds went

- 0:05 Loads my checklist for functional testing
- 0:10 Opens the page on a desktop and a phone screen, records the console and the network
- 0:13 Looks at both screenshots
- 0:20 Tries the quack button and the colors. Then its own script gets stuck
- 0:56 Fixes the script and runs it again
- 1:33 Tests the quantity, one click at a time, up to the maximum and below zero
- 1:42 Looks at the new screenshots
- 1:56 Orders two blue ducks on both screens
- 2:05 Watches the network during an order
- 2:21 Orders in 13 ways: tap, double click, Enter, zero ducks, a slow server, a server that is down
- 2:53 Measures the stars and the delivery text, lets one of the two orders fail
- 3:38 Its script says that "Order another duck" works before the order is done. This is the false one
- 3:47 Checks the blue duck again on both screens
- 4:20 Sends the report

## The marked screenshots

All from the desktop. The values from the phone are in the [report for the developer](report-dev.md).

<table>
<tr>
<td><a href="screenshots/01-order-sent-twice.png"><img width="400" alt="1. One click sends two orders" src="screenshots/01-order-sent-twice.png"></a></td>
<td><a href="screenshots/02-continue-charges-instantly.png"><img width="400" alt="2. No review step" src="screenshots/02-continue-charges-instantly.png"></a></td>
</tr>
<tr>
<td><a href="screenshots/03-total-30-too-high.png"><img width="400" alt="3. Wrong total for two ducks" src="screenshots/03-total-30-too-high.png"></a></td>
<td><a href="screenshots/04-blue-duck-shown-green.png"><img width="400" alt="4. Blue shows a green duck" src="screenshots/04-blue-duck-shown-green.png"></a></td>
</tr>
<tr>
<td><a href="screenshots/05-badge-says-50-percent.png"><img width="400" alt="5. Wrong discount badge" src="screenshots/05-badge-says-50-percent.png"></a></td>
<td><a href="screenshots/06-quantity-below-zero.png"><img width="400" alt="6. Quantity below zero" src="screenshots/06-quantity-below-zero.png"></a></td>
</tr>
<tr>
<td><a href="screenshots/07-stars-3-of-5.png"><img width="400" alt="7. Stars do not match the rating" src="screenshots/07-stars-3-of-5.png"></a></td>
<td><a href="screenshots/08-quack-button-dead.png"><img width="400" alt="8. The quack button is silent" src="screenshots/08-quack-button-dead.png"></a></td>
</tr>
<tr>
<td><a href="screenshots/09-delivery-text-cut-off.png"><img width="400" alt="9. Delivery text is cut off" src="screenshots/09-delivery-text-cut-off.png"></a></td>
<td><a href="screenshots/10-color-changes-after-order.png"><img width="400" alt="10. Color changes after the order" src="screenshots/10-color-changes-after-order.png"></a></td>
</tr>
</table>

## Every run, not only this one

1. December 23: an older version of the page with 7 planted bugs. It found all 7, and one that I had not planted: the color can still be changed after an order. I kept that one.
2. December 24: 10 bugs and a long, detailed prompt. 87 seconds, 9 found. It asked if the color after an order is intended.
3. December 25: the short prompt. 229 seconds, 9 found, the color after an order missed. This run also found two real bugs that I had not planted: the page said "Order placed" before the server had answered, and the order did not say which color and how many ducks. I fixed both. It still had my old rule with five screens, so I named the two screens in the prompt and ran it once more.
4. December 25: the run in the game. The same 9 found, the same one missed.

One bug, the same AI, four runs: found, questioned, missed, missed. That is why I still look myself.

## Good to know

- In the last run the AI was also right about one more thing: an order without an answer waited forever. It gives up after 10 seconds now.
- The rules are mine. The prompts and the code of this game were written with Claude, under my direction.
- The session of the tester had my rules and a note that this game exists. No bug is listed there.
- The page has `data-spot` attributes for the game. The AI could see them. They name parts of the page, not bugs.
- The marked screenshots are drawn again in double size, so you can zoom in. The marks are the same.
- In the game some of these texts are shorter, and the replay measures the delivery text again, so its numbers are different.
