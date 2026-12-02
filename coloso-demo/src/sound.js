import { useStore } from './store.js';

let context,
  last = -1;
// Short synthesized cues. No tracking, requests, samples or audio library.
export function playSound(kind = 'click') {
  if (!useStore.getState().sound || document.hidden) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    context ||= new Audio();
    if (context.state === 'suspended') context.resume().catch(() => {});
    const now = context.currentTime;
    if (kind === 'click' && now - last < 0.045) return;
    last = now;
    const notes =
      kind === 'success' ? [660, 880] : kind === 'reset' ? [480, 360] : kind === 'step' ? [540, 810] : [720];
    notes.forEach((frequency, i) => {
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      const at = now + i * 0.075,
        length = kind === 'click' ? 0.045 : 0.12;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, at);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.78, at + length);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(kind === 'click' ? 0.022 : 0.028, at + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + length + 0.01);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    });
  } catch {
    /* Audio availability never blocks an action. */
  }
}

export function bindButtonSounds() {
  const click = (event) => {
    const control = event.target.closest?.('button,a[href],input[type="checkbox"],input[type="radio"]');
    if (
      event.isTrusted &&
      control &&
      !control.disabled &&
      control.getAttribute('aria-disabled') !== 'true' &&
      !control.closest('[data-sound="off"]')
    )
      playSound();
  };
  document.addEventListener('click', click, true);
  return () => document.removeEventListener('click', click, true);
}
