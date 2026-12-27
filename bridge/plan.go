package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	y "gopkg.in/yaml.v3"
	"io"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

type N = y.Node
type Out map[string]any
type Error string

func must(ok bool, s string) {
	if !ok {
		panic(Error(s))
	}
}
func sum(b []byte) string { return fmt.Sprintf("%x", sha256.Sum256(b)) }
func data(v any) []byte   { b, e := json.Marshal(v); must(e == nil, "内部数据错误"); return b }
func yaml(v any) []byte   { b, e := y.Marshal(v); must(e == nil, "配置编码失败"); return b }
func get(m *N, k string) *N {
	if m != nil && m.Kind == y.MappingNode {
		for i := 0; i < len(m.Content); i += 2 {
			if m.Content[i].Value == k {
				return m.Content[i+1]
			}
		}
	}
	return nil
}
func val(m *N, k string) string {
	a := get(m, k)
	if a == nil || a.Kind != y.ScalarNode {
		return ""
	}
	return a.Value
}
func node(v any) *N { n := &N{}; must(n.Encode(v) == nil, "配置写入失败"); return n }
func put(m *N, k string, n *N) {
	must(m != nil && m.Kind == y.MappingNode, "配置格式错误")
	if a := get(m, k); a != nil {
		*a = *n
		return
	}
	m.Content = append(m.Content, node(k), n)
}
func check(n *N, d int) {
	must(d < 26 && n.Anchor == "" && n.Kind != y.AliasNode, "请先用 DDNS-GO 重新保存标准配置")
	if n.Kind == y.MappingNode {
		seen := map[string]bool{}
		for i := 0; i < len(n.Content); i += 2 {
			k := n.Content[i]
			must(k.ShortTag() == "!!str" && !seen[k.Value], "配置键重复或格式不支持")
			seen[k.Value] = true
		}
	}
	for _, x := range n.Content {
		check(x, d+1)
	}
}
func parse(b []byte) *N {
	must(len(b) > 0 && len(b) <= 1024*1024, "DDNS-GO 配置为空或过大")
	var doc N
	d := y.NewDecoder(bytes.NewReader(b))
	must(d.Decode(&doc) == nil && d.Decode(&N{}) == io.EOF && len(doc.Content) == 1, "无法解析 DDNS-GO 单文档配置")
	check(&doc, 0)
	m := doc.Content[0]
	s := get(m, "dnsconf")
	must(s != nil && s.Kind == y.SequenceNode && len(s.Content) > 0 && len(s.Content) <= 256, "请先在 DDNS-GO 保存至少一组 DNS 服务商配置")
	for _, g := range s.Content {
		must(g.Kind == y.MappingNode && get(g, "dns") != nil && get(g, "dns").Kind == y.MappingNode, "DNS 服务商配置格式有误")
		for _, k := range []string{"ipv4", "ipv6"} {
			a := get(g, k)
			if a == nil {
				continue
			}
			must(a.Kind == y.MappingNode, "IP 配置格式有误")
			_ = domains(a)
		}
	}
	return m
}
func sig(n *N) string {
	var v any
	must(n.Decode(&v) == nil, "无法校验配置")
	return sum(data(v))
}
func domains(a *N) []string {
	l := get(a, "domains")
	var r []string
	if l == nil || l.ShortTag() == "!!null" {
		return r
	}
	must(l.Kind == y.SequenceNode, "域名列表格式有误")
	for _, d := range l.Content {
		must(d.Kind == y.ScalarNode, "域名列表格式有误")
		s := strings.TrimSpace(d.Value)
		if s != "" {
			r = append(r, strings.TrimSuffix(strings.ToLower(s), "."))
		}
	}
	return r
}

var macRE = regexp.MustCompile("^[0-9a-f][02468ace](:[0-9a-f]{2}){5}$")
var partRE = regexp.MustCompile("^[a-z0-9]([a-z0-9_-]{0,61}[a-z0-9])?$")
var providerRE = regexp.MustCompile("^(alidns|tencentcloud|trafficroute|dnspod|dnsla|cloudflare|huaweicloud|baiducloud|porkbun|godaddy|namecheap|namesilo|vercel|dynadot|dynv6|spaceship|nowcn)$")

