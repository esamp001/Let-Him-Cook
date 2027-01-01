const ringCount = 10;
const secondsBetweenRings = 2;

/**
 * Name: playTimerSound.
 * Returns: A function that stops the sound.
 * Parameters: audioContext, created when the cook started a timer, because browsers block sound without a tap.
 * Description: Plays pairs of beeps for about 20 seconds. No sound file is needed, so it also works without a connection.
 */
export const playTimerSound = (audioContext: AudioContext): (() => void) => {
  const volume = audioContext.createGain();
  volume.gain.value = 0.4;
  volume.connect(audioContext.destination);

  for (let ring = 0; ring < ringCount; ring += 1) {
    for (const delay of [0, 0.3]) {
      const beep = audioContext.createOscillator();
      const startsAt = audioContext.currentTime + ring * secondsBetweenRings + delay;
      beep.frequency.value = 880;
      beep.connect(volume);
      beep.start(startsAt);
      beep.stop(startsAt + 0.2);
    }
  }

  return () => volume.disconnect();
};
