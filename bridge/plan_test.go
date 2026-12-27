package main

import (
	"bytes"
	"strings"
	"testing"
)

const fixture = `dnsconf:
  - name: Primary
    dns: {name: cloudflare, id: example-account, secret: demo-only}
    ttl: "600"
    ipv4: {enable: true, domains: [host.example.com]}
    ipv6: {enable: true, gettype: netInterface, domains: [desk_6.example.com]}
  - name: Other
    dns: {name: alidns}
    ipv6: {enable: true, domains: [other.example.com]}
notallowwanaccess: true
`

func sample() Config {
	return Config{Link: true, Tpl: "1", Zone: "example.com", Rules: []Rule{
		{Mac: "02:00:00:00:10:01", Sub: "desk_6"},
		{Mac: "02:00:00:00:10:02", Sub: "nas"},
	}}
}

func rejects(t *testing.T, f func()) {
	t.Helper()
	defer func() {
		if _, ok := recover().(Error); !ok {
			t.Fatal("expected safe validation error")
		}
	}()
	f()
}
func TestPlanLifecycle(t *testing.T) {
	m := Model{raw: []byte(fixture)}
	m.load()
	info := m.info()
	c := sample()
	plan, raw, record := m.plan(c)
	if plan["changed"] != true || plan["count"] != 2 {
		t.Fatal("expected two mappings")
	}
	for _, public := range []Out{info, plan} {
		if strings.Contains(string(data(public)), "demo-only") || strings.Contains(string(data(public)), "example-account") {
			t.Fatal("provider credentials exposed")
		}
	}
	gs := get(parse(raw), "dnsconf").Content
	if len(gs) != 3 || val(get(gs[0], "ipv4"), "enable") != "true" || val(get(gs[2], "ipv4"), "enable") != "false" {
		t.Fatal("unexpected IPv4 policy")
	}
	for i, slot := range []int{0, 2} {
		g := gs[slot]
		if val(get(g, "ipv6"), "cmd") != "/usr/libexec/rpcd/pc6panel read "+c.Rules[i].Mac || val(g, "ttl") != "600" {
			t.Fatal("address command or TTL")
		}
	}
	n := Model{raw: raw, record: record}
	n.load()
	again, b, r := n.plan(c)
	if again["changed"] != false || !bytes.Equal(raw, b) || !bytes.Equal(record, r) {
		t.Fatal("not idempotent")
	}
	old := Model{raw: raw, record: record}
	old.load()
	_, restored, _ := old.plan(Config{})
	if sig(parse(restored)) != sig(parse([]byte(fixture))) {
		t.Fatal("original groups not restored")
	}
}
func TestConflicts(t *testing.T) {
	for _, sub := range []string{"desk_6", "other", "-bad", "bad_", "a..b", "https://example.com", strings.Repeat("x", 64)} {
		c := sample()
		c.Rules[1].Sub = sub
		m := Model{raw: []byte(fixture)}
		m.load()
		rejects(t, func() { m.plan(c) })
	}
	m := Model{raw: []byte(fixture)}
	m.load()
	_, raw, db := m.plan(sample())
	edited := Model{raw: bytes.ReplaceAll(raw, []byte("nas.example.com"), []byte("changed.example.com")), record: db}
	rejects(t, func() { edited.load() })
}
