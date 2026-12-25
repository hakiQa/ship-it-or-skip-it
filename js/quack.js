// The quack, made from scratch with Web Audio: a buzzing voice pushed through a "beak" that opens and closes.

function playQuack(context, start) {
  const out = context.createGain();
  out.gain.value = 1;
  out.connect(context.destination);

  // Two quacks, the second one shorter and lower.
  [[0, 0.2, 1], [0.27, 0.16, 0.9]].forEach(([delay, length, pitch]) => {
    const at = start + delay;
    const end = at + length;

    const voice = context.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(250 * pitch, at);
    voice.frequency.linearRampToValueAtTime(320 * pitch, at + length * 0.25);
    voice.frequency.linearRampToValueAtTime(205 * pitch, end);

    // The rasp: the pitch shakes 65 times a second.
    const rasp = context.createOscillator();
    const raspDepth = context.createGain();
    rasp.frequency.value = 65;
    raspDepth.gain.value = 28;
    rasp.connect(raspDepth).connect(voice.frequency);

    const volume = context.createGain();
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(1, at + 0.015);
    volume.gain.setValueAtTime(1, at + length * 0.55);
    volume.gain.exponentialRampToValueAtTime(0.001, end);

    // The beak: [closed, open, closed] in Hz, how narrow, how loud.
    [[[700, 1250, 850], 5, 1], [[1500, 2350, 1700], 7, 0.9]].forEach(([shape, narrow, loud]) => {
      const beak = context.createBiquadFilter();
      const level = context.createGain();
      beak.type = 'bandpass';
      beak.Q.value = narrow;
      level.gain.value = loud;
      beak.frequency.setValueAtTime(shape[0], at);
      beak.frequency.linearRampToValueAtTime(shape[1], at + length * 0.35);
      beak.frequency.linearRampToValueAtTime(shape[2], end);
      voice.connect(beak).connect(level).connect(volume);
    });
    volume.connect(out);

    [voice, rasp].forEach((source) => { source.start(at); source.stop(end); });
  });
}

let speaker;

function quack() {
  speaker ??= new AudioContext();
  speaker.resume();
  playQuack(speaker, speaker.currentTime + 0.02);
}
