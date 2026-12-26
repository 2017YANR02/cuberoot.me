/* WeAct CH592F Core Board V1.0. USBC power, no external wiring. */
#include "CONFIG.h"
#include "HAL.h"
#include "sim.h"
#include <string.h>
_Static_assert(PERIPHERAL_MAX_CONNECTION==CLIENTS,"BLE role limit must match app");
_Static_assert(BLE_BUFF_MAX_LEN>=27,"Need default ATT MTU");
__attribute__((aligned(4))) uint32_t MEM_BUF[BLE_MEMHEAP_SIZE/4];
static Demo demo;
static uint8_t task_id, init_error;
static uint32_t ms, last_ticks, residual;
static bool need_advert;
enum { START_EVT=1, POLL_EVT=2, ADV_EVT=4 };
static uint8_t name[]="QY-Adapter-G5-0000";
static uint8_t adv[9+sizeof(name)-1]={
    2, GAP_ADTYPE_FLAGS, GAP_ADTYPE_FLAGS_GENERAL|GAP_ADTYPE_FLAGS_BREDR_NOT_SUPPORTED,
    3, GAP_ADTYPE_16BIT_COMPLETE,0x50,0xfd,
    sizeof(name), GAP_ADTYPE_LOCAL_NAME_COMPLETE
};
static uint8_t scan[10]={9,GAP_ADTYPE_MANUFACTURER_SPECIFIC,0x04,0x05};
_Static_assert(sizeof adv<=31,"Name overflow");
static const uint8_t svc_uuid[]={0x50,0xfd};
#define CHANNEL(id) {0xd0,7,0x9b,0x5f,0x80,0,1,0x80,1,0x10,0,0,id,0,0,0}
static const uint8_t wr_uuid[]=CHANNEL(1),nt_uuid[]=CHANNEL(2);
static const gattAttrType_t service={ATT_BT_UUID_SIZE,svc_uuid};
static uint8_t wr_prop=GATT_PROP_WRITE|GATT_PROP_WRITE_NO_RSP,nt_prop=GATT_PROP_NOTIFY;
static uint8_t wr_value[20],nt_value[20];
static gattCharCfg_t config[GATT_MAX_NUM_CONN];
enum { WR=2,NT=4,CCC=5 };
static gattAttribute_t attrs[]={
    {{ATT_BT_UUID_SIZE,primaryServiceUUID},GATT_PERMIT_READ,0,(uint8_t*)&service},
    {{ATT_BT_UUID_SIZE,characterUUID},GATT_PERMIT_READ,0,&wr_prop},
    {{ATT_UUID_SIZE,wr_uuid},GATT_PERMIT_WRITE,0,wr_value},
    {{ATT_BT_UUID_SIZE,characterUUID},GATT_PERMIT_READ,0,&nt_prop},
    {{ATT_UUID_SIZE,nt_uuid},0,0,nt_value},
    {{ATT_BT_UUID_SIZE,clientCharCfgUUID},GATT_PERMIT_READ|GATT_PERMIT_WRITE,0,(uint8_t*)config}
};
static bStatus_t read_attr(uint16_t h,gattAttribute_t *a,uint8_t *dst,uint16_t *n,
                            uint16_t off,uint16_t cap,uint8_t method){
    (void)method;
    *n=0;
    if(a->handle!=attrs[CCC].handle)return ATT_ERR_ATTR_NOT_FOUND;
    if(off>2)return ATT_ERR_INVALID_OFFSET;
    uint16_t state=GATTServApp_ReadCharCfg(h,config);
    while(off+*n<2 && *n<cap){
        dst[*n]=(uint8_t)(state>>(8*(off+*n))); ++*n;
    }
    return SUCCESS;
}
static bStatus_t write_attr(uint16_t h,gattAttribute_t *a,uint8_t *src,uint16_t n,
                             uint16_t off,uint8_t method){
    (void)method;
    if(off)return ATT_ERR_INVALID_OFFSET;
    Peer *p=sim_find(&demo,h);
    if(!p)return ATT_ERR_UNLIKELY;
    if(a->handle==attrs[CCC].handle){
        bStatus_t ret=GATTServApp_ProcessCCCWriteReq(h,a,src,n,off,GATT_CLIENT_CFG_NOTIFY);
        if(ret==SUCCESS)sim_subscribe(p,(GATTServApp_ReadCharCfg(h,config)&GATT_CLIENT_CFG_NOTIFY)!=0);
        return ret;
    }
    if(a->handle!=attrs[WR].handle)return ATT_ERR_WRITE_NOT_PERMITTED;
    if(!n||n>20)return ATT_ERR_INVALID_VALUE_SIZE;
    sim_write(&demo,p,src,n);return SUCCESS;
}
static gattServiceCBs_t profile={read_attr,write_attr,NULL};
static bool notify(uint16_t h,const uint8_t *data,uint8_t n){
    if(!(GATTServApp_ReadCharCfg(h,config)&GATT_CLIENT_CFG_NOTIFY))return false;
    attHandleValueNoti_t packet={0};
    packet.handle=attrs[NT].handle;packet.len=n;
    packet.pValue=GATT_bm_alloc(h,ATT_HANDLE_VALUE_NOTI,n,NULL,0);
    if(!packet.pValue)return false;
    memcpy(packet.pValue,data,n);
    if(GATT_Notification(h,&packet,FALSE)==SUCCESS)return true;
    GATT_bm_free((gattMsg_t*)&packet,ATT_HANDLE_VALUE_NOTI);return false;
}
static void advertise_if_room(void){
    need_advert=sim_active(&demo,false)<CLIENTS;
    if(need_advert)tmos_start_task(task_id,ADV_EVT,MS1_TO_SYSTEM_TIME(80));
}
static void disconnected(uint16_t h){
    GATTServApp_InitCharCfg(h,config);
    sim_leave(&demo,h);advertise_if_room();
}
static void link_event(uint16_t h,uint8_t change){
    if(change==LINKDB_STATUS_UPDATE_REMOVED && sim_find(&demo,h))disconnected(h);
}
static void role_event(gapRole_States_t state,gapRoleEvent_t *event){
    if((state&GAPROLE_STATE_ADV_MASK)==GAPROLE_ERROR)init_error=1;
    if(!event)return;
    if(event->gap.opcode==GAP_LINK_ESTABLISHED_EVENT){
        const uint16_t h=event->linkCmpl.connectionHandle;
        if(event->linkCmpl.hdr.status==SUCCESS && !sim_join(&demo,h))
            GAPRole_TerminateLink(h);
        /* First connection stops legacy advertising. Re-enable only with free capacity. */
        advertise_if_room();
    }else if(event->gap.opcode==GAP_LINK_TERMINATED_EVENT){
        disconnected(event->linkTerminate.connectionHandle);
    }else if(event->gap.opcode==GAP_MAKE_DISCOVERABLE_DONE_EVENT){
        if(event->gap.hdr.status!=SUCCESS)advertise_if_room();
    }
}
static gapRolesCBs_t roles={role_event,NULL,NULL};
static gapBondCBs_t bond={0};
static void poll_button_led(void){
    /* PB22 is pulled low by BOOT. Require a stable release before each press. */
    static uint8_t history=0;
    static bool latched=true;
    history=(uint8_t)(((history<<1)|(GPIOB_ReadPortPin(GPIO_Pin_22)?1:0))&7);
    if(history==7)latched=false;
    if(!history && !latched){latched=true;(void)sim_start(&demo,ms);}
    sim_tick(&demo,ms,notify);
    unsigned ready=sim_active(&demo,true),links=sim_active(&demo,false);
    unsigned pos=ms%1600;
    bool on;
    if(init_error)on=(pos<600 && (pos%150)<65);
    else if(demo.stage)on=ms%200<100;
    else if(links!=ready)on=ms%1000<500;
    else if(ready==2)on=pos<180 || (pos>=340 && pos<520);
    else if(ready==1)on=true;
    else on=pos<65;
    if(on)GPIOA_ResetBits(GPIO_Pin_8);else GPIOA_SetBits(GPIO_Pin_8);
}
static uint16_t app_event(uint8_t task,uint16_t events){
    if(events&SYS_EVENT_MSG){
        uint8_t *m=tmos_msg_receive(task);
        if(m)tmos_msg_deallocate(m);
        return events^SYS_EVENT_MSG;
    }
    if(events&START_EVT){
        if(GAPRole_PeripheralStartDevice(task,&bond,&roles)!=SUCCESS)init_error=1;
        last_ticks=TMOS_GetSystemClock();
        if(tmos_start_reload_task(task,POLL_EVT,MS1_TO_SYSTEM_TIME(10))!=SUCCESS)init_error=1;
        return events^START_EVT;
    }
    if(events&ADV_EVT){
        if(need_advert && sim_active(&demo,false)<CLIENTS){
            uint8_t yes=TRUE;
            if(GAPRole_SetParameter(GAPROLE_ADVERT_ENABLED,sizeof yes,&yes)!=SUCCESS)
                tmos_start_task(task,ADV_EVT,MS1_TO_SYSTEM_TIME(250));
            else need_advert=false;
        }
        return events^ADV_EVT;
    }
    if(events&POLL_EVT){
        /* 625 microseconds per TMOS tick. Difference first, so wrap is harmless. */
        uint32_t now=TMOS_GetSystemClock();
        residual+=(now-last_ticks)*5u;last_ticks=now;
        ms+=residual/8u;residual%=8u;
        poll_button_led();
        return events^POLL_EVT;
    }
    return 0;
}
static void check(bStatus_t code){if(code!=SUCCESS)init_error=1;}
static void setup(void){
    static const char hex[]="0123456789ABCDEF";
    uint8_t mac[8] __attribute__((aligned(4)))={0};
    GetMACAddress(mac);
    sim_init(&demo,mac);
    for(unsigned i=0;i<4;i++)
        name[sizeof name-5+i]=hex[(mac[1-i/2]>>(i%2?0:4))&15];
    memcpy(adv+9,name,sizeof name-1);memcpy(scan+4,mac,6);
    task_id=TMOS_ProcessEventRegister(app_event);
    uint8_t yes=TRUE,no=FALSE,no_pair=GAPBOND_PAIRING_MODE_NO_PAIRING;
    uint16_t lo=24,hi=40;
    check(GAPRole_SetParameter(GAPROLE_ADVERT_ENABLED,1,&yes));
    check(GAPRole_SetParameter(GAPROLE_ADVERT_DATA,sizeof adv,adv));
    check(GAPRole_SetParameter(GAPROLE_SCAN_RSP_DATA,sizeof scan,scan));
    check(GAPRole_SetParameter(GAPROLE_MIN_CONN_INTERVAL,2,&lo));
    check(GAPRole_SetParameter(GAPROLE_MAX_CONN_INTERVAL,2,&hi));
    check(GAP_SetParamValue(TGAP_DISC_ADV_INT_MIN,160));
    check(GAP_SetParamValue(TGAP_DISC_ADV_INT_MAX,160));
    check(GAPBondMgr_SetParameter(GAPBOND_PERI_PAIRING_MODE,1,&no_pair));
    check(GAPBondMgr_SetParameter(GAPBOND_PERI_BONDING_ENABLED,1,&no));
    check(GGS_AddService(GATT_ALL_SERVICES));
    check(GATTServApp_AddService(GATT_ALL_SERVICES));
    check(GGS_SetParameter(GGS_DEVICE_NAME_ATT,sizeof name-1,name));
    GATTServApp_InitCharCfg(INVALID_CONNHANDLE,config);
    check(linkDB_Register(link_event));
    check(GATTServApp_RegisterService(attrs,GATT_NUM_ATTRS(attrs),GATT_MAX_ENCRYPT_KEY_SIZE,&profile));
    tmos_set_event(task_id,START_EVT);
}
__HIGH_CODE __attribute__((noinline,noreturn)) static void run(void){
    for(;;)TMOS_SystemProcess();
}
int main(void){
    SetSysClock(CLK_SOURCE_PLL_60MHz);
    GPIOA_SetBits(GPIO_Pin_8);
    GPIOA_ModeCfg(GPIO_Pin_8,GPIO_ModeOut_PP_5mA);
    GPIOB_ModeCfg(GPIO_Pin_22,GPIO_ModeIN_PU);
    CH59x_BLEInit();
    HAL_Init();
    check(GAPRole_PeripheralInit());
    setup();
    run();
}
