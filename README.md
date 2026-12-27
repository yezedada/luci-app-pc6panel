# LuCI IPv6 访问管理

在 OpenWrt / QWRT 上，按设备管理公网 IPv6 地址、DDNS-GO 子域名和入站防火墙规则。适合给电脑和 NAS 分配不同域名，也适合两套系统共用一个域名的双启动电脑。

**[下载 v3.1 安装包](https://github.com/yezedada/luci-app-pc6panel/releases/download/v3.1.0/luci-app-pc6panel-v3.1.0.zip)** · [下载离线演示](https://github.com/yezedada/luci-app-pc6panel/releases/download/v3.1.0/pc6panel-demo.html) · [安装与配置](docs/guide.md) · [排障与回退](docs/troubleshooting.md) · [源码构建](docs/build.md)

## 一个主域名，多台设备

假设你有 `example.com`，希望远程访问一台双系统电脑和一台 NAS。在页面中勾选两台设备，填写一次主域名，再给每台设备填写一个前缀。

| 设备 | 前缀 | 完整域名 | 取址方式 |
| --- | --- | --- | --- |
| 双系统电脑 | `pc` | `pc.example.com` | 跟踪主 MAC，可选同机备用 MAC |
| NAS | `nas` | `nas.example.com` | 独立跟踪 NAS 的 MAC |

选择「随保存同步」，复用已有的 DNS 服务商配置。在确认窗口核对新增或接管的域名后，插件会为不同设备分别配置 IPv6 取址命令。设备更换地址后，DDNS-GO 按自己的周期更新 AAAA 记录。

> [!IMPORTANT]
> **发布 DNS 记录和允许公网入站是两个独立操作。** 新增设备默认仅同步地址。联动开启时，填写子域名仍会发布地址。建议先核对解析，再按需限制来源、协议和端口。不要将家庭网络中的所有服务一并暴露到公网。

<details open>
<summary>页面预览 · 使用模拟设备和文档示例地址</summary>

![IPv6 访问管理页面，电脑和 NAS 具有独立的子域名，公网入站处于关闭状态](docs/panel.png)

</details>

## 安装前检查

| 项目 | 适用范围 |
| --- | --- |
| 处理器 | Linux ARM64（aarch64）、x86_64（amd64） |
| 路由器 | 新版 LuCI、rpcd、ucode、firewall4、nftables |
| 网络 | 设备位于 `lan`，外网转发流量经过 `inet fw4 forward_wan` |
| 自动联动 | 路由器本机的 DDNS-GO 6.11.2，使用系统服务和标准配置文件 |
| 仅管理防火墙 | 可保留手动配置模式，无需启用 DDNS-GO 联动 |

1. 下载 [Release 安装包](https://github.com/yezedada/luci-app-pc6panel/releases/tag/v3.1.0)，完整解压。GitHub 自动生成的源码包需自行构建。
2. Windows 用户双击 `pc6-ddns-windows.cmd`，输入路由器的局域网 IPv4 地址，核对后确认。其他系统可用 [SSH 安装](docs/guide.md#ssh)。
3. 重新登录 LuCI，打开 **网络 → IPv6 访问管理**。旧页面请强制刷新。
4. 首次使用建议先选一台设备，保留「仅同步地址」，核对选中的公网地址。再配置 DDNS-GO 和入站规则。

只想试用界面时，下载 HTML 后直接用浏览器打开。所有数据均在浏览器内模拟，刷新即可还原。

## 工作方式

```mermaid
flowchart LR
    A["LAN 邻居表"] --> B["按主 MAC 或备用 MAC 选择可达 IPv6"]
    B --> C["每台设备的地址缓存"]
    C --> D["DDNS-GO 定期取址"]
    D --> E["各自的 AAAA 记录"]
    B --> F["fw4 规则"]
    G["设备的入站开关、来源、端口和协议"] --> F
```

- 最多管理 64 台设备。支持按设备名、MAC、IP 或域名筛选，可批量设置，也可单独覆盖。
- 防火墙匹配当前 IPv6 目标地址和 LAN 出接口。MAC 用于在局域网查找设备，不能代替身份认证。
- 取址失败时不会借用其他设备的地址。旧的公网记录可能继续存在，请在服务商处核对。
- 自动联动写入前备份配置。发现同名冲突、配置被其他页面改动或自动组被手动修改时，会拒绝覆盖。

## 验证范围

隔离环境使用 OpenWrt 25.12.2 x86_64、真实的 ucode、ubus、rpcd 和 nftables，模拟 LAN、邻居表、服务启停和 DNS 账户。已验证配置生成、不同设备取址、冲突拦截、故障恢复及版本回退。ARM64 已交叉编译。实际公网连通性和 DNS 服务商写入需在部署环境验证。

[DDNS-GO](https://github.com/jeessy2/ddns-go) 需单独安装。第三方依赖及其许可见 [licenses](licenses)。提交问题前请阅读[脱敏清单](docs/troubleshooting.md#privacy)。
