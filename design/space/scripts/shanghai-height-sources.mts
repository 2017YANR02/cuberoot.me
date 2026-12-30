// Pinned public reference inputs for shanghai-building-evidence.mts. Local
// files only. The two height products are predictions, not survey records.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileDigest } from './shanghai-stream-assets.mjs';

export type Point = [number,number];
export type MapPolygon = {
  id:string, kind:string, name?:string, use?:string, points:Point[], holes?:Point[][],
  height:number, minHeight:number, heightSource:string,
};
type Watch = Map<string,string>;
export const references = {
  '3d-globfp-2020':{
    name:'3D-GloBFP part X, Yangzi Che et al.', epoch:2020, published:'2025-11-01',
    doi:'https://doi.org/10.6084/m9.figshare.28906499.v3', paper:'https://doi.org/10.5194/essd-16-5357-2024',
    license:'CC BY 4.0', licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    method:'WGS84 footprints and XGBoost remote sensing estimates. Projected to local metres and matched to OSM, rounded to 0.1 m.',
    uncertainty:'Published RMSE range 1.9 to 14.6 m across subregions. No per-building accuracy guarantee. New construction since 2020 may differ.',
    files:[
      { grid:2433, url:'https://ndownloader.figshare.com/files/54116810',
        file:'2433_121.25_31.25_122.5_32.5_jiangsuCN_shanghaiCN.zip', bytes:70633792,
        sha256:'4861f7fda8711c7fb9e376b6ddcae9123a53b0620bf61cb3603549d0936e2f50' },
      { grid:2435, url:'https://ndownloader.figshare.com/files/54116807',
        file:'2435_121.25_30.0_122.5_31.25_shanghaiCN_zhejiangCN.zip', bytes:68248006,
        sha256:'0d984a22c6e502f0a9ef973c665a877b6f1616d277490fc47f181dbb7e5a47bc' },
    ],
  },
  cnbh:{
    name:'CNBH, Wanben Wu', epoch:2020, published:'2023-04-14', doi:'https://doi.org/10.5281/zenodo.7827315',
    paper:'https://www.sciencedirect.com/science/article/pii/S0034425723001293',
    license:'CC BY 4.0', licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    method:'Interior cell centre median of a 10 m EPSG:32651 crop. Context only, not a building assignment.',
    uncertainty:'Published national RMSE 6.1 m. Low spatial resolution and saturation for tall buildings.',
    url:'https://zenodo.org/api/records/7827315/files/CNBH10m_X121Y31.tif/content',
    file:'crop.tif', bytes:5045416, sha256:'1dc52620b78ce66837c465266966fcc32833e7255baa119250b12ea1eb658ddc',
  },
};

export function projection([lon,lat]:Point) {
  const north=6378137*Math.PI/180, east=north*Math.cos(lat*Math.PI/180);
  return {
    local:(u:number,v:number):Point=>[(u-lon)*east,(lat-v)*north],
    wgs84:(x:number,z:number):Point=>[lon+x/east,lat-z/north],
  };
}

