// How I work with the AI: the loop, my skills, my rules and the prompt. Then what comes out of it, the same findings
// for two readers: a technical file for the developer and a plain one for the PM.
// The AI wrote both drafts (ai-run/drafts). I reviewed them, and the lines with a new verdict are marked.

const DRAFTED = `AI drafted both reports in ${AI_RUN.reports} seconds. <b>I threw out a false bug, added one it had missed and changed ${OVERRULED.length} of its calls.</b>`;
const PAPERS = {
  setup: { file: 'ai-run/setup.md', name: 'How it works', intro: 'AI does the fast work. <b>The two yellow decisions are always mine.</b>' },
  pm: { file: 'ai-run/report-pm.md', name: 'PM report', intro: DRAFTED },
  dev: { file: 'ai-run/report-dev.md', name: 'Dev report', intro: DRAFTED },
};
// Report numbers where I changed what the AI said, or added what it had missed.
const MY_EDITS = Object.fromEntries(BUGS.filter((bug) => bug.ai === 'missed' || OVERRULED.includes(bug)).map((bug) => [bug.report.n, bug.ai === 'missed' ? 'AI missed it' : 'AI said: stop']));

const escapeHtml = (text) => text.replace(/[&<>]/g, (sign) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[sign]);

// Just the Markdown these files use: headings, lists, bold, inline code and code blocks. The window has its own title,
// and a quote (the prompt) looks like code.
function markdown(source, reviewed) {
  const inline = (text) => escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const mark = (number) => (reviewed && MY_EDITS[number] ? ` <em>${MY_EDITS[number]}</em>` : '');
  const quote = (lines) => `\`\`\`\n${lines.replace(/^> ?/gm, '')}\`\`\`\n`;
  return source.replace(/^# .*\n/, '').replace(/(^>.*\n)+/gm, quote).trim().split(/^```\w*\n([\s\S]*?)^```$/m).map((part, index) => {
    if (index % 2) return `<pre>${escapeHtml(part.trimEnd())}</pre>`;
    return part.split('\n').filter((line) => line.trim()).map((line) => {
      const heading = line.match(/^(#{2,3}) (?:(\d+)\. )?(.*)/);
      if (heading) return `<h${heading[1].length + 1}>${heading[2] ? `${heading[2]}. ` : ''}${inline(heading[3])}${mark(heading[2])}</h${heading[1].length + 1}>`;
      const item = line.match(/^(\d+)\. (.*)/);
      if (item) return `<p class="item${item[2].startsWith('**I ') ? ' mine' : ''}"><b>${item[1]}</b><span>${inline(item[2])}${mark(item[1])}</span></p>`;
      if (line.startsWith('- ')) return `<p class="point">${inline(line.slice(2))}</p>`;
      return `<p>${inline(line)}</p>`;
    }).join('');
  }).join('');
}

// The loop is for everybody. The skills, the rules and the prompt below it open on request.
function fold(article) {
  article.querySelectorAll('h3').forEach((heading) => {
    const details = document.createElement('details');
    details.innerHTML = `<summary>${heading.textContent}</summary>`;
    while (heading.nextElementSibling && !heading.nextElementSibling.matches('h3')) details.append(heading.nextElementSibling);
    heading.replaceWith(details);
  });
}

// An open dialog is one step in the history, so the browser's Back closes it instead of leaving the screen.
let closedByHand = false;

function openDialog(className, html) {
  const dialog = document.createElement('dialog');
  dialog.className = className;
  dialog.innerHTML = html;
  document.body.append(dialog);
  history.pushState({ ...history.state, dialog: true }, '');
  arrive();
  dialog.addEventListener('close', () => {
    arrive();
    dialog.remove();
    if (!history.state?.dialog) return;
    closedByHand = true;
    history.back();
  });
  dialog.addEventListener('keydown', (event) => event.stopPropagation()); // F and M are for the screen behind.
  // A click beside the window closes it, but only when it also started there: selecting text can end outside.
  let startedBeside = false;
  const beside = ({ clientX: x, clientY: y }) => {
    const box = dialog.getBoundingClientRect();
    return x < box.left || x > box.right || y < box.top || y > box.bottom;
  };
  dialog.addEventListener('pointerdown', (event) => { startedBeside = beside(event); });
  dialog.addEventListener('click', (event) => {
    if ((startedBeside && beside(event)) || event.target.closest('[data-close]')) dialog.close();
  });
  dialog.showModal();
  dialog.tabIndex = -1;
  dialog.focus(); // Not the first button, which would open with a yellow frame around it.
  return dialog;
}

function openPaper(first) {
  const dialog = openDialog('paper', `
    <header>
      <button type="button" class="x" data-close aria-label="Close">&times;</button>
      <h2>How I work with AI</h2>
      <p></p>
      <div class="paper-tabs" role="group" aria-label="Pages">${Object.entries(PAPERS).map(([id, paper]) => `<button type="button" data-paper-tab="${id}">${paper.name}</button>`).join('')}</div>
    </header>
    <article tabindex="0"></article>
    <footer>
      <button type="button" class="ghost" data-close>Close</button>
      <button type="button" class="primary" data-next></button>
    </footer>`);
  const find = (selector) => dialog.querySelector(selector);
  const seen = new Set();
  let next = null;

  async function show(id) {
    dialog.querySelectorAll('[data-paper-tab]').forEach((tab) => tab.setAttribute('aria-pressed', tab.dataset.paperTab === id));
    // The main button leads through the pages that were not open yet, and then back to the game.
    seen.add(id);
    next = Object.keys(PAPERS).find((other) => !seen.has(other));
    if (!next && document.activeElement === find('[data-next]')) find('article').focus({ preventScroll: true });
    find('[data-next]').hidden = !next;
    if (next) find('[data-next]').textContent = `Next: ${PAPERS[next].name}`;
    find('header p').innerHTML = PAPERS[id].intro;
    try {
      const source = await (await fetch(PAPERS[id].file)).text();
      find('article').innerHTML = `${markdown(source, id !== 'setup')}<p class="files"><a href="${AI_RUN.page}" target="_blank" rel="noopener">All files on GitHub</a></p>`;
      if (id === 'setup') fold(find('article'));
    } catch {
      find('article').textContent = 'No connection. Please try again.';
    }
    find('article').className = id;
    find('article').scrollTop = 0;
  }

  find('.paper-tabs').onclick = (event) => {
    const id = event.target.closest('[data-paper-tab]')?.dataset.paperTab;
    if (id) show(id);
  };
  find('[data-next]').onclick = () => show(next);
  show(first);
}

document.addEventListener('click', (event) => {
  const paper = event.target.closest('[data-paper]')?.dataset.paper;
  if (paper) openPaper(paper);
});
