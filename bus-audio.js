const MUSIC_MELODY = [
  72, null, 76, 79, null, 76, 74, null,
  67, null, 72, 76, 79, null, 76, null,
  72, null, 76, 81, null, 79, 76, null,
  74, null, 72, 76, null, 74, 72, null
];
const MUSIC_CHORD_ROOTS = [48, 53, 55, 48];
const MUSIC_STEP_DURATION = 60 / 112 / 2;

let audioContext = null;
let musicGain = null;
let musicScheduler = null;
let nextNoteTime = 0;
let musicStep = 0;
let resumePending = false;
let audioUnavailable = false;

function playMusicNote(midiNote, startTime, duration, volume, waveform, sustained = false) {
  const oscillator = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();

  oscillator.type = waveform;
  oscillator.frequency.value = 440 * 2 ** ((midiNote - 69) / 12);
  filter.type = "lowpass";
  filter.frequency.value = waveform === "sine" ? 900 : 1700;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.025);
  if (sustained) {
    gain.gain.exponentialRampToValueAtTime(volume * 0.55, startTime + duration * 0.75);
  }
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(musicGain);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function scheduleBackgroundMusic() {
  const now = audioContext.currentTime;

  if (nextNoteTime < now - MUSIC_STEP_DURATION) {
    const skippedSteps = Math.floor((now - nextNoteTime) / MUSIC_STEP_DURATION) + 1;
    musicStep = (musicStep + skippedSteps) % MUSIC_MELODY.length;
    nextNoteTime += skippedSteps * MUSIC_STEP_DURATION;
  }

  while (nextNoteTime < now + 0.12) {
    const step = musicStep;
    const noteStart = nextNoteTime;
    const note = MUSIC_MELODY[step];
    if (note !== null) {
      playMusicNote(note, noteStart, MUSIC_STEP_DURATION * 0.9, 0.085, "triangle");
    }

    if (step % 8 === 0) {
      const root = MUSIC_CHORD_ROOTS[step / 8];
      const chordDuration = MUSIC_STEP_DURATION * 7.5;
      playMusicNote(root, noteStart, chordDuration, 0.04, "sine", true);
      playMusicNote(root + 12, noteStart, chordDuration, 0.012, "triangle", true);
      playMusicNote(root + 16, noteStart, chordDuration, 0.01, "triangle", true);
      playMusicNote(root + 19, noteStart, chordDuration, 0.01, "triangle", true);
    }

    musicStep = (musicStep + 1) % MUSIC_MELODY.length;
    nextNoteTime += MUSIC_STEP_DURATION;
  }
}

function startMusicScheduler() {
  if (!audioContext || !musicGain || musicScheduler !== null) return;

  const now = audioContext.currentTime;
  musicGain.gain.setTargetAtTime(0.34, now, 0.6);
  nextNoteTime = now + 0.08;
  scheduleBackgroundMusic();
  musicScheduler = window.setInterval(scheduleBackgroundMusic, 25);
}

function enableBusBackgroundMusic(userGesture = false) {
  if (audioUnavailable) return;

  try {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      throw new Error("Web Audio is not supported by this browser.");
    }

    if (!audioContext) {
      audioContext = new AudioContextConstructor();
      musicGain = audioContext.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(audioContext.destination);
    }

    if (audioContext.state === "running") {
      startMusicScheduler();
      return;
    }

    if (resumePending && !userGesture) return;
    resumePending = true;
    void audioContext.resume().then(() => {
      resumePending = false;
      startMusicScheduler();
    }).catch((error) => {
      resumePending = false;
      if (error.name === "NotAllowedError" && !userGesture) {
        console.info("Bus music autoplay was blocked; waiting for user interaction.");
        return;
      }
      console.error("Could not enable bus background music.", error);
    });
  } catch (error) {
    audioUnavailable = true;
    console.error("Could not initialize bus background music.", error);
  }
}

function enableBusMusicFromGesture() {
  enableBusBackgroundMusic(true);
}

document.addEventListener("pointerdown", enableBusMusicFromGesture);
document.addEventListener("keydown", enableBusMusicFromGesture);
enableBusBackgroundMusic();

export function playBerryCollectSound() {
  if (!audioContext || audioContext.state !== "running") return;

  const notes = [659.25, 830.61, 987.77];
  const noteSpacing = 0.055;
  const noteDuration = 0.2;
  const startTime = audioContext.currentTime;

  notes.forEach((frequency, index) => {
    const noteStart = startTime + index * noteSpacing;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(0.065, noteStart + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDuration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + noteDuration + 0.02);
  });
}
