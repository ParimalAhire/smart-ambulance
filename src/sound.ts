/** Two short tones for a new offer or alert. Browsers allow it only after the page has been clicked. */
export function beep() {
  try {
    const audio = new AudioContext();
    [0, 0.25].forEach((delay) => {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = 880;
      volume.gain.value = 0.15;
      tone.connect(volume).connect(audio.destination);
      tone.start(audio.currentTime + delay);
      tone.stop(audio.currentTime + delay + 0.15);
    });
    window.setTimeout(() => void audio.close(), 800);
  } catch {
    // Sound is an extra; the screen already shows the alert.
  }
}
