package main

import (
	"bytes"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"time"
)

const (
	config  = "/etc/ddns-go/config.yaml"
	state   = "/etc/pc6-ddns-state"
	db      = state + "/owned.json"
	last    = state + "/last.json"
	txn     = state + "/pending.json"
	service = "/etc/init.d/ddns-go"
	request = "/var/run/pc6panel/ddns-request"
)

type Backup struct {
	Before, Previous []byte
	After, NewDB     string
}

func read(path string, optional bool) []byte {
	i, e := os.Lstat(path)
	if optional && os.IsNotExist(e) {
		return nil
	}
	must(e == nil && i.Mode().IsRegular() && i.Size() <= 4*1024*1024, "无法读取联动文件，请检查配置路径和大小")
	b, e := os.ReadFile(path)
	must(e == nil, "读取 DDNS-GO 配置失败")
	return b
}
func secure() {
	if e := os.Mkdir(state, 0700); e != nil {
		must(os.IsExist(e), "无法创建备份目录")
	}
	st, e := os.Lstat(state)
	must(e == nil && st.IsDir() && st.Mode().Perm() == 0700 && st.Sys().(*syscall.Stat_t).Uid == 0, "备份目录权限异常")
}
func write(path string, b []byte, owner *syscall.Stat_t) bool {
	dir := filepath.Dir(path)
	if owner != nil {
		dir = "/etc"
	}
	f, e := os.CreateTemp(dir, ".pc6-ddns-*")
	if e != nil {
		return false
	}
	defer os.Remove(f.Name())
	defer f.Close()
	if _, e = f.Write(b); e != nil {
		return false
	}
	if owner != nil && f.Chown(int(owner.Uid), int(owner.Gid)) != nil {
		return false
	}
	if f.Chmod(0600) != nil || f.Sync() != nil || f.Close() != nil {
		return false
	}
	return os.Rename(f.Name(), path) == nil
}
func svc(action string) bool {
	c := exec.Command(service, action)
	c.Env = []string{"PATH=/usr/sbin:/usr/bin:/sbin:/bin"}
	c.WaitDelay = time.Second
	return c.Run() == nil
}

