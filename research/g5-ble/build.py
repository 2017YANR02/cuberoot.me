"""Build the WeAct CH592F binary without installing an IDE. Run in a working copy."""
from pathlib import Path
import os,sys,subprocess as sp,shutil,hashlib
if not __debug__:
    sys.exit("Validation requires Python without -O")
here=Path(__file__).resolve().parent
root=here.parents[1]
os.chdir(here)
sdk=Path(os.environ.get("CH592_EXAM",root/".tmp/cache/g5-ble/ch592-d839fa17492cc62d29eef2d2b7e44a6725a23e32/EVT/EXAM"))
prefix=os.getenv("CROSS_COMPILE","riscv-none-elf-")
if (Path('tc/bin')/'riscv-none-elf-gcc').exists() and "CROSS_COMPILE" not in os.environ:
    prefix=str(Path("tc/bin").resolve()/"riscv-none-elf-")
def call(op,*args,output=False):
    cmd=[prefix+op,*map(str,args)]
    if output:return sp.check_output(cmd,text=True)
    sp.run(cmd,check=True)
if not shutil.which(prefix+"gcc"):sys.exit("Set CROSS_COMPILE to the full path and prefix, e.g. /opt/xpack/bin/riscv-none-elf-")
print(call('gcc','--version',output=True).splitlines()[0],flush=True)
out=root/'.tmp/scratch/g5-ble/build';out.mkdir(parents=True,exist_ok=True)
if not (sdk/'SRC/Ld/Link.ld').is_file():
    sys.exit("Missing WCH SDK. See DEVELOPMENT.md or set CH592_EXAM to its absolute EVT/EXAM path.")
stem=out/'G5-CH592F-v01'
elf=stem.with_suffix('.elf');binary=stem.with_suffix('.bin');hexfile=stem.with_suffix('.hex')
# Use the WCH RAM placement and entry sequence, reserving extra stack space for
# protocol callbacks. All program sections are written to the user flash region.
ld=out/'Link.ld'
orig=(sdk/'SRC/Ld/Link.ld').read_bytes()
assert b'__stack_size = 512;' in orig
ld.write_bytes(orig.replace(b'__stack_size = 512;',b'__stack_size = 3072;'))
src=[Path("src/main.c"),Path("src/sim.c"),Path("src/vendor/aes.c")]
src+=[sdk/i for i in ['SRC/Startup/startup_CH592.S','BLE/LIB/ble_task_scheduler.S','SRC/RVMSIS/core_riscv.c','BLE/HAL/MCU.c','BLE/HAL/RTC.c']]
src+=[sdk/'SRC/StdPeriphDriver'/('CH59x_'+name+'.c') for name in ('adc','clk','gpio','flash','pwr','sys')]
inc=['-Isrc']+['-I'+str(sdk/i) for i in ('SRC/StdPeriphDriver/inc','SRC/RVMSIS','BLE/HAL/include','BLE/LIB')]
isa=['-march=rv32imac_zicsr_zifencei','-mabi=ilp32','-mcmodel=medany','-msmall-data-limit=8','-mno-save-restore','-mstrict-align']
defs=['-DINT_SOFT=1','-DCLK_OSC32K=0','-DBLE_SNV=0','-DPERIPHERAL_MAX_CONNECTION=2','-DCENTRAL_MAX_CONNECTION=0',
      '-DBLE_MEMHEAP_SIZE=9216','-DBLE_BUFF_NUM=8','-DBLE_BUFF_MAX_LEN=27','-DBLE_TX_NUM_EVENT=2',
      '-DFREQ_SYS=60000000','-DCBC=0','-DCTR=0','-DECB=1']
opts=['-Os','-ffunction-sections','-fdata-sections','-fno-common','-fno-strict-aliasing','-fno-unwind-tables','-fno-asynchronous-unwind-tables']
objs=[]
for f in src:
    obj=out/(f.stem+'.o');objs.append(obj)
    flags=['-std=gnu11'] if f.suffix=='.c' else []
    if f.parent==Path('src'):flags+=['-Wall','-Wextra','-Werror','-Wno-unused-parameter']
    call('gcc',*isa,*opts,*defs,*inc,*flags,'-c',f,'-o',obj)
libs=[sdk/"BLE/LIB/LIBCH59xBLE.a",sdk/"SRC/StdPeriphDriver/libISP592.a"]
call('gcc',*isa,*opts,'-nostartfiles','--specs=nano.specs','--specs=nosys.specs',
     '-T',ld,'-Wl,--gc-sections,--print-memory-usage,--build-id=none,-Map='+str(stem.with_suffix('.map')),
     *objs,'-Wl,--start-group',*libs,'-lc','-lgcc','-lnosys','-Wl,--end-group','-o',elf)
call('objcopy','-O','ihex',elf,hexfile)
call('objcopy','-O','binary',elf,binary)
syms={}
for l in call('nm','-n',elf,output=True).splitlines():
    p=l.split()
    if len(p)==3: syms[p[2]]=int(p[0],16)
assert syms['_start']==0 and syms['_eusrstack']==0x20006800
assert syms['_eusrstack']-syms['_ebss']>=3072
data=binary.read_bytes()
assert 1024<len(data)<448*1024
# Parse Intel HEX independently, validate checksums, compare every flash byte.
seen=set();upper=0;eof=False
for line in hexfile.read_text().splitlines():
    assert not eof and line.startswith(':')
    b=bytes.fromhex(line[1:]);assert not sum(b)%256 and len(b)==b[0]+5
    n=b[0];t=b[3];addr=int.from_bytes(b[1:3],'big');payload=b[4:-1]
    if t==0:
        pos=upper+addr
        assert pos+n<=len(data) and data[pos:pos+n]==payload
        seen.update(range(pos,pos+n))
    elif t in (2,4):upper=int.from_bytes(payload,'big')<<(4 if t==2 else 16)
    elif t==1:eof=True
    else:assert t in (3,5)
assert eof and 0 in seen and len(data)-1 in seen
assert all(i in seen or b==0 for i,b in enumerate(data))
# Check vector table entries against the selected WCH library and interrupt handlers.
off=syms['_highcode_lma']+syms['_vector_base']-syms['_highcode_vma_start']
for handler in ('LLE_IRQHandler','BB_IRQHandler','RTC_IRQHandler','Ecall_M_Mode_Handler'):
    h=syms[handler];assert h.to_bytes(4,'little') in data[off:off+0x100],handler
assert b'QY-Adapter-G5-' in data
for id in [1,2]:
    assert bytes.fromhex('d0079b5f8000018001100000')+bytes([id,0,0,0]) in data
print('PASS flash map, IRQ entries, UUIDs and Intel HEX checksums. Bytes:',len(data),'RAM between BSS and top:',syms['_eusrstack']-syms['_ebss'])
for f in (hexfile,binary):print(hashlib.sha256(f.read_bytes()).hexdigest(),f.name)

if "--verify-v01" in sys.argv:
    reference=here/"firmware"/hexfile.name
    expected="1f6a8a723cf24ebebfcc063da7399f61b101067000a8430bdcfa3a80956fb035"
    if hashlib.sha256(reference.read_bytes()).hexdigest()!=expected or hexfile.read_bytes()!=reference.read_bytes():
        sys.exit("v0.1 build or checked-in firmware differs from the verified reference")
    print("PASS v0.1 HEX matches the checked-in image byte for byte")
