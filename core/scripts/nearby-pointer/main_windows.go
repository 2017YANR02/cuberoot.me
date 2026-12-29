package main

import (
	"context"
	"errors"
	"io"
	"net"
	"runtime"
	"strconv"
	"strings"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	user                                              = windows.NewLazySystemDLL("user32.dll")
	create                                            = user.NewProc("CreateWindowExW")
	send                                              = user.NewProc("SendMessageW")
	post                                              = user.NewProc("PostMessageW")
	mouse                                             = user.NewProc("mouse_event")
	metric                                            = user.NewProc("GetSystemMetrics")
	move                                              = user.NewProc("SetCursorPos")
	enable                                            = user.NewProc("EnableWindow")
	window, field, start, approve, stop, status, font uintptr
	current                                           *session
)

func wide(s string) *uint16 { return windows.StringToUTF16Ptr(s) }

type session struct {
	cancel                       context.CancelFunc
	events                       eventQueue
	allow                        chan struct{}
	deadline                     time.Time
	width, height                int
	code, allowed, ready, inside bool
	held                         [3]bool
	reason                       string // read on the UI thread only after events closes
}

func label(text string) {
	user.NewProc("SetWindowTextW").Call(status, uintptr(unsafe.Pointer(wide(text))))
}
func dimensions() (int, int) {
	w, _, _ := metric.Call(0)
	h, _, _ := metric.Call(1)
	return int(w), int(h)
}
func (s *session) button(i int, down bool) {
	if down == s.held[i] {
		return
	}
	s.held[i] = down
	flag := uintptr(2) << (2 * i)
	if !down {
		flag *= 2
	}
	mouse.Call(flag, 0, 0, 0, 0)
}
func (s *session) leave() {
	for i := range s.held {
		s.button(i, false)
	}
	s.inside = false
}
func finish(msg string) {
	if current != nil {
		user.NewProc("UnregisterHotKey").Call(window, 1)
		current.cancel()
		current.leave()
		current = nil
	}
	enable.Call(start, 1)
	enable.Call(field, 1)
	enable.Call(approve, 0)
	enable.Call(stop, 0)
	label(msg)
}
func macAddress() string {
	var buf [64]uint16
	user.NewProc("GetWindowTextW").Call(field, uintptr(unsafe.Pointer(&buf[0])), 64)
	return strings.TrimSpace(windows.UTF16ToString(buf[:]))
}
func begin() {
	if current != nil {
		return
	}
	refreshLocalAddress()
	ip := macAddress()
	if !privateIP(ip) {
		label("请输入 Mac 上显示的局域网 IPv4 地址。")
		return
	}
	ctx, cancel := context.WithCancel(context.Background())
	w, h := dimensions()
	s := &session{cancel: cancel, allow: make(chan struct{}, 1), width: w, height: h, deadline: time.Now().Add(2 * time.Minute)}
	current = s
	enable.Call(start, 0)
	enable.Call(field, 0)
	enable.Call(stop, 1)
	label("正在连接 " + ip + " …")
	go func() {
		defer cancel()
		defer func() {
			s.events.close()
			post.Call(window, 0x8001, 0, 0)
		}()
		err := connect(ctx, ip, w, h, s.allow, func(msg string) bool {
			wake, ok := s.events.push(msg)
			if wake {
				post.Call(window, 0x8001, 0, 0)
			}
			return ok
		})
		var networkError net.Error
		switch {
		case errors.Is(err, windows.WSAECONNREFUSED):
			s.reason = "连接被拒绝。请确认 Mac 显示“正在等待连接”，再点连接。"
		case errors.Is(err, windows.WSAETIMEDOUT), errors.As(err, &networkError) && networkError.Timeout():
			s.reason = "连接超时。请核对 Mac 地址和 Wi-Fi，确认网络允许设备互访。"
		case errors.Is(err, invalid):
			s.reason = "配对失败。请核对两端的 CubeRoot 版本后重试。"
		case errors.Is(err, io.EOF):
			s.reason = "连接已结束。如需继续，请重新连接并核对配对码。"
		default:
			s.reason = "无法连接到 Mac。请检查局域网和 IP 地址。"
		}
	}()
}

