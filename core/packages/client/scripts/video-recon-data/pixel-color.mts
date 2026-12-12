/** Optional offline color vote at predicted centers. No target points, masks or pose labels. */
import sharp from 'sharp';

// Keep the model's class in dark regions, between colors, or when saturation is ambiguous.
function sticker(r: number, g: number, b: number) {
  const v = Math.max(r,g,b), delta = v - Math.min(r,g,b);
  if (v < 65) return;
  const s = delta / v;
  if (s <= .16 && v >= 120) return 'ffffff';
  if (s < .20) return;
  const h = (360 + 60 * (v === r ? (g-b)/delta : v === g ? (b-r)/delta+2 : (r-g)/delta+4)) % 360;
  if ((h <= 13 || h >= 339) && s >= .43) return 'ee0000';
  if (h >= 16 && h <= 39 && s >= .44) return 'ffa100';
  if (h >= 42 && h <= 76) return 'fefe00';
  if (h >= 82 && h <= 165 && s >= .32) return '00d800';
  if (h >= 186 && h <= 258 && s >= .30) return '0000f2';
}

export async function pixelColor(image: string, names: string[]) {
  const {data:pixels, info} = await sharp(image).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  const size = info.width;
  if (size !== info.height || info.channels !== 3) throw new Error('Expected a square RGB frame');
  return ({x,y,w,h,c}: {x:number; y:number; w:number; h:number; c:number}) => {
    const votes = names.map(() => 0);
    const step = .05 * Math.min(w,h);
    for (let i=-3; i<=3; i++) for (let j=-3; j<=3; j++) {
      const u = Math.floor((x+i*step)*size), v = Math.floor((y+j*step)*size);
      if (u<0 || u>=size || v<0 || v>=size) continue;
      const k = 3*(v*size+u);
      const color = sticker(pixels[k], pixels[k+1], pixels[k+2]);
      const index = color ? names.indexOf(color) : -1;
      if (index >= 0 && ++votes[index] >= 30) return index;
    }
    return c;
  };
}
