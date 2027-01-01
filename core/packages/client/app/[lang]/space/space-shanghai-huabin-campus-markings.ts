// Flat strokes share the athletics track paint mesh. Both schools number
// lanes from the infield out, on opposite sides of their respective tracks.
export function laneNumbers(x:number,z:number,pitch:number,count:4|5,
  paint:(u:number,v:number,width:number,depth:number)=>void) {
  const digits = ['bc','abged','abgcd','fgbc','afgcd'];
  const strokes = [[0,-1],[1,-.5],[1,.5],[0,1],[-1,.5],[-1,-.5],[0,0]];
  for (let i=0;i<count;i++) {
    for (const stroke of digits[i]) {
      const [u,v] = strokes[stroke.charCodeAt(0)-97];
      paint(x+i*pitch+u*.163,z+v*.284,u ? .066 : .391,u ? .341 : .067);
    }
  }
}