func valid(host string) bool {
	if len(host) > 253 || !strings.Contains(host, ".") {
		return false
	}
	for _, s := range strings.Split(host, ".") {
		if !partRE.MatchString(s) {
			return false
		}
	}
	return true
}

type Rule struct{ Mac, Sub string }
type Config struct {
	Link      bool
	Tpl, Zone string
	Rules     []Rule
}
type Request struct {
	Config Config
	Ticket string
}
type Owned struct {
	Mac, Host, Hash string
	Original        []byte
	Index           int
}
type State struct{ Entries []Owned }
type Model struct {
	root, groups *N
	old          State
	raw, record  []byte
}

func (m *Model) load() {
	m.root = parse(m.raw)
	m.groups = get(m.root, "dnsconf")
	if len(m.record) > 0 {
		must(json.Unmarshal(m.record, &m.old) == nil, "联动登记文件损坏，已停止写入")
	}
	// Remove only our untouched entries from the working copy and restore the previous IPv6 method for adopted entries.
	for _, a := range m.old.Entries {
		if a.Index == 0 {
			found := -1
			for i, g := range m.groups.Content {
				if val(g, "name") == marker(a.Mac) {
					must(sig(g) == a.Hash && found < 0, "生成的配置组已被手动修改，已停止覆盖")
					found = i
				}
			}
			must(found >= 0, "生成的配置组已被移除，请先核对 DDNS-GO")
			m.groups.Content = append(m.groups.Content[:found], m.groups.Content[found+1:]...)
		}
	}
	for _, a := range m.old.Entries {
		if a.Index > 0 {
			must(a.Index <= len(m.groups.Content), "原服务商配置组已移动")
			g := m.groups.Content[a.Index-1]
			v := get(g, "ipv6")
			must(v != nil && sig(v) == a.Hash, "已接管的 IPv6 设置发生变化，已停止覆盖")
			var n N
			must(y.Unmarshal(a.Original, &n) == nil && len(n.Content) == 1, "无法还原原有取址配置")
			put(g, "ipv6", n.Content[0])
		}
	}
}
func marker(mac string) string { return "PC6-" + strings.ReplaceAll(mac, ":", "") }
func (m *Model) info() Out {
	list := []Out{}
	for i, g := range m.groups.Content {
		provider := val(get(g, "dns"), "name")
		if providerRE.MatchString(provider) && !strings.EqualFold(provider, "webhook") {
			list = append(list, Out{"value": strconv.Itoa(i + 1), "label": fmt.Sprintf("第 %d 组 · %s", i+1, provider)})
		}
	}
	return Out{"templates": list, "count": len(m.old.Entries), "linked": len(m.old.Entries) > 0}
}
func address(mac, host string) any {
	return struct {
		Enable                                   bool
		GetType, URL, NetInterface, Cmd, Ipv6Reg string
		Domains                                  []string
	}{true, "cmd", "", "", "/usr/libexec/rpcd/pc6panel read " + mac, "", []string{host}}
}
func makeGroup(tpl *N, mac, host string) *N {
	g := &N{Kind: y.MappingNode, Tag: "!!map"}
	put(g, "name", node(marker(mac)))
	put(g, "ipv4", node(struct {
		Enable                          bool
		GetType, URL, NetInterface, Cmd string
		Domains                         []string
	}{}))
	put(g, "ipv6", node(address(mac, host)))
	put(g, "dns", get(tpl, "dns"))
	if ttl := get(tpl, "ttl"); ttl != nil {
		put(g, "ttl", ttl)
	} else {
		put(g, "ttl", node(""))
	}
	return g
}
func (m *Model) plan(c Config) (Out, []byte, []byte) {
	next := State{Entries: []Owned{}}
	lines := []string{}
	gs := m.groups.Content
	existing := map[string][]int{}
	names := map[string]bool{}
	for i, g := range gs {
		for _, h := range domains(get(g, "ipv6")) {
			raw, _, _ := strings.Cut(h, "?")
			if sub, zone, ok := strings.Cut(raw, ":"); ok {
				raw = zone
				if sub != "" && sub != "@" {
					raw = sub + "." + zone
				}
			}
			raw = strings.TrimPrefix(strings.TrimSuffix(raw, "."), "@.")
			existing[raw] = append(existing[raw], i+1)
		}
		names[val(g, "name")] = true
	}
	targets := map[string]string{}
	idx, _ := strconv.Atoi(c.Tpl)
	if c.Link {
		must(idx > 0 && idx <= len(gs), "请选择现有 DDNS-GO 配置组")
		tpl := gs[idx-1]
		provider := val(get(tpl, "dns"), "name")
		must(providerRE.MatchString(provider) && !strings.EqualFold(provider, "webhook"), "请选择支持域名解析的 DNS 服务商模板")
		must(len(c.Rules) <= 64, "设备数量超限")
		lines = append(lines, fmt.Sprintf("使用第 %d 组 · %s 的服务商账号和 TTL", idx, provider))
		for _, r := range c.Rules {
			if r.Sub == "" {
				continue
			}
			host := c.Zone
			if r.Sub != "@" {
				host = r.Sub + "." + host
			}
			must(valid(c.Zone) && !strings.Contains(c.Zone, "_") && valid(host) && macRE.MatchString(r.Mac) && r.Mac != "00:00:00:00:00:00", "域名或设备 MAC 无效")
			must(targets[host] == "" && !names[marker(r.Mac)], "重复的域名或配置组名称，请先核对 DDNS-GO")
			targets[host] = r.Mac
			names[marker(r.Mac)] = true
			a := Owned{Mac: r.Mac, Host: host}
			if slots := existing[host]; len(slots) > 0 {
				v := get(tpl, "ipv6")
				ds := domains(v)
				must(len(slots) == 1 && slots[0] == idx && len(ds) == 1 && ds[0] == host, host+" 已在其他组、多域名组或指定地址规则里使用，请先解决重复")
				a.Index = idx
				a.Original = yaml(v)
				put(v, "enable", node(true))
				put(v, "gettype", node("cmd"))
				put(v, "cmd", node("/usr/libexec/rpcd/pc6panel read "+r.Mac))
				a.Hash = sig(get(tpl, "ipv6"))
			} else {
				g := makeGroup(tpl, r.Mac, host)
				a.Hash = sig(g)
				gs = append(gs, g)
			}
			next.Entries = append(next.Entries, a)
		}
	}
	sort.Slice(next.Entries, func(i, j int) bool { return next.Entries[i].Mac < next.Entries[j].Mac })
	old := map[string]Owned{}
	for _, a := range m.old.Entries {
		old[a.Mac] = a
	}
	for _, b := range next.Entries {
		a, ok := old[b.Mac]
		if ok && a.Host == b.Host && a.Index == b.Index && a.Hash == b.Hash {
			delete(old, b.Mac)
			continue
		}
		verb := "新增配置组"
		if b.Index != 0 {
			verb = "接管模板的 IPv6 取址（保留 IPv4）"
			if ok && a.Index == b.Index {
				delete(old, b.Mac)
			}
		} else if ok && a.Index == 0 {
			verb = "更新配置组"
			if a.Host != b.Host {
				verb += " " + a.Host + " →"
			}
			delete(old, b.Mac)
		}
		lines = append(lines, verb+" "+b.Host+" · "+b.Mac)
	}
	for _, a := range m.old.Entries {
		if _, ok := old[a.Mac]; ok {
			verb := "移除插件生成的组 "
			if a.Index > 0 {
				verb = "恢复原组先前的 IPv6 设置 "
			}
			lines = append(lines, verb+a.Host)
		}
	}
	m.groups.Content = gs
	out, record := yaml(m.root), data(next)
	must(sig(parse(out)) == sig(m.root), "生成的 DDNS-GO 配置未通过校验")
	changed := sig(parse(m.raw)) != sig(m.root)
	if !changed {
		out = m.raw
		lines = append(lines, "配置内容未变，无需重启 DDNS-GO")
	} else {
		lines = append(lines, "将备份配置并重启 DDNS-GO，可能立即更新公网 AAAA 记录")
	}
	ticket := sum(data([]any{sum(m.raw), sum(m.record), c, sum(out), sum(record)}))
	return Out{"ticket": ticket, "lines": lines, "changed": changed, "count": len(next.Entries)}, out, record
}
