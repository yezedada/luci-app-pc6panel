# LuCI IPv6 访问管理 v3.1

先阅读 [安装与配置](docs/guide.md)，再按以下方式选择一个入口。

| 文件 | 用途 |
| --- | --- |
| `pc6panel-demo.html` | 浏览器离线演示，使用模拟设备，刷新即清空改动 |
| `pc6-ddns-windows.cmd` | Windows 安装助手，需系统 OpenSSH。输入路由器的局域网 IPv4，确认后上传并安装 |
| `pc6-ddns-install.sh` | Linux ARM64 / x86_64 路由器安装脚本，支持安装、升级、回退和卸载 |
| [排障与回退](docs/troubleshooting.md) | 查看取址、服务、DNS 和防火墙状态，了解如何撤销 |

请先完整解压。安装助手和安装脚本要保留在同一目录中。安装时 LuCI 可能要求重新登录。请先记下没有保存的草稿。

**首次使用** 建议先选一台设备，保留「仅同步地址」。启用「随保存同步」后，填写子域名并确认保存可能立即更新公网 AAAA 记录。对外放行需另行设置，请逐项核对来源、协议和端口。

[项目源码](https://github.com/yezedada/luci-app-pc6panel) · [发布与校验文件](https://github.com/yezedada/luci-app-pc6panel/releases/tag/v3.1.0)
