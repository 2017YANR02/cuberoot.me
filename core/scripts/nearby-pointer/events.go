package main

import (
	"strings"
	"sync"
)

// Pointer positions are absolute. When the UI is behind, render the newest
// position, but never merge across a click, scroll, or screen transition.
type eventQueue struct {
	mu      sync.Mutex
	pending []string
	closed  bool
}

// The first queued item schedules a single wake-up for this batch.
func (q *eventQueue) push(msg string) (wake, ok bool) {
	q.mu.Lock()
	defer q.mu.Unlock()
	if q.closed {
		return false, false
	}
	n := len(q.pending)
	if n > 0 && strings.HasPrefix(msg, "m ") && strings.HasPrefix(q.pending[n-1], "m ") {
		q.pending[n-1] = msg
		return false, true
	}
	if n >= 128 {
		return false, false
	}
	q.pending = append(q.pending, msg)
	return n == 0, true
}

func (q *eventQueue) close() {
	q.mu.Lock()
	q.closed = true
	q.pending = nil
	q.mu.Unlock()
}

func (q *eventQueue) drain(buf []string) ([]string, bool) {
	q.mu.Lock()
	defer q.mu.Unlock()
	buf = append(buf, q.pending...)
	q.pending = q.pending[:0]
	return buf, q.closed
}
