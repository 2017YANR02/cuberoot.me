// Translate the website's circular reveal to Core Animation at launcher build time.
import { readFileSync, writeFileSync } from 'node:fs';

const [, , cssPath, swiftPath] = process.argv;
const css = readFileSync(cssPath, 'utf8');
const keyframes = css.match(/@keyframes appearance-circle-reveal\s*\{([\s\S]*?)\n\}/)?.[1];
const frames = [...(keyframes ?? '').matchAll(/([\d.]+)%\s*\{\s*clip-path:\s*circle\(([\d.]+)%[^)]*\);(?:\s*animation-timing-function:\s*cubic-bezier\(([^)]*)\);)?\s*\}/g)];
const duration = css.match(/animation:\s*appearance-circle-reveal\s+([\d.]+)ms/)?.[1];
if (!duration || frames.length < 2 || Number(frames[0][1]) !== 0 || Number(frames.at(-1)[1]) !== 100)
  throw new Error('Unsupported appearance-circle-reveal keyframes');

const finalRadius = Number(frames.at(-1)[2]);
const timings = frames.slice(0, -1).map(frame => {
  const points = frame[3]?.split(',').map(Number);
  if (points?.length !== 4 || !points.every(Number.isFinite)) throw new Error('Expected a cubic timing function');
  return 'CAMediaTimingFunction(controlPoints: ' + points.join(', ') + ')';
});
writeFileSync(swiftPath, `import QuartzCore
enum WebsiteThemeMotion {
    static let duration: CFTimeInterval = ${Number(duration) / 1000}
    static let keyTimes: [NSNumber] = [${frames.map(frame => Number(frame[1]) / 100).join(', ')}]
    static let radii: [CGFloat] = [${frames.map(frame => Number(frame[2]) / finalRadius).join(', ')}]
    static let timingFunctions = [${timings.join(', ')}]
}
`);
