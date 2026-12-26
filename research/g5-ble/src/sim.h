#ifndef G5_SIM_H
#define G5_SIM_H
#include <stdint.h>
#include <stdbool.h>

enum { CLIENTS=2, QUEUE_CAP=6 };
typedef struct {uint32_t value; uint8_t state;} Event;
typedef struct {
    bool used, subscribed, ready, in_round, pending_ack;
    uint16_t handle;
    uint32_t txsn, rxsn, result_sn, ack_count;
    /* Each logical channel has independent receive and transmit cursors. */
    uint8_t rx[32], rx_len, rx_at;
    Event queue[QUEUE_CAP];
    uint8_t head, count, frame[32], fragment, length;
    uint16_t faults;
} Peer;
typedef struct {
    Peer peer[CLIENTS];
    uint8_t mac[6];           /* least significant byte first, like the WCH API */
    uint8_t stage, next_index;
    uint32_t since, target_ms;
} Demo;
typedef bool (*Notify)(uint16_t, const uint8_t *, uint8_t);
void sim_init(Demo *, const uint8_t mac[6]);
Peer *sim_find(Demo *,uint16_t);
Peer *sim_join(Demo *,uint16_t);
void sim_leave(Demo *, uint16_t);
void sim_subscribe(Peer *,bool);
void sim_write(Demo *, Peer *, const uint8_t *, uint16_t);
bool sim_start(Demo *,uint32_t now_ms);
void sim_tick(Demo *,uint32_t now_ms,Notify);
unsigned sim_active(const Demo *,bool ready_only);
#endif
