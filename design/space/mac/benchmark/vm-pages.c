// A single kernel snapshot distinguishes inactive file pages from anonymous
// pages that are actually active. Use page counts, as in vm_stat.
#include <mach/mach.h>
#include <sys/sysctl.h>
#include <inttypes.h>
#include <stddef.h>
#include <stdio.h>

int main(void) {
#ifdef HOST_VM_INFO64_REV6_COUNT
    vm_statistics64_data_t vm = {0};
    mach_msg_type_number_t count = HOST_VM_INFO64_COUNT;
    host_t host = mach_host_self();
    vm_size_t pageSize;
    if (host_page_size(host, &pageSize) != KERN_SUCCESS ||
        host_statistics64(host, HOST_VM_INFO64, (host_info64_t)&vm, &count) != KERN_SUCCESS ||
        count * sizeof(integer_t) < offsetof(vm_statistics64_data_t, purgeable_wired_count) ||
        vm.free_count < vm.speculative_count) return 1;
    uint64_t floor = 0;
    size_t size = sizeof(floor);
    if (sysctlbyname("vm.vm_page_filecache_min", &floor, &size, NULL, 0) ||
        (size != sizeof(uint32_t) && size != sizeof(floor)) || !floor) return 1;
    printf("{\"bytes\":%" PRIu64 ",\"freePages\":%u,\"purgeablePages\":%u,"
           "\"fileBacked\":%u,\"speculative\":%u,\"inactive\":%u,"
           "\"inactiveFile\":%" PRIu64 ",\"cacheFloor\":%" PRIu64 ",\"swapouts\":%" PRIu64 "}\n",
           (uint64_t)pageSize, vm.free_count - vm.speculative_count,
           vm.purgeable_pageable_count < vm.purgeable_count ? (unsigned)vm.purgeable_pageable_count : vm.purgeable_count,
           vm.external_page_count, vm.speculative_count, vm.inactive_count,
           vm.inactive_external_count, floor, vm.swapouts);
    return 0;
#else
    return 1;
#endif
}
