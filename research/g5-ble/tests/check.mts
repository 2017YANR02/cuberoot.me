/* Run using tsx. Receivers are the real CubeRoot session and the upstream
 * csTimer QiYi driver; OS/device GATT is simulated. No radio hardware required. */
import { createCipheriv,createDecipheriv,createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
const root=fileURLToPath(new URL("../../../",import.meta.url));
const driver=readFileSync(resolve(root,".tmp/cache/g5-ble/cstimer.js"));
assert.equal(createHash("sha256").update(driver).digest("hex"),"9d61153d9545440bffe18a7412558e42750f56f96349a9e34d5c1b7159b15127");
const dir=resolve(root,"core/packages/shared/src/timer/external");
const {startQiyiTimer}=await import(dir+"/session.ts");
const {crc16Modbus}=await import(dir+"/crc.ts");
const {qiyiTimerMacFromName}=await import(dir+"/qiyi-mac.ts");
const {QIYI_TIMER_SERVICE:service,QIYI_TIMER_WRITE_CHAR:wr,QIYI_TIMER_READ_CHAR:nt}=await import(dir+"/qiyi.ts");
const child=spawn(resolve(root,".tmp/scratch/g5-ble/port"),[],{stdio:['pipe','pipe','inherit']});
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
let serial=Promise.resolve();
const rx=new Map();
function cmd(str){
    const run=async()=>{
        child.stdin.write(str+"\n");let out='';
        for(;;){
            const {value:l,done}=await lines.next();
            if(done)throw Error('firmware port terminated');
            if(l===".")return out;
            const [type,h,hex]=l.split(' ');
            if(type==='N'){
              let a=Uint8Array.from(Buffer.from(hex,'hex'));
              rx.get(Number(h))(new DataView(a.buffer));
            }else out=l;
        }
    };
    const p=serial.then(run);serial=p.then(()=>{});return p;
}
const write=(h,bytes)=>cmd('write '+h+' '+Buffer.from(bytes).toString('hex'));
const name="QY-Adapter-G5-1234", alias=qiyiTimerMacFromName(name);
assert.equal(alias,'CC:A8:00:00:12:34');
const a=[], b=[];
async function cube(){
    await cmd("join 0");
    return await startQiyiTimer({subscribe:async cb=>{rx.set(0,cb);return async()=>{}},
      write:async value=>{await write(0,value)}},e=>a.push(e),{mac:alias});
}
async function cs(){
    await cmd('join 9');
    let model;
    const bt={ CONST:Object.fromEntries(['IDLE','GET_SET','RUNNING','STOPPED','FINISHED','INSPECTION','DISCONNECT'].map(x=>[x,x])),
      crc16modbus:d=>crc16Modbus(Uint8Array.from(d)),regCubeModel:m=>{model=m},callback:e=>b.push(e),
      waitForAdvs:async()=>new Map([[0x0504,new DataView(new Uint8Array([0x34,0x12,0x78,0x56,0x34,0x12]).buffer)]]),
      findUUID:(cs,u)=>cs.find(c=>c.uuid===u), dataViewToBytes:v=>Array.from(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
    };
    const $={aes128:key=>{
        const apply=(bytes,fn)=>{const c=fn("aes-128-ecb",Buffer.from(key),null);c.setAutoPadding(false);
            bytes.splice(0,bytes.length,...Buffer.concat([c.update(Buffer.from(bytes)),c.final()]));};
        return {encrypt:d=>apply(d,createCipheriv),decrypt:d=>apply(d,createDecipheriv)};
    }};
    runInNewContext(driver.toString('utf8'),{execMain:fn=>fn(),BluetoothTimer:bt,DataView,Uint8Array,$,giikerutil:{log:()=>{},reqMacAddr:(_a,_b,m,f)=>m||f}});
    assert(model.prefix.some(p=>name.startsWith(p)));
    const chars=[{uuid:wr,writeValue:async value=>{await write(9,value)}},
        {uuid:nt,addEventListener:(type,f)=>rx.set(9,value=>f({target:{value}})),startNotifications:async()=>{}}];
    await model.init({name,gatt:{connect:async()=>({getPrimaryService:async s=>{assert.equal(s,service);return {getCharacteristics:async()=>chars}}})}});
}
const advance=async ms=>{await cmd('advance '+ms);await new Promise(r=>setImmediate(r));await serial;};
const times=arr=>arr.filter(e=>e.state==='STOPPED').map(e=>e.solveTime);
const press=async ok=>assert.equal(await cmd('press 0'),'P '+Number(ok));
try{
    await press(false);await cube();await advance(100);
    assert.equal(await cmd("status 0"),"S 1 1 0 0 0");await press(true);await press(false);await advance(8400);
    assert.deepEqual(a.map(e=>e.state),["IDLE","IDLE","GET_SET","RUNNING","STOPPED"]);
    assert.deepEqual(times(a),[6382]);assert.equal(await cmd("status 0"),"S 1 1 1 0 0");
    console.log("PASS single / real CubeRoot session, idle, trigger lock, wraparound, result ACK");
    await cs();await cmd('join 10');await advance(100);assert.equal(await cmd("status 9"),"S 2 2 0 0 0");
    await press(true);await advance(9300);
    assert.deepEqual(times(a),[6382,7105]);assert.deepEqual(times(b),[7105]);
    assert.equal(await cmd("status 0"),'S 2 2 2 0 0');assert.equal(await cmd("status 9"),'S 2 2 1 0 0');
    console.log("PASS dual / real csTimer driver plus CubeRoot, 7105 ms, independent ACKs, capacity 2");
    await cmd('leave 9');await press(true);await advance(10500);
    assert.deepEqual(times(a),[6382,7105,8426]);assert.deepEqual(times(b),[7105]);
    await cs();await advance(120);await press(true);await advance(3200);await cmd('leave 0');await advance(5200);
    assert.deepEqual(times(b),[7105,5913]);assert.deepEqual(times(a),[6382,7105,8426]);
    console.log('PASS disconnect either link, hot reconnect and mid-solve disconnect');
    await press(true);await advance(2000);await cube();await advance(6600);
    assert.deepEqual(times(a),[6382,7105,8426]);assert.deepEqual(times(b),[7105,5913,6382]);
    await cmd('stall 9');await press(true);await advance(9800);
    assert.deepEqual(times(a),[6382,7105,8426,7105]);assert.deepEqual(times(b),[7105,5913,6382]);
    await cmd('stall 65535');await advance(500);assert.deepEqual(times(b),[7105,5913,6382,7105]);
    await cmd('unsub 9');await advance(60000);assert.equal(await cmd('status 9'),'S 2 1 0 0 0');
    assert.equal(times(a).length,4);assert.equal(times(b).length,4);
    console.log('PASS late join, TX pressure on one client, unsubscribe, no auto-recording and no duplicate result');
}finally{const done=once(child,'exit');child.stdin.end();const [code]=await done;assert.equal(code,0);}
