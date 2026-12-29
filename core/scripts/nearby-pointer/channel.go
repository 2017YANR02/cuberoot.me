// Wire format shared with workspace-routing/TrackpadChannel.swift. Only an
// outbound, attended session. No listener or reusable credential on Windows.
package main

import (
	"bufio"
	"bytes"
	"context"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/hkdf"
	"crypto/rand"
	"crypto/sha256"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"net"
	"net/netip"
	"time"

	"golang.org/x/crypto/chacha20poly1305"
)

var invalid = errors.New("invalid pointer session")

type stream struct {
	net.Conn
	reader         *bufio.Reader
	tx, rx         cipher.AEAD
	sent, received uint64
}

func (s *stream) handshake() (string, error) {
	key, err := ecdh.X25519().GenerateKey(rand.Reader)
	if err != nil {
		return "", err
	}
	local := append([]byte{0}, key.PublicKey().Bytes()...)
	peer := make([]byte, 33)
	if _, err = s.Write(local); err != nil {
		return "", err
	}
	if _, err = io.ReadFull(s, peer); err != nil {
		return "", err
	}
	if peer[0] != 0 || bytes.Equal(peer, local) {
		return "", invalid
	}
	pub, err := ecdh.X25519().NewPublicKey(peer[1:])
	if err != nil {
		return "", err
	}
	secret, err := key.ECDH(pub)
	if err != nil {
		return "", err
	}
	salt := append(append(peer, local...), "CubeRootPointer1"...)
	derive := func(label string, n int) []byte {
		data, e := hkdf.Key(sha256.New, secret, salt, "CubeRootPad1/"+label, n)
		if e != nil {
			panic(e)
		} // fixed sizes
		return data
	}
	s.tx, err = chacha20poly1305.New(derive("iOS", 32))
	if err != nil {
		return "", err
	}
	s.rx, err = chacha20poly1305.New(derive("Mac", 32))
	if err != nil {
		return "", err
	}
	if err = s.send("hello"); err != nil {
		return "", err
	}
	if hello, e := s.read(); e != nil || hello != "hello" {
		return "", invalid
	}
	return fmt.Sprintf("%06d", binary.BigEndian.Uint32(derive("approval", 4))%1000000), nil
}

func (s *stream) send(msg string) error {
	if len(msg) == 0 || len(msg) > 192 {
		return invalid
	}
	data := make([]byte, 13, 29+len(msg))
	data[0] = byte(28 + len(msg))
	rand.Read(data[1:])
	frame := s.tx.Seal(data, data[1:], []byte(msg), binary.BigEndian.AppendUint64(nil, s.sent))
	s.sent++
	s.SetWriteDeadline(time.Now().Add(2 * time.Second))
	_, err := s.Write(frame)
	return err
}

func (s *stream) read() (string, error) {
	if s.reader == nil {
		s.reader = bufio.NewReader(s.Conn)
	}
	var header [1]byte
	if _, err := io.ReadFull(s.reader, header[:]); err != nil {
		return "", err
	}
	if header[0] < 29 || header[0] > 220 {
		return "", invalid
	}
	data := make([]byte, header[0])
	if _, err := io.ReadFull(s.reader, data); err != nil {
		return "", err
	}
	text, err := s.rx.Open(nil, data[:12], data[12:], binary.BigEndian.AppendUint64(nil, s.received))
	s.received++
	return string(text), err
}

func privateIP(ip string) bool {
	a, err := netip.ParseAddr(ip)
	return err == nil && a.Is4() && a.IsPrivate()
}

func connect(ctx context.Context, ip string, width, height int, allow <-chan struct{}, deliver func(string) bool) error {
	if !privateIP(ip) {
		return invalid
	}
	d := net.Dialer{Timeout: 6 * time.Second}
	c, err := d.DialContext(ctx, "tcp4", net.JoinHostPort(ip, "48736"))
	if err != nil {
		return err
	}
	defer c.Close()
	stop := context.AfterFunc(ctx, func() { c.Close() })
	defer stop()
	c.SetDeadline(time.Now().Add(8 * time.Second))
	s := stream{Conn: c}
	code, err := s.handshake()
	if err != nil || s.send(fmt.Sprintf("pointer win %d %d", width, height)) != nil || !deliver("code "+code) {
		return invalid
	}
	done := make(chan struct{})
	defer close(done)
	go func() {
		ticker := time.NewTicker(800 * time.Millisecond)
		defer ticker.Stop()
		defer c.Close()
		for {
			select {
			case <-done:
				return
			case <-ticker.C:
				if s.send("p") != nil {
					return
				}
			case <-allow:
				allow = nil
				if s.send("allow") != nil {
					return
				}
			}
		}
	}()
	for {
		c.SetReadDeadline(time.Now().Add(3 * time.Second))
		msg, e := s.read()
		if e != nil || (msg != "p" && !deliver(msg)) {
			return io.EOF
		}
	}
}
