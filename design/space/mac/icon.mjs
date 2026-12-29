// Artwork is built locally with the repository's image tools. The three
// faces use the same small rounded facets as our cube, over a river at dusk.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const sharp = createRequire(new URL('../../../core/package.json', import.meta.url))('sharp');
const output = process.argv[2];
await mkdir(output, { recursive: true });

const rhombus = (matrix, fill) => `<g transform="matrix(${matrix})">
${Array.from({ length: 9 }, (_, i) => `<rect x="${(i % 3) * 84}" y="${Math.floor(i / 3) * 84}" width="78" height="78" rx="10" fill="url(#${fill})"/>`).join('')}
</g>`;
const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#101e65"/><stop offset=".45" stop-color="#1884ec"/><stop offset=".67" stop-color="#97deff"/><stop offset="1" stop-color="#2442bd"/></linearGradient>
 <linearGradient id="water" x2=".17" y2="1"><stop stop-color="#2584f8"/><stop offset=".67" stop-color="#1138ac"/><stop offset="1" stop-color="#131857"/></linearGradient>
 <linearGradient id="day" x2="1" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#d6f9ff"/></linearGradient>
 <linearGradient id="fire" x2=".3" y2="1"><stop stop-color="#ffc27f"/><stop offset="1" stop-color="#ff654b"/></linearGradient>
 <linearGradient id="ice" x2="0" y2="1"><stop stop-color="#bcfaff"/><stop offset="1" stop-color="#36cfff"/></linearGradient>
 <path id="tile" d="M512 100C725 100 806 100 865 159S924 299 924 512 924 806 865 865 725 924 512 924 218 924 159 865 100 725 100 512 100 218 159 159 299 100 512 100Z"/>
 <clipPath id="shape"><use href="#tile"/></clipPath>
 <filter id="shadow" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>
<use href="#tile" transform="translate(0 16)" fill="#060622" opacity=".36" filter="url(#shadow)"/>
<g clip-path="url(#shape)">
 <use href="#tile" fill="url(#sky)"/>
 <path fill="#2859ba" d="M84 682V592H150V534H169V423H174V534H195V586H237V619H325V683H714V613H748V586H790V539H821V573H881V602H954V710Z"/>
 <path fill="#152b78" d="M80 706V602L158 568V619H191V523L213 473V383H225V473L245 523V603H320V705H705V617H740V551H774V491L799 430 810 342 831 430V601H861V532H895V606H948V717Z"/>
 <path fill="url(#water)" d="M0 676H1024V1024H0Z"/>
 <path fill="#94edff" opacity=".84" d="M78 694H399L219 714H78ZM955 696H629L801 711H955ZM181 735H433L359 749ZM846 729H595L657 746ZM246 786H692L488 807ZM355 842H619L508 855Z"/>
 <g transform="translate(512 217)">
  <path fill="#123c92" d="M0 0L219 122V376L0 505 -219 376V122Z"/>
  ${rhombus('.87 .485 -.87 .485 0 0', 'day')}
  ${rhombus('.87 .485 0 1 -219 129', 'ice')}
  ${rhombus('.87 -.485 0 1 5 248', 'fire')}
 </g>
 <use href="#tile" stroke="#deffff" stroke-opacity=".32" stroke-width="12" fill="none"/>
</g>
</svg>`);
for (const points of [16, 32, 128, 256, 512]) {
  for (const scale of [1, 2]) {
    const name = `icon_${points}x${points}${scale === 2 ? '@2x' : ''}.png`;
    await sharp(svg)
      .resize(points * scale)
      .png()
      .toFile(join(output, name));
  }
}
