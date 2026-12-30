export interface SoundController {
  playSail: (stopIndex: number) => void;
  playStamp: () => void;
  playFinale: () => void;
  dispose: () => void;
}

const PENTATONIC_RATIOS = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25];

function getAudioContextConstructor(): (new () => AudioContext) | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export function createSoundController(): SoundController {
  let ctx: AudioContext | null = null;

  function ensureContext(): AudioContext | null {
    if (ctx) {
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    const Ctor = getAudioContextConstructor();
    if (!Ctor) return null;

    try {
      ctx = new Ctor();
      return ctx;
    } catch {
      return null;
    }
  }

  function playDualTone(
    freqA: number,
    freqB: number,
    durationSec: number,
    peakGain: number,
    delaySec = 0,
  ): void {
    const audio = ensureContext();
    if (!audio) return;

    try {
      const start = audio.currentTime + delaySec;
      const end = start + durationSec;

      const master = audio.createGain();
      master.gain.setValueAtTime(0.0001, start);
      master.gain.exponentialRampToValueAtTime(peakGain, start + 0.025);
      master.gain.exponentialRampToValueAtTime(0.0001, end);
      master.connect(audio.destination);

      const oscA = audio.createOscillator();
      oscA.type = "sine";
      oscA.frequency.setValueAtTime(freqA, start);
      oscA.connect(master);

      const oscB = audio.createOscillator();
      oscB.type = "triangle";
      oscB.frequency.setValueAtTime(freqB, start);
      const subGain = audio.createGain();
      subGain.gain.setValueAtTime(0.32, start);
      oscB.connect(subGain);
      subGain.connect(master);

      oscA.start(start);
      oscB.start(start);
      oscA.stop(end + 0.02);
      oscB.stop(end + 0.02);
    } catch {
      // Ignore Web Audio scheduling errors on restricted browsers.
    }
  }

  return {
    playSail(stopIndex: number) {
      const idx = Math.max(0, Math.min(PENTATONIC_RATIOS.length - 1, stopIndex));
      const base = 261.63 * PENTATONIC_RATIOS[idx];
      playDualTone(base, base * 1.5, 0.28, 0.045);
    },
    playStamp() {
      playDualTone(392.0, 587.33, 0.22, 0.055, 0);
      playDualTone(523.25, 783.99, 0.34, 0.05, 0.11);
    },
    playFinale() {
      playDualTone(261.63, 392.0, 0.42, 0.05, 0);
      playDualTone(329.63, 493.88, 0.46, 0.05, 0.14);
      playDualTone(392.0, 587.33, 0.65, 0.055, 0.28);
    },
    dispose() {
      if (!ctx) return;
      const toClose = ctx;
      ctx = null;
      try {
        toClose.close().catch(() => {});
      } catch {
        // Ignore close errors.
      }
    },
  };
}
