# How I work with AI

I turned the way I test into five QA skills, and a sixth that learns from mistakes. They are checklists and scripts that the AI loads when it needs them. The AI does the fast work. Two decisions are always mine.

1. **Test.** Like a strict customer: limits, double clicks, errors, every state of the page. `qa-functional-test`
2. **Compare.** The page with its design, on five screen sizes. When I ask, a second AI tries to prove that each bug is not one. `qa-design-vs-site`
3. **Prove.** Measure the bug, mark it on the live page and preview the fix with a switch. Then I can check the AI with my own eyes. `qa-browser-toolkit`
4. **I decide** what is a bug and what stops the release. In this run I threw out a false bug, added one the AI had missed, and changed 2 of its calls.
5. **Write.** The ticket or the comment, with the marked screenshots. `qa-jira`
6. **I approve** every word that goes out.
7. **Retest.** Every fix, and what the fix may have broken. `qa-retest`
8. **Learn.** Look back, find the mistakes that repeat and turn them into rules. `retro`

I use this at work, not only here. In one month `qa-jira` ran in 50 work sessions and `qa-retest` in 37. The AI also went through 210 of my past sessions, and I approved 9 sets of rule changes.

The test of the shop in this game used two of them: Test and Prove. It was the fourth run, and all four are described on GitHub.

## The prompt

The skills and the rules know how I test, so the prompt can sound like a message to a colleague. This is all of it, only the paths are left out:

> (link) quick test of this page please, it goes live at five.
>
> It's a demo shop and nothing gets charged, so click everything and order too. Check that it all works the way a customer expects and try some edge cases. Then tell me what has to be fixed before five and what can wait.
>
> Blind test: just the browser. No source code, no notes, no project files. If you peek by accident, tell me.
>
> Project notes:
> - Default screens: 1440x900 and 390x800.
> - Headless, not in my Chrome. playwright-core and Chromium are ready in (folder), scripts and screenshots stay in that folder.
> - Report in English. Just the report for now, the marks come next.

## My answer to its report

The numbers are from its first list: 8 is "Order another duck", 4 is the order number. My notes about file names and formats are left out.

> Good one, the double order is the worst of them. I checked your list:
>
> - 8 is not a bug. The button is locked while the order is being placed. Your script waited until the order was done and only then clicked. Drop it.
> - 4 is fine here, a demo has no server that could give out the numbers. Drop it too.
> - You missed one: after an order the color can still be changed, so a yellow order can show Blue.
> - The blue duck and the badge can wait. Nobody pays a wrong price because of them.
>
> Renumber, mark all 10 on the page and propose a fix for each, so I can check it with my own eyes.

## What is inside the skills

The essence of each one. Names of clients and internal tools are left out.

### Test: qa-functional-test

- Forms: empty, wrong format, minimum, maximum and one past it, special characters, double submit, Enter
- Links and buttons: every one works, nothing leads to a 404, Back works
- Menus, sliders, tabs and modals: open, close, Esc, a click outside
- States: loading, empty, error, a refresh in the middle of a flow
- Reproduce every bug at least twice, and confirm it in the console or the network where it matters. Cannot reproduce it? Then it is a question

### Compare: qa-design-vs-site

- First the whole page next to its design: the three biggest differences, before anything is measured
- Then section by section on five screen sizes: spacing, fonts, colors, images, states
- Values come from the design file and from the browser, never from a screenshot
- The limits are written down: 2 px of wrong spacing is a bug, and so is any wrong font or color
- When I ask, a second AI plays devil's advocate. For every bug it answers: confirmed, question or not a bug

### Prove: qa-browser-toolkit

- Measure only what is visible, and only after the animations finish
- Compute where a mark goes, never place it by eye. A label never covers the bug
- Next to every mark: which element, actual, expected. It has to make sense without the report
- A proposed fix for each bug, behind a switch, and one value measured before and after it

### Write: qa-jira

- A bug report a developer can use: where, steps, expected, actual, marked screenshot
- One message shows me everything first: the text, the new status and who gets the ticket
- Nothing is posted, moved or assigned before I say yes
- After posting, open the ticket again and check that it is right

### Retest: qa-retest

- Read every comment on the ticket first, so the retest checks what was agreed and not only what was reported
- Every item gets a status: fixed, not fixed or partly fixed. What still fails gets the measured value
- Check the same component on other pages and screen sizes, because a fix can break its neighbors
- Marked as fixed and still broken? Check once more before reopening, the new version may have just gone live

### Learn: retro

- Where did I correct the AI? Which rule did it ignore? What did we do twice?
- Every finding comes with a proposed change of a rule, a skill or a script. Fixing a rule is better than adding one
- It proposes, I approve

## My rules (CLAUDE.md)

The AI reads this file at the start of every session. The part that shaped this test:

1. Every finding needs a measurement, console or network data, or a reproduction. Never an assumption.
2. Never estimate a value from a screenshot. Measure it.
3. Always check the console for errors and the network for failed requests.
4. Scripts first. The browser is for what has to be seen, and screenshots are the evidence.
5. Not sure if it is a bug? It goes under questions. Never decide on your own that something is intended.
6. Two screens by default, 1440x900 and 390x800. Five when the page is compared with its design. The tablet only when I say so.
7. One line per bug: element, expected, actual, screen size.
8. Before you deliver, read every line again. Is it noise? Can a developer reproduce it from that line alone?
9. Use words a PM understands: first what the visitor sees, then the values, the cause last.
10. Every screenshot of a bug is marked in red and labeled.
11. If my request looks wrong or there is a simpler way, say so before you start.
12. Ask me before anything with consequences in production: orders, payments, emails, deleting.
13. Nothing goes out in my name until I have seen the full text and approved it.