// Prefer the same service instance status that LuCI reads. The init script's
// "running" action is not implemented consistently across firmware builds.
func running() (bool, string) {
	type instance struct{ Running bool }
	var services map[string]struct{ Instances map[string]instance }
	c := exec.Command("ubus", "-t", "2", "call", "service", "list", `{"name":"ddns-go"}`)
	if raw, err := c.Output(); err == nil && json.Unmarshal(raw, &services) == nil && services != nil {
		for _, inst := range services["ddns-go"].Instances {
			if inst.Running {
				return true, "procd"
			}
		}
		return false, "procd"
	}
	if svc("running") {
		return true, "init"
	}
	return false, "unknown"
}
func autostart() bool {
	if svc("enabled") {
		return true
	}
	// BusyBox init scripts normally expose an SNNddns-go startup symlink.
	paths, _ := filepath.Glob("/etc/rc.d/S[0-9][0-9]ddns-go")
	for _, p := range paths {
		if path, e := filepath.EvalSymlinks(p); e == nil && path == service {
			return true
		}
	}
	return false
}
func restart() bool {
	if !svc("restart") {
		return false
	}
	time.Sleep(450 * time.Millisecond)
	for i := 0; i < 4; i++ {
		if up, _ := running(); up {
			return true
		}
		time.Sleep(250 * time.Millisecond)
	}
	return false
}
func restore(b Backup, owner *syscall.Stat_t) {
	raw := read(config, false)
	must(bytes.Equal(raw, b.Before) || sum(raw) == b.After, "配置已被其他程序修改，请人工核对备份")
	previous := read(db, true)
	must(bytes.Equal(previous, b.Previous) || sum(previous) == b.NewDB, "联动状态已改变，已停止恢复")
	must(write(config, b.Before, owner), "还原 DDNS-GO 失败，请检查备份")
	if len(b.Previous) == 0 {
		e := os.Remove(db)
		must(e == nil || os.IsNotExist(e), "恢复登记失败")
	} else {
		must(write(db, b.Previous, nil), "恢复登记失败")
	}
	must(restart(), "已恢复原配置，但 DDNS-GO 未能启动，请检查服务")
	must(os.Remove(txn) == nil, "清理事务记录失败，请核对备份")
}
func run(mode string) Out {
	if mode == "check" {
		return Out{"ok": true}
	}
	di, e := os.Lstat("/etc/ddns-go")
	must(e == nil && di.IsDir(), "未发现 DDNS-GO 的系统配置目录")
	fi, e := os.Lstat(config)
	must(e == nil && fi.Mode().IsRegular(), "未找到 /etc/ddns-go/config.yaml，请先在 DDNS-GO 完成一次设置")
	owner := fi.Sys().(*syscall.Stat_t)
	if mode == "recover" {
		secure()
		var b Backup
		must(json.Unmarshal(read(txn, false), &b) == nil, "未发现可恢复的事务")
		restore(b, owner)
		return Out{"ok": true}
	}
	must(len(read(txn, true)) == 0, "上次操作未完成，请先通过 SSH 执行 /usr/libexec/pc6-ddns recover")
	m := Model{raw: read(config, false), record: read(db, true)}
	m.load()
	if mode == "info" {
		o := m.info()
		o["running"], o["source"] = running()
		o["autostart"] = autostart()
		return o
	}
	must(mode == "plan" || mode == "apply", "操作无效")
	var r Request
	must(json.Unmarshal(read(request, false), &r) == nil, "联动请求格式错误")
	plan, out, record := m.plan(r.Config)
	up, src := running()
	must(src != "unknown", "未能读取 DDNS-GO 运行状态，请核对系统服务后重试")
	must(up, "DDNS-GO 当前没有运行中的服务实例，请先在 LuCI 启用服务")
	must(autostart(), "DDNS-GO 正在运行，但未检测到开机启动项，请检查系统启动项")
	if mode == "plan" {
		return plan
	}
	must(r.Ticket == plan["ticket"], "设置或 DDNS-GO 已变化，请刷新页面重新核对")
	if bytes.Equal(m.raw, out) && bytes.Equal(m.record, record) {
		return plan
	}
	secure()
	b := Backup{Before: m.raw, Previous: m.record, After: sum(out), NewDB: sum(record)}
	must(write(txn, data(b), nil), "无法备份 DDNS-GO，已取消写入")
	if !bytes.Equal(read(config, false), m.raw) || !bytes.Equal(read(db, true), m.record) {
		os.Remove(txn)
		panic(Error("配置同时发生变化，已停止写入"))
	}
	if !bytes.Equal(out, m.raw) && !write(config, out, owner) {
		os.Remove(txn)
		panic(Error("写入 DDNS-GO 失败，请检查空间和配置目录"))
	}
	ok := write(db, record, nil)
	if ok && !bytes.Equal(out, m.raw) {
		ok = restart()
	}
	if !ok {
		restore(b, owner)
		panic(Error("联动或重启失败，已恢复旧 DDNS-GO 文件，公网记录请另行核对"))
	}
	if os.Rename(txn, last) != nil {
		restore(b, owner)
		panic(Error("保留备份失败，已还原 DDNS-GO 配置"))
	}
	return plan
}
func main() {
	os.Setenv("PATH", "/usr/sbin:/usr/bin:/sbin:/bin")
	defer func() {
		if v := recover(); v != nil {
			msg, ok := v.(Error)
			if !ok {
				msg = Error("联动异常，已停止处理，请核对备份")
			}
			_ = json.NewEncoder(os.Stdout).Encode(Out{"failure": string(msg)})
		}
	}()
	must(len(os.Args) == 2, "缺少操作")
	_ = json.NewEncoder(os.Stdout).Encode(run(os.Args[1]))
}