// Join DBF and SHP by the original one-based record, before the spatial cut.
// Each tile uses a different column order. Never infer the Height offset.
export async function* footprintHeights(dir:string, watched:Watch, bounds:number[], origin:Point) {
  const [west,south,east,north]=bounds;
  const {local}=projection(origin);
  for (const entry of references['3d-globfp-2020'].files) {
    const path=join(dir,entry.file);
    fileDigest(path,entry,watched);
    const crs=execFileSync('unzip',['-p',path,'*.prj'],{encoding:'utf8'});
    assert(crs.includes('GCS_WGS_1984'));
    const dbf=execFileSync('unzip',['-p',path,'*.dbf'],{maxBuffer:110000000});
    const count=dbf.readUInt32LE(4),header=dbf.readUInt16LE(8),stride=dbf.readUInt16LE(10);
    assert(header+count*stride<=dbf.length);
    let column=1,width=0;
    for(let field=32;field+32<=header;field+=32) {
      if(dbf.toString('ascii',field,field+11).split('\0')[0]==='Height') {
        width=dbf[field+16];
        break;
      }
      column+=dbf[field+16];
    }
    assert(width>0 && column+width<=stride);
    const child=spawn('unzip',['-p',path,'*.shp'],{stdio:['ignore','pipe','inherit']});
    const complete=new Promise<number|null>((done,fail)=>child.on('close',done).on('error',fail));
    let buf:Buffer=Buffer.alloc(0),record=0,start=true;
    for await (const chunk of child.stdout) {
      buf=buf.length?Buffer.concat([buf,chunk]):chunk;
      if(start) {
        if(buf.length<100)continue;
        assert.equal(buf.readUInt32BE(0),9994);
        assert.equal(buf.readUInt32LE(32),5);
        buf=buf.subarray(100);
        start=false;
      }
      while(buf.length>=8) {
        const next=8+2*buf.readUInt32BE(4);
        assert(next<=1000000 && next>=12);
        if(buf.length<next)break;
        const rec=buf.subarray(0,next);
        buf=buf.subarray(next);
        assert.equal(rec.readUInt32BE(0),++record);
        if(rec.readUInt32LE(8)===0)continue;
        assert.equal(rec.readUInt32LE(8),5);
        if(rec.readDoubleLE(12)>east || rec.readDoubleLE(20)>north ||
           rec.readDoubleLE(28)<west || rec.readDoubleLE(36)<south)continue;
        const i=header+(record-1)*stride;
        if(dbf[i]!==32)continue;
        const height=Number(dbf.toString('ascii',i+column,i+column+width).trim());
        const parts=rec.readUInt32LE(44),points=rec.readUInt32LE(48);
        if(!(height>0 && height<700) || parts!==1)continue;
        assert.equal(rec.readUInt32LE(52),0);
        assert.equal(next,56+points*16);
        const ring:Point[]=[];
        for(let j=0;j<points;j++) {
          const [x,z]=local(rec.readDoubleLE(56+16*j),rec.readDoubleLE(64+16*j));
          ring.push([Math.round(x*100)/100,Math.round(z*100)/100]);
        }
        assert.deepEqual(ring.at(-1),ring[0]);
        yield {grid:entry.grid,record,height,ring};
      }
    }
    assert.equal(await complete,0);
    assert.equal(buf.length,0);
    assert.equal(record,count);
  }
}

// WGS84 to UTM 51N near Shanghai (USGS PP1395 equations 3-21, 8-9 and 8-10).
function utm([lon,lat]:Point):Point {
  const f=1/298.257223563,e2=f*(2-f),e4=e2**2,e6=e2**3,a=6378137,k=0.9996,rad=Math.PI/180;
  const p=lat*rad,s=Math.sin(p),c=Math.cos(p),t=Math.tan(p),T=t**2,E=e2/(1-e2),C=E*c*c,A=(lon-123)*rad*c;
  const N=a/Math.sqrt(1-e2*s*s);
  const M=a*((1-e2/4-3*e4/64-5*e6/256)*p-(3*e2/8+3*e4/32+45*e6/1024)*Math.sin(2*p)
    +(15*e4/256+45*e6/1024)*Math.sin(4*p)-35*e6/3072*Math.sin(6*p));
  return [500000+k*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*E)*A**5/120),
    k*(M+N*t*(A**2/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*E)*A**6/720))];
}

export async function heightRaster(dir:string,watched:Watch,origin:Point) {
  const spec=references.cnbh, path=join(dir,spec.file), receipt=join(dir,'crop.json');
  fileDigest(path,spec,watched);
  fileDigest(receipt,{bytes:1589,sha256:'d2dd59ba02a6d027f7fe21324d638f5b97b9e29e6cb9a93b8fb7620388947bf6'},watched);
  const crop=JSON.parse(readFileSync(receipt,'utf8'));
  assert.equal(crop.url,spec.url);
  assert.equal(crop.sha256,spec.sha256);
  assert.equal(crop.crs,'EPSG:32651');
  const sharp=createRequire(resolve(import.meta.dirname,'../../../core/package.json'))('sharp');
  const {data,info}=await sharp(path).raw({depth:'float'}).toBuffer({resolveWithObject:true});
  assert.equal(info.width,1280);
  assert.equal(info.height,1536);
  const {wgs84}=projection(origin);
  return {
    receipt:crop.receipt,
    cell:([x,z]:Point):Point=>{
      const [u,v]=utm(wgs84(x,z));
      // GeoTIFF ModelTiepoint and ModelPixelScale of the immutable crop.
      return [(u-348830)/10,(3459890-v)/10];
    },
    height:(x:number,z:number)=>{
      assert(x>=0 && z>=0 && x<info.width && z<info.height);
      return data.readFloatLE((z*info.width+x)*4*info.channels);
    },
  };
}
