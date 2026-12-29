package main

import (
	"net/netip"
	"unsafe"

	"golang.org/x/sys/windows"
)

// Read Windows' local routing table only. No discovery packets, DNS lookups
// or external IP service. Before a Mac is specified, prefer the Wi-Fi LAN.
func localAddress(target string) string {
	dest, _ := netip.ParseAddr(target)
	var route uint32
	if dest.Is4() && dest.IsPrivate() {
		_ = windows.GetBestInterfaceEx(&windows.SockaddrInet4{Addr: dest.As4()}, &route)
	}
	const flags = windows.GAA_FLAG_INCLUDE_GATEWAYS | windows.GAA_FLAG_SKIP_DNS_SERVER |
		windows.GAA_FLAG_SKIP_MULTICAST | windows.GAA_FLAG_SKIP_ANYCAST
	size := uint32(15 * 1024)
	var first *windows.IpAdapterAddresses
	for {
		buf := make([]byte, size)
		first = (*windows.IpAdapterAddresses)(unsafe.Pointer(&buf[0]))
		err := windows.GetAdaptersAddresses(windows.AF_INET, flags, 0, first, &size)
		if err == nil {
			break
		}
		if err != windows.ERROR_BUFFER_OVERFLOW || size <= uint32(len(buf)) {
			return "本机 IP    暂时无法读取"
		}
	}
	best := -1
	text := "本机 IP    未连接局域网"
	for a := first; a != nil; a = a.Next {
		if a.OperStatus != windows.IfOperStatusUp || a.IfType == windows.IF_TYPE_SOFTWARE_LOOPBACK {
			continue
		}
		label := "本机 IP"
		priority := 0
		if a.IfType == windows.IF_TYPE_IEEE80211 {
			priority = 4
			label += "（Wi-Fi）"
		}
		if a.FirstGatewayAddress != nil {
			priority += 2
		}
		if route != 0 && a.IfIndex == route {
			priority += 8
		}
		for u := a.FirstUnicastAddress; u != nil; u = u.Next {
			addr, ok := netip.AddrFromSlice(u.Address.IP().To4())
			if !ok || !addr.IsPrivate() {
				continue
			}
			score := priority
			if netip.PrefixFrom(addr, int(u.OnLinkPrefixLength)).Contains(dest) {
				score++
			}
			if score > best {
				best = score
				text = label + "    " + addr.String()
			}
		}
	}
	return text
}

var localIPLabel uintptr
var lastAddress string

func refreshLocalAddress() {
	if localIPLabel == 0 {
		return
	}
	text := localAddress(macAddress())
	if text != lastAddress {
		user.NewProc("SetWindowTextW").Call(localIPLabel, uintptr(unsafe.Pointer(wide(text))))
		lastAddress = text
	}
}
