/* A standalone synthetic timer for testing the documented CubeRoot/csTimer adapter path.
 * No physical timer, recorded solves or user data are read. */
#include "sim.h"
#include "vendor/aes.h"
#include <string.h>
static struct AES_ctx codec;
static const uint16_t demo_ms[]={6382,7105,8426,5913};
enum {IDLE=0,SET=2,RUN=3,RESULT=5};
enum {REST,RESETTING,ARMED,RUNNING,HOLD};
static uint16_t crc16(const uint8_t *p,unsigned n) {
    uint16_t x=0xffff;
    while(n--) { x^=*p++; for(int i=0;i<8;i++) x=(x>>1)^((x&1)?0xa001:0); }
    return x;
}
static uint16_t rd16(const uint8_t *p){return (uint16_t)((p[0]<<8)|p[1]);}
static uint32_t rd32(const uint8_t *p){return ((uint32_t)rd16(p)<<16)|rd16(p+2);}
static void put16(uint8_t *p,uint16_t v){p[0]=(uint8_t)(v>>8);p[1]=(uint8_t)v;}
static void put32(uint8_t *p,uint32_t v){put16(p,(uint16_t)(v>>16));put16(p+2,(uint16_t)v);}
void sim_init(Demo *d,const uint8_t mac[6]){
    memset(d,0,sizeof(*d)); memcpy(d->mac,mac,6);
    uint8_t protocol_key[16]; memset(protocol_key,0x77,sizeof protocol_key);
    AES_init_ctx(&codec,protocol_key);
}
Peer *sim_find(Demo *d,uint16_t h){
    for(int i=0;i<CLIENTS;i++) if(d->peer[i].used && d->peer[i].handle==h) return &d->peer[i];
    return NULL;
}
Peer *sim_join(Demo *d,uint16_t h){
    Peer *p=sim_find(d,h); if(p)return p;
    for(int i=0;i<CLIENTS;i++)if(!d->peer[i].used){
        p=&d->peer[i]; *p=(Peer){.used=true,.handle=h};return p;
    }
    return NULL;
}
void sim_leave(Demo *d,uint16_t h){
    Peer *p=sim_find(d,h); if(p) *p=(Peer){0};
    if(!sim_active(d,false))d->stage=REST;
}
void sim_subscribe(Peer *p,bool enabled){
    if(p && p->subscribed!=enabled)
        *p=(Peer){.used=true,.handle=p->handle,.subscribed=enabled};
}
unsigned sim_active(const Demo *d,bool ready_only){
    unsigned n=0;
    for(int i=0;i<CLIENTS;i++) n+=ready_only ? d->peer[i].ready : d->peer[i].used;
    return n;
}
static void enqueue(Peer *p,uint8_t state,uint32_t ms){
    if(p->count==QUEUE_CAP) {++p->faults;return;}
    p->queue[(p->head+p->count)%QUEUE_CAP]=(Event){.state=state,.value=ms};
    ++p->count;
}
static void receive(Demo *d,Peer *p){
    const uint8_t *m=p->rx; unsigned n=p->rx_len;
    if(n<14 || n!=14u+rd16(m+10) || rd16(m+n-2)!=crc16(m,n-2)) {++p->faults;return;}
    const uint16_t cmd=rd16(m+8);
    const uint8_t hi[]={0,0,0,0,0,33,8,0,1,5,90};
    if(cmd==1 && n==31 && !memcmp(m+12,hi,sizeof hi)){
        /* The clients derive a logical address from the name if scanning hides
           the manufacturer record. Do not replace the radio's factory address. */
        const uint8_t alias[]={d->mac[0],d->mac[1],0,0,0xa8,0xcc};
        if(memcmp(m+23,d->mac,6) && memcmp(m+23,alias,6)){++p->faults;return;}
        p->rxsn=rd32(m);
        if(!p->ready){p->ready=true;enqueue(p,IDLE,0);}
    }else if(cmd==0x1003 && n==15 && m[12]==0 && p->pending_ack && rd32(m+4)==p->result_sn){
        p->pending_ack=false; p->rxsn=rd32(m); ++p->ack_count;
    }
}
void sim_write(Demo *d,Peer *p,const uint8_t *data,uint16_t len){
    if(!p||!p->subscribed||!len)return;
    if(data[0]==0){
        p->rx_at=0;p->rx_len=0;
        if(len!=20 || data[1]<16 || data[1]>34 || data[2]!=0x40 || data[3]!=0) {++p->faults;return;}
        p->rx_len=data[1]-2;data+=4;
    }else{
        if(len!=17 || data[0]!=1 || p->rx_at!=16 || p->rx_len<=16){
            p->rx_at=0;p->rx_len=0;++p->faults;return;
        }
        ++data;
    }
    memcpy(p->rx+p->rx_at,data,16);
    AES_ECB_decrypt(&codec,p->rx+p->rx_at);
    p->rx_at+=16;
    if(p->rx_at>=p->rx_len){
        receive(d,p);p->rx_at=p->rx_len=0;
    }
}
static void frame(Peer *p){
    const Event e=p->queue[p->head]; const bool result=e.state==RESULT;
    uint8_t *m=p->frame;
    memset(m,1,32);
    put32(m,++p->txsn);put32(m+4,p->rxsn);put16(m+8,0x1003);
    const uint8_t n=result?16:9;
    put16(m+10,n);m[12]=m[13]=result?1:4;put16(m+14,n-4);
    if(result){
        put32(m+16,0);put32(m+20,e.value);put32(m+24,0);
    }else{
        m[16]=e.state;put32(m+17,e.value);
    }
    put16(m+12+n,crc16(m,12+n));p->length=n+14;
    AES_ECB_encrypt(&codec,m);AES_ECB_encrypt(&codec,m+16);
}
static void drain(Peer *p,Notify send){
    if(!p->ready||!p->count)return;
    if(!p->length)frame(p);
    uint8_t pkt[20]={0,(uint8_t)(p->length+2),0x40,0};
    const uint8_t prefix=p->fragment?1:4;
    pkt[0]=p->fragment;
    memcpy(pkt+prefix,p->frame+16*p->fragment,16);
    if(!send(p->handle,pkt,prefix+16))return; /* transient TX pressure on this link only */
    if(!p->fragment){p->fragment=1;return;}
    if(p->queue[p->head].state==RESULT){
        /* csTimer records every result. Never replay an accepted packet on a
           missing application ACK. BLE already retries at the link layer. */
        p->result_sn=p->txsn; p->pending_ack=true;
    }
    p->length=0;p->fragment=0;--p->count;p->head=(p->head+1)%QUEUE_CAP;
}
static void post(Demo *d,uint8_t state,uint32_t ms){
    for(int i=0;i<CLIENTS;i++)if(d->peer[i].in_round)enqueue(&d->peer[i],state,ms);
}
bool sim_start(Demo *d,uint32_t now){
    if(d->stage!=REST || !sim_active(d,true))return false;
    bool accept=false;
    for(int i=0;i<CLIENTS;i++){
        Peer *p=&d->peer[i];
        p->in_round=p->ready && p->count<=QUEUE_CAP-4;
        if(p->in_round){p->pending_ack=false;accept=true;}
    }
    if(!accept)return false;
    d->stage=RESETTING;d->since=now;d->target_ms=demo_ms[d->next_index];
    d->next_index=(d->next_index+1)%(sizeof demo_ms/sizeof *demo_ms);
    post(d,IDLE,0);
    return true;
}
void sim_tick(Demo *d,uint32_t now,Notify send){
    uint32_t elapsed=now-d->since;
    if(d->stage==RESETTING && elapsed>=250){
        d->stage=ARMED;d->since=now;post(d,SET,0);
    }else if(d->stage==ARMED && elapsed>=600){
        d->stage=RUNNING;d->since=now;post(d,RUN,0);
    }else if(d->stage==RUNNING && elapsed>=d->target_ms){
        d->stage=HOLD;d->since=now;post(d,RESULT,d->target_ms);
        for(int i=0;i<CLIENTS;i++)d->peer[i].in_round=false;
    }else if(d->stage==HOLD && elapsed>=700)d->stage=REST;
    for(int i=0;i<CLIENTS;i++)drain(&d->peer[i],send);
}