// All OS input and consent state live on the visible window's UI thread.
func (s *session) handle(msg string) bool {
	if !s.code {
		if !strings.HasPrefix(msg, "code ") || len(msg) != 11 {
			return false
		}
		s.code = true
		label("请核对两台电脑上的配对码    " + msg[5:] + "\r\n一致时才允许对方操作本机鼠标。")
		enable.Call(approve, 1)
		return true
	}
	if !s.ready {
		if msg != "ready" || !s.allowed {
			return false
		}
		s.ready = true
		if ok, _, _ := user.NewProc("RegisterHotKey").Call(window, 1, 6, 0x78); ok != 0 {
			label("正在共享鼠标。按 Ctrl + Shift + F9 或点击停止可断开。")
		} else {
			label("正在共享鼠标。点击停止或关闭窗口可断开。")
		}
		return true
	}
	if msg == "leave" {
		s.leave()
		return true
	}
	p := strings.Split(msg, " ")
	if len(p) != 3 {
		return false
	}
	x, e1 := strconv.Atoi(p[1])
	y, e2 := strconv.Atoi(p[2])
	if e1 != nil || e2 != nil {
		return false
	}
	switch p[0] {
	case "m":
		if x < 0 || x >= s.width || y < 0 || y >= s.height {
			return false
		}
		ok, _, _ := move.Call(uintptr(x), uintptr(y))
		if ok == 0 {
			return false
		}
		s.inside = true
	case "b":
		if !s.inside || x < 0 || x > 2 || y < 0 || y > 1 {
			return false
		}
		s.button(x, y == 1)
	case "w":
		if !s.inside || x < -20 || x > 20 || y < -20 || y > 20 {
			return false
		}
		if x != 0 {
			mouse.Call(0x1000, 0, 0, uintptr(-120*x), 0)
		}
		if y != 0 {
			mouse.Call(0x800, 0, 0, uintptr(120*y), 0)
		}
	default:
		return false
	}
	return true
}
func proc(hwnd, msg, w, l uintptr) uintptr {
	switch msg {
	case 0x02e0: // WM_DPICHANGED
		if window == hwnd && font != 0 && w&0xffff != 0 && l != 0 {
			resizeForDPI(w&0xffff, l)
		}
	case 0x312:
		finish("已停止控制。")
	case 0x111:
		switch w {
		case 1:
			begin()
		case 2:
			if s := current; s != nil && s.code && !s.allowed {
				s.allowed = true
				enable.Call(approve, 0)
				s.allow <- struct{}{}
				label("已同意，等待 Mac 选择屏幕方向。")
			}
		case 3:
			finish("已停止控制。")
		}
	case 0x8001, 0x113:
		if msg == 0x113 && w == 2 {
			if current == nil {
				refreshLocalAddress()
			}
			return 0
		}
		if s := current; s != nil {
			if !s.ready && time.Now().After(s.deadline) {
				finish("配对超时，请重新连接。")
				return 0
			}
			var batch [128]string
			events, closed := s.events.drain(batch[:0])
			if closed {
				finish(s.reason)
				return 0
			}
			for _, event := range events {
				if !s.handle(event) {
					finish("会话异常，已停止控制。请重新连接。")
					return 0
				}
			}
		}
	case 0x7e, 0x11, 0x218:
		if (msg != 0x218 || w == 4) && current != nil {
			finish("系统状态已改变，已断开。")
		}
		return 1
	case 2:
		finish("")
		user.NewProc("PostQuitMessage").Call(0)
	default:
		r, _, _ := user.NewProc("DefWindowProcW").Call(hwnd, msg, w, l)
		return r
	}
	return 0
}
func main() {
	runtime.LockOSThread()
	enableHighDPI()
	instance, _, _ := windows.NewLazySystemDLL("kernel32.dll").NewProc("GetModuleHandleW").Call(0)
	cursor, _, _ := user.NewProc("LoadCursorW").Call(0, 32512)
	cls := struct {
		style                              uint32
		callback                           uintptr
		classExtra, windowExtra            int32
		instance, icon, cursor, background uintptr
		menu, name                         *uint16
	}{callback: windows.NewCallback(proc), instance: instance, cursor: cursor, background: 16, name: wide("CubeRootPointer")}
	ok, _, err := user.NewProc("RegisterClassW").Call(uintptr(unsafe.Pointer(&cls)))
	if ok == 0 {
		panic(err)
	}
	window, _, err = create.Call(0, uintptr(unsafe.Pointer(cls.name)), uintptr(unsafe.Pointer(wide("CubeRoot 跨屏控制"))), windowStyle, 0x80000000, 0x80000000, clientWidth, clientHeight, 0, 0, instance, 0)
	if window == 0 {
		panic(err)
	}
	localIPLabel = child("STATIC", "", 4, 24, 20, 472, 28, 0)
	child("STATIC", "控制方 Mac 的 IP 地址", 0, 24, 66, 472, 26, 0)
	field = child("EDIT", "", 0, 24, 100, 332, 40, 0x810080)
	send.Call(field, 0xc5, 15, 0)
	start = child("BUTTON", "连接", 1, 368, 100, 128, 40, 0x10000)
	status = child("STATIC", "", 0, 24, 162, 472, 82, 0)
	approve = child("BUTTON", "配对码一致，允许本次控制", 2, 24, 256, 332, 44, 0x10000)
	stop = child("BUTTON", "停止", 3, 368, 256, 128, 44, 0x10000)
	resizeForDPI(windowDPI(), 0)
	defer func() { deleteObject.Call(font) }()
	finish("仅共享鼠标，不传输画面或键盘输入。")
	refreshLocalAddress()
	user.NewProc("SetTimer").Call(window, 2, 4000, 0)
	user.NewProc("SetTimer").Call(window, 1, 250, 0)
	user.NewProc("ShowWindow").Call(window, 5)
	user.NewProc("SetFocus").Call(field)
	var message [64]byte
	for {
		r, _, _ := user.NewProc("GetMessageW").Call(uintptr(unsafe.Pointer(&message[0])), 0, 0, 0)
		if int32(r) <= 0 {
			break
		}
		user.NewProc("TranslateMessage").Call(uintptr(unsafe.Pointer(&message[0])))
		user.NewProc("DispatchMessageW").Call(uintptr(unsafe.Pointer(&message[0])))
	}
}
