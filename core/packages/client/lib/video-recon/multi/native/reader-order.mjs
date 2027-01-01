/** @param {number} fps */
export function sparseRate(fps) {
  // Include 29.97 and nominal 30 Hz with rounded packet timestamps.
  return fps > 0 && fps <= 30.01;
}
