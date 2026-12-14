import { useEffect, useRef, useState } from 'react';

function tone(context, frequency, volume, duration, delay = 0, endFrequency = frequency) {
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(volume, start + Math.min(0.006, duration / 10));
  envelope.gain.exponentialRampToValueAtTime(0.00001, start + duration);
  oscillator.connect(envelope).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

const cues = {
  strip(context) {
    tone(context, 1700, 0.075, 0.028, 0, 330);
    tone(context, 620, 0.085, 0.055, 0.022, 110);
  },
  wake(context) {
    tone(context, 392, 0.045, 0.72);
    tone(context, 587.33, 0.038, 0.65, 0.075);
    tone(context, 739.99, 0.03, 0.72, 0.15);
  },
  key(context) {
    tone(context, 1220, 0.026, 0.029, 0, 185);
  },
};

export function useDeskSound() {
  const audio = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => () => {
    audio.current?.close().catch(() => {});
  }, []);

  function mute() {
    audio.current?.close().catch(() => {});
    audio.current = null;
    setEnabled(false);
  }

  function toggle() {
    if (audio.current) return mute();
    try {
      const context = new AudioContext();
      audio.current = context;
      setEnabled(true);
      context.resume().catch(() => {
        if (audio.current === context) mute();
      });
    } catch {
      mute();
    }
  }

  function play(cue) {
    const context = audio.current;
    if (context?.state === 'running') cues[cue](context);
  }

  return { enabled, toggle, play };
}
