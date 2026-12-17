// feature: christmas — a soft music box playing public-domain carols, synthesized in the browser
// (no audio files). On by default from the visitor's first tap; 🎶 turns it off, remembered per browser. It stops
// whenever another sound plays (the radio show, the arena).

const NOTE = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
const freq = n => { const [, p, o] = n.match(/^([A-G]#?)(\d)$/); return 440 * 2 ** ((NOTE[p] + (+o + 1) * 12 - 69) / 12); };
// "E4:1 G4:.5 -:1" → [[note, beats]] ("-" is a rest)
const seq = s => s.trim().split(/\s+/).map(x => { const [n, b] = x.split(":"); return [n, +b]; });

const SONGS = [
  { // Vive le vent / Jingle Bells (chorus)
    bpm: 168,
    melody: seq(`E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4
      F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2
      E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4
      F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4`),
    bass: seq(`C3:4 C3:4 C3:4 C3:4 F2:4 C3:4 D3:4 G2:4 C3:4 C3:4 C3:4 C3:4 F2:4 C3:4 G2:4 C3:4`),
  },
  { // We Wish You a Merry Christmas
    bpm: 150,
    melody: seq(`D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5
      F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:3`),
    bass: seq(`-:1 G2:3 C3:3 A2:3 D3:3 B2:3 E3:3 C3:1 D3:2 G2:3`),
  },
  { // Deck the Halls
    bpm: 140,
    melody: seq(`G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2
      G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2
      D4:1.5 E4:.5 F4:1 D4:1 E4:1.5 F4:.5 G4:1 D4:1 E4:.5 F#4:.5 G4:1 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2
      G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4:1 D4:1 C4:2`),
    bass: seq(`C3:4 C3:4 G2:4 G2:2 C3:2 C3:4 C3:4 G2:4 G2:2 C3:2 G2:4 C3:4 D3:4 G2:4 C3:4 C3:4 F2:4 G2:2 C3:2`),
  },
];

let ctx, master, timer, playing = false, song = 0, nextAt = 0, queue = [];

// One music-box pluck: a sine with a bright overtone and a quick bell-like decay
function pluck(f, at, len, vol) {
  for (const [mult, g, decay] of [[1, vol, 1.6], [4, vol * .18, .35], [2, vol * .1, .8]]) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = "sine"; o.frequency.value = f * mult;
    a.gain.setValueAtTime(0, at);
    a.gain.linearRampToValueAtTime(g, at + .008);
    a.gain.exponentialRampToValueAtTime(.0001, at + Math.min(len + .4, decay * (mult === 1 ? 1.4 : 1)));
    o.connect(a).connect(master);
    o.start(at); o.stop(at + 2.4);
  }
}

// Turns the next song into timed notes, then a short pause before the one after
function queueSong() {
  const s = SONGS[song % SONGS.length], beat = 60 / s.bpm;
  for (const [part, vol] of [[s.melody, .22], [s.bass, .12]]) {
    let t = nextAt;
    for (const [n, b] of part) { if (n !== "-") queue.push([t, freq(n), b * beat, vol]); t += b * beat; }
  }
  nextAt += s.melody.reduce((sum, [, b]) => sum + b, 0) * beat + 2.5;
  song++;
  queue.sort((a, b) => a[0] - b[0]);
}

// Schedules notes ~1 s ahead, so the timing stays steady even when the page is busy
function tick() {
  if (!playing) return;
  const horizon = ctx.currentTime + 1;
  if (!queue.length) queueSong();
  while (queue.length && queue[0][0] < horizon) { const [t, f, len, v] = queue.shift(); pluck(f, t, len, v); }
}

export function startMusic() {
  if (playing) return;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  master = ctx.createGain();
  master.gain.value = .35;
  // A little echo, like a music box in a big room
  const echo = ctx.createDelay(), fb = ctx.createGain(), wet = ctx.createGain();
  echo.delayTime.value = .23; fb.gain.value = .28; wet.gain.value = .25;
  master.connect(ctx.destination);
  master.connect(echo).connect(fb).connect(echo);
  echo.connect(wet).connect(ctx.destination);
  playing = true; queue = []; nextAt = ctx.currentTime + .15;
  timer = setInterval(tick, 200); tick();
}

export function stopMusic() {
  if (!playing) return;
  playing = false; clearInterval(timer); queue = [];
  const m = master;
  m.gain.setTargetAtTime(0, ctx.currentTime, .15);
  setTimeout(() => m.disconnect(), 800);
}

export const isPlaying = () => playing;
