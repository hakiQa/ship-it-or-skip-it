// Sharing the result. WhatsApp, LinkedIn and the others take the picture and the title from the page behind the link,
// so every class has its own small page in share/, which then opens the game.
// The visitor's text comes first, and the words under the picture go on where it ends.

const called = (type) => CLASSES[type].name.replace('The', 'the');
const SHARE = {
  text: (type, found) => `I'm ${called(type)}. ${CLASSES[type].share.replace('#', found)}`,
  title: 'Which duck are you?',
  description: 'Ship It or Skip It', // WhatsApp wants one, or the preview can get small.
};

// The clipboard is missing on pages without https and in some apps, so there is a second way.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const before = document.activeElement;
    const box = document.createElement('textarea');
    box.value = text;
    box.readOnly = true; // No keyboard on a phone.
    (document.querySelector('dialog[open]') || document.body).append(box);
    box.select();
    const done = document.execCommand('copy');
    box.remove();
    before?.focus({ preventScroll: true });
    return done;
  }
}

function openShare(type, found) {
  const text = SHARE.text(type, found);
  const link = new URL(`share/${type}.html`, location.href).href;
  const native = navigator.share && matchMedia('(pointer: coarse)').matches;
  const dialog = openDialog('share', `
    <button type="button" class="x" data-close aria-label="Close">&times;</button>
    <h2>Share my result</h2>
    <p>${text}</p>
    <div class="link-card">
      <img src="img/share/${type}.png" width="1200" height="630" alt="">
      <p><b>${SHARE.title}</b>${SHARE.description}</p>
    </div>
    <div class="actions">${native ? '<button type="button" class="primary" id="send" data-count="Share">Share</button>' : `
      <a class="primary" id="linkedin" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}" target="_blank" rel="noopener" data-count="Share on LinkedIn">LinkedIn</a>
      <a class="second" href="https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}" target="_blank" rel="noopener" data-count="Share on WhatsApp">WhatsApp</a>`}
      <button type="button" class="second" id="copy" data-count="Share by copy">Copy</button>
    </div>
    <p role="status">${native ? 'The picture comes with the link.' : 'LinkedIn takes only the link. Your text gets copied, so just paste it.'}</p>`);
  const find = (selector) => dialog.querySelector(selector);
  const say = (words) => { find('[role=status]').textContent = words; };

  find('#copy').onclick = async () => say(await copyText(`${text} ${link}`) ? 'Copied. The picture comes with the link.' : 'Your browser does not allow copying.');
  if (native) find('#send').onclick = () => navigator.share({ title: SHARE.title, text, url: link }).catch(() => {}); // Closing the share sheet is not an error.
  else find('#linkedin').onclick = async () => say(await copyText(text) ? 'Your text is copied. Paste it above the picture.' : 'Your browser does not allow copying the text.');
}
