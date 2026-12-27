# 安装与配置

[下载发布包](https://github.com/yezedada/luci-app-pc6panel/releases/tag/v3.1.0) · [常见问题与回退](troubleshooting.md)

## 1. 准备路由器

- 在局域网中操作，提前保存路由器配置和 DDNS-GO 原配置的备份。妥善保管备份，其中可能含服务商密钥。
- 本版面向 ARM64 / x86_64 的 OpenWrt、QWRT，使用 LuCI、rpcd、ucode 和 firewall4。建议预留至少 5 MiB 可写存储和 10 MiB 临时空间，升级时还要为旧版备份留出空间。
- 目标设备需具备可路由的公网 IPv6，且可从路由器的 `lan` 观察到邻居记录。多 LAN、VLAN 或多 WAN 环境请先核对接口和转发链。插件不配置运营商前缀、上游路由或主机服务。
- 自动联动使用同一台路由器的 DDNS-GO 6.11.2 系统服务、`/etc/init.d/ddns-go` 和 `/etc/ddns-go/config.yaml`。先在 DDNS-GO 保存一组能正常更新记录的服务商配置，启用服务和开机启动。容器、手动运行的实例、非标准目录及自定义回调暂不适用自动联动。
- 如有更早的独立 `/etc/pc6.sh` 脚本或 `firewall.pc6_dst` 集合，安装会停止。请检查原有规则、计划任务和取址命令，避免两套规则同时生效。

可在路由器终端做以下只读检查。最后两条用于自动联动。

```sh
uname -m
df -h /usr /tmp
ubus call network.interface.lan status
nft list chain inet fw4 forward_wan
/etc/init.d/ddns-go enabled && echo BOOT_OK
/etc/init.d/ddns-go status
```

## 2. 下载并安装

在 Release 页下载 `luci-app-pc6panel-v3.1.0.zip` 和 `SHA256SUMS`。核对 ZIP 的 SHA-256 与清单对应行一致。以下命令在下载目录运行。

```powershell
Get-FileHash .\luci-app-pc6panel-v3.1.0.zip -Algorithm SHA256
```

Linux 用户可执行 `sha256sum luci-app-pc6panel-v3.1.0.zip`。确认后完整解压，选择下列一种安装方法。

### Windows 安装助手

1. 在解压目录双击 `pc6-ddns-windows.cmd`。需要系统自带的 Windows PowerShell 和 OpenSSH 客户端。
2. 输入路由器的局域网 IPv4 地址，不加协议或端口。核对目标地址后按 Y。助手使用 root 和 SSH 默认端口。
3. 首次连接先核对 SSH 主机密钥。上传与安装可能分别询问密码，输入时没有回显。上传失败时不会执行安装命令。

<a id="ssh"></a>
### SSH

在解压目录的 Linux 或 macOS 终端中输入下列命令。将示例地址 `192.0.2.1` 换成自己的路由器地址。使用非默认 SSH 端口时，上传用 `scp -P`，SSH 用 `ssh -p`。

```sh
router='root@192.0.2.1'
scp -O ./pc6-ddns-install.sh "${router}:/tmp/pc6-ddns-install.sh" &&
  ssh "$router" 'sh /tmp/pc6-ddns-install.sh'
```

也可以手动把 `pc6-ddns-install.sh` 上传到路由器 `/tmp`，再在路由器终端执行 `sh /tmp/pc6-ddns-install.sh`。请使用原始文本文件，保留 LF 换行。该脚本不能直接上传到 LuCI 的软件包安装框。

### 安装后的变化

安装会注册菜单、权限、地址同步服务和本地联动程序，重启 rpcd。升级时插件服务会短暂停止。已保存的规则和启用状态会沿用，旧规则可能随同步恢复。新安装不会自动放行公网入站，安装步骤不会自动写入 DDNS-GO。重新登录 LuCI，强制刷新 **网络 → IPv6 访问管理**。

## 3. 选择设备并确认地址

1. 勾选设备或填写固定 MAC。列表来自 DHCP 租约和 IPv6 邻居表，包含部分离线设备。设备未出现时，可先让它访问 IPv6 网络，再刷新列表。
2. 一台双系统电脑保留一行。两套系统使用不同固定 MAC 时，在「单独设置 → 设备备注、双系统与地址偏好」中填入备用 MAC。不要把另一台独立设备设为备用。两套系统共用同一个子域名和入站策略。
3. 先使用「仅同步地址」，保留手动 DNS 模式，保存后确认各行 IPv6 与设备当前地址相符。首次使用建议分两次保存，分别确认取址和域名变更。确认运行正常后即可一次完成。
4. 若有多个可达地址，优先匹配填写的最后四组 IPv6 后缀，再考虑上次地址及主 MAC。临时地址仍可能被选中。后台可选 15、30、60 或 120 秒刷新。「立即同步」只读取已保存的设备设置。

## 4. 绑定子域名

[DDNS-GO 的配置结构](https://github.com/jeessy2/ddns-go/blob/v6.11.2/config/config.go#L23-L58)允许一个组填写多个域名，但组内只有一条 IPv6 取址命令。不同设备要分别取址，插件会为它们管理独立配置。

选择 **随保存同步**，选取已有的服务商组。主域名填写自己有管理权限的域名，示例为 `example.com`。各行只填前缀。

| 输入 | 结果 |
| --- | --- |
| `pc` | `pc.example.com` |
| `nas` | `nas.example.com` |
| `desk_6` | `desk_6.example.com`，前缀中间可使用下划线 |
| `@` | 使用主域名 `example.com` |
| 留空 | 该行不参与自动配置，已关联的自动配置会在确认后解除 |

切勿在前缀中重复粘贴完整域名。每段最多 63 个字符，首尾为英文字母或数字，中间可用连字符或下划线。主域名不接受下划线。需要跨客户端兼容时优先选择字母、数字和连字符。重复前缀不区分大小写。

### 保存前读懂预览

| 预览动作 | 确认后的结果 |
| --- | --- |
| 新增配置组 | 新组沿用模板的 DNS 服务商配置和 TTL，关闭 IPv4，按该设备主 MAC 获取 IPv6 |
| 接管模板的 IPv6 取址 | 仅在所选模板中有且只有一个相同的 IPv6 域名时适用，保留原组 IPv4 设置 |
| 更新配置组 | 更改自动组的域名或其他联动配置 |
| 移除插件生成的组 | 取消该设备的后续更新，插件不会删除服务商已有的记录 |
| 恢复原组先前的 IPv6 设置 | 回到接管前的取址方式，原命令可能会再次运行 |

如果原组用 `desk.example.com`，想沿用旧地址就填 `desk`。填 `pc` 会新增 `pc.example.com`，原组继续工作。与其他组、多域名模板或带参数的同名规则冲突时，插件拒绝覆盖。

插件从路由器本机读取服务商配置，页面只显示模板序号、服务商名及联动状态。新组需要在 DDNS-GO 的本地配置内保存相同的服务商凭据。**已关联的设备请统一在本页面维护。** 若要修改服务商账号或重排配置组，建议先解除联动。其他已打开的 DDNS-GO 页面请先刷新，防止旧表单覆盖新配置。

确认保存后，配置有变动时会备份文件并重启 DDNS-GO，所有组都可能随即检查公网记录。之后地址变化由插件更新本地缓存，DDNS-GO 在自己的更新周期读取缓存，无需每次重写配置。

### 仅使用手动配置

选择「手动配置」，可以逐行复制完整域名和取址命令，分别粘贴到 DDNS-GO 的 IPv6「通过命令获取」。以下 MAC 仅为示例。

```sh
/usr/libexec/rpcd/pc6panel read 02:00:00:00:10:01
```

无参数的 `/usr/libexec/rpcd/pc6panel read` 只读默认设备。若此前已自动联动，切回手动并确认保存会移除插件生成的组，并恢复曾接管的原组。

## 5. 按需放行并验证

**申请 DNS 记录不会自动打开入站端口。** 反过来，设备只选「仅同步地址」也不妨碍已配置的域名公开解析到它的地址。

- 先核对单台设备的来源、协议和端口。可选择 TCP、UDP 或两者，填写单个端口或最多 16 组升序且不重叠的端口范围。允许来源可指定单个 IPv6 地址或一个网段。
- 批量操作覆盖全部已选设备，包括搜索后暂时看不到的已选设备。未修改的差异项会保留。离线时设置的放行规则可能在设备重新可达后生效。
- 尽量限定可信来源和服务端口，保留终端自身防火墙。请勿将文件共享、管理后台或局域网代理一并暴露。微软[建议阻止公网访问 SMB 端口 445](https://learn.microsoft.com/zh-cn/windows-server/storage/file-server/smb-secure-traffic)。
- 在 DDNS-GO 中检查更新日志。把以下命令中的示例域名替换为实际域名，核对 AAAA 结果是否对应各行 IPv6。开启 DNS 代理或缓存尚未刷新时，结果可能不同。

```powershell
Resolve-DnsName pc.example.com -Type AAAA
Resolve-DnsName nas.example.com -Type AAAA
```

最后从另一条具有 IPv6 的网络连接目标服务。页面上的「已放行」只说明本插件当前有对应规则。上游过滤、其他防火墙规则和目标服务的监听状态仍会影响连接。

[查看排障与回退](troubleshooting.md)
