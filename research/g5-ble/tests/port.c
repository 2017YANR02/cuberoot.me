/* Line-based harness. Links the unmodified firmware state machine, with GATT replaced by a pipe. */
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include "sim.h"
static unsigned stalled=65535;
static bool send_packet(uint16_t h,const uint8_t *p,uint8_t n){
    if(h==stalled)return false;
    printf("N %u ",h);for(unsigned i=0;i<n;i++)printf("%02x",p[i]);puts("");return true;
}
int main(void){
    Demo d;uint8_t mac[6]={0x34,0x12,0x78,0x56,0x34,0x12};sim_init(&d,mac);
    char op[24],data[256];unsigned h;uint32_t now=UINT32_MAX-433;
    while(scanf("%23s %u",op,&h)==2){
        if(!strcmp(op,"join")){Peer *p=sim_join(&d,h);sim_subscribe(p,true);}
        else if(!strcmp(op,"leave"))sim_leave(&d,h);
        else if(!strcmp(op,"stall"))stalled=h;
        else if(!strcmp(op,"unsub"))sim_subscribe(sim_find(&d,h),false);
        else if(!strcmp(op,"press"))printf("P %d\n",sim_start(&d,now));
        else if(!strcmp(op,"advance")){for(unsigned t=0;t<h;t+=10){now+=10;sim_tick(&d,now,send_packet);}}
        else if(!strcmp(op,"write")){
            if(scanf("%255s",data)!=1)return 1;
            uint8_t b[128];size_t n=strlen(data)/2;
            for(size_t i=0;i<n;++i)if(sscanf(data+2*i,"%2hhx",b+i)!=1)return 2;
            sim_write(&d,sim_find(&d,h),b,n);
        }else if(!strcmp(op,"status")){
            Peer *p=sim_find(&d,h);
            printf("S %u %u %u %u %u\n",sim_active(&d,false),sim_active(&d,true),p?p->ack_count:0,p?p->pending_ack:0,p?p->faults:0);
        }else return 3;
        puts(".");fflush(stdout);
    }
    return 0;
}
