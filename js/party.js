// Confetti for the result: paper in the colors of the game and a few small ducks.

const PAPER = ['#ffcf24', '#fff', '#d92d20', '#7c9bff', '#62e39a'];
const TINY_DUCK = `<svg viewBox="0 0 240 200"><path d="M28 108c-6 48 28 84 88 84 58 0 92-30 92-72 0-14-5-25-12-33-12 14-30 21-49 17-10-2-20-5-31-5-34 0-54 26-88 9z" fill="#ffcf24"/><circle cx="150" cy="62" r="46" fill="#ffcf24"/><path d="M190 54c16-4 33-1 42 7-6 13-24 19-42 15-6-6-6-16 0-22z" fill="#ff7a1a"/><circle cx="164" cy="50" r="9" fill="#0b1250"/></svg>`;

function confetti(source) {
  if (calm.matches) return;
  const box = source.getBoundingClientRect();
  const party = document.createElement('div');
  party.className = 'confetti';
  document.body.append(party);
  const flights = Array.from({ length: 42 }, (_, index) => {
    const piece = document.createElement('i');
    if (index % 6 === 0) piece.innerHTML = TINY_DUCK;
    else piece.style.background = PAPER[index % PAPER.length];
    piece.style.left = `${box.left + box.width / 2}px`;
    piece.style.top = `${box.top + box.height / 2}px`;
    party.append(piece);
    const x = (Math.random() - 0.5) * Math.min(innerWidth, 900);
    const up = 160 + Math.random() * 300;
    const turn = (Math.random() - 0.5) * 900;
    return piece.animate([
      { transform: 'translate(0, 0) scale(.4)', easing: 'cubic-bezier(.1, .8, .4, 1)' },
      { transform: `translate(${x * 0.7}px, ${-up}px) rotate(${turn / 2}deg)`, offset: 0.35, easing: 'cubic-bezier(.5, 0, .9, .6)' },
      { transform: `translate(${x}px, ${innerHeight}px) rotate(${turn}deg)` },
    ], { duration: 1700 + Math.random() * 1000, fill: 'both' }).finished;
  });
  Promise.allSettled(flights).then(() => party.remove());
}
