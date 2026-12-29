// Show tenths while manoeuvring. Reserve zero for a complete stop, even
// in the last centimetres of travel before a shift into park.
export function cabinKmh(mps:number) {
  const kmh=Math.abs(mps)*3.6;
  if(kmh<.1) return kmh;
  return kmh<10?Math.round(kmh*10)/10:Math.round(kmh);
}

export function speedDigits(kmh:number) {
  if(!kmh || kmh>=10) return String(kmh);
  return kmh<.1?'<0.1':kmh.toFixed(1);
}
