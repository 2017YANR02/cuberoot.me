package main

import (
	"unsafe"

	"golang.org/x/sys/windows"
)

// All geometry is in 96-DPI logical pixels. Pointer events continue to use
// physical desktop coordinates regardless of which display hosts the dialog.
const (
	windowStyle  = 0xca0000
	clientWidth  = 520
	clientHeight = 324
)

var (
	gdi          = windows.NewLazySystemDLL("gdi32.dll")
	deleteObject = gdi.NewProc("DeleteObject")
	controls     []control
)

type control struct {
	handle, x, y, width, height uintptr
}

func enableHighDPI() {
	awareness := user.NewProc("SetProcessDpiAwarenessContext")
	if awareness.Find() == nil {
		// DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2
		if ok, _, _ := awareness.Call(^uintptr(3)); ok != 0 {
			return
		}
	}
	user.NewProc("SetProcessDPIAware").Call()
}

func windowDPI() uintptr {
	get := user.NewProc("GetDpiForWindow")
	if get.Find() == nil {
		if dpi, _, _ := get.Call(window); dpi != 0 {
			return dpi
		}
	}
	dc, _, _ := user.NewProc("GetDC").Call(window)
	defer user.NewProc("ReleaseDC").Call(window, dc)
	if dpi, _, _ := gdi.NewProc("GetDeviceCaps").Call(dc, 88); dpi != 0 {
		return dpi
	}
	return 96
}

func child(cls, name string, id, x, y, w, h, style uintptr) uintptr {
	ctrl, _, err := create.Call(0, uintptr(unsafe.Pointer(wide(cls))), uintptr(unsafe.Pointer(wide(name))), 0x50000000|style, 0, 0, 0, 0, window, id, 0, 0)
	if ctrl == 0 {
		panic(err)
	}
	controls = append(controls, control{ctrl, x, y, w, h})
	return ctrl
}

func resizeForDPI(dpi, suggested uintptr) {
	px := func(n uintptr) uintptr { return (n*dpi + 48) / 96 }
	// Compute the non-client area separately so the caption never consumes
	// space reserved for the last row of buttons.
	bounds := windows.Rect{Right: int32(px(clientWidth)), Bottom: int32(px(clientHeight))}
	adjust := user.NewProc("AdjustWindowRectExForDpi")
	if adjust.Find() == nil {
		adjust.Call(uintptr(unsafe.Pointer(&bounds)), windowStyle, 0, 0, dpi)
	} else {
		user.NewProc("AdjustWindowRectEx").Call(uintptr(unsafe.Pointer(&bounds)), windowStyle, 0, 0)
	}
	var origin windows.Rect
	if suggested != 0 {
		// WM_DPICHANGED supplies a RECT valid only for this callback.
		windows.NewLazySystemDLL("ntdll.dll").NewProc("RtlMoveMemory").Call(uintptr(unsafe.Pointer(&origin)), suggested, unsafe.Sizeof(origin))
	} else {
		user.NewProc("GetWindowRect").Call(window, uintptr(unsafe.Pointer(&origin)))
	}
	borderW := bounds.Right - bounds.Left - int32(px(clientWidth))
	borderH := bounds.Bottom - bounds.Top - int32(px(clientHeight))
	monitor, _, _ := user.NewProc("MonitorFromRect").Call(uintptr(unsafe.Pointer(&origin)), 2)
	var info struct {
		size          uint32
		monitor, work windows.Rect
		flags         uint32
	}
	info.size = uint32(unsafe.Sizeof(info))
	if ok, _, _ := user.NewProc("GetMonitorInfoW").Call(monitor, uintptr(unsafe.Pointer(&info))); ok != 0 {
		// Fit even if a low-resolution screen has a large custom scale.
		area := info.work
		w, h := area.Right-area.Left, area.Bottom-area.Top
		dpi = min(dpi, uintptr(max(1, w-borderW))*96/clientWidth, uintptr(max(1, h-borderH))*96/clientHeight)
		width, height := int32(px(clientWidth))+borderW, int32(px(clientHeight))+borderH
		if suggested == 0 {
			origin.Left = area.Left + (w-width)/2
			origin.Top = area.Top + (h-height)/2
		}
		origin.Left = max(area.Left, min(area.Right-width, origin.Left))
		origin.Top = max(area.Top, min(area.Bottom-height, origin.Top))
	}
	user.NewProc("SetWindowPos").Call(window, 0, uintptr(origin.Left), uintptr(origin.Top),
		px(clientWidth)+uintptr(borderW), px(clientHeight)+uintptr(borderH), 0x14) // SWP_NOACTIVATE | SWP_NOZORDER
	// Negative height selects character height rather than the whole font cell.
	next, _, err := gdi.NewProc("CreateFontW").Call(-px(18), 0, 0, 0, 400, 0, 0, 0, 1, 0, 0, 5, 0, uintptr(unsafe.Pointer(wide("Microsoft YaHei UI"))))
	if next == 0 {
		panic(err)
	}
	for _, c := range controls {
		send.Call(c.handle, 0x30, next, 0) // WM_SETFONT
		user.NewProc("MoveWindow").Call(c.handle, px(c.x), px(c.y), px(c.width), px(c.height), 1)
	}
	if font != 0 {
		deleteObject.Call(font)
	}
	font = next
}
