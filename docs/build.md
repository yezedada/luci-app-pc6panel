# 从源码构建

## 目录

| 目录 | 内容 |
| --- | --- |
| `bridge/` | Go 联动程序，负责解析 DDNS-GO YAML、生成变更预览、校验冲突、备份和恢复 |
| `router/` | ucode 后端、procd 服务、LuCI 菜单与 rpcd 权限 |
| `ui/` | LuCI 适配层、手绘风格界面与离线模拟数据 |
| `packaging/` | 安装器模板、Windows 上传助手和安装包说明 |
| `tools/` | 构建脚本 |
| `tests/` | 离线交互与布局测试 |

## 编译

使用 Python 3.9 或以上版本、Go 1.23 或以上版本。发布构建使用 Go 1.26.2。首次构建需要下载 `gopkg.in/yaml.v3`，版本和校验值见 `bridge/go.mod` 及 `bridge/go.sum`。

在仓库根目录运行以下命令。在 Windows 上可用 `python` 代替 `python3`。

```sh
python3 tools/build.py
```

构建脚本在临时目录中为 Linux amd64 和 arm64 编译联动程序，关闭 CGO 和 VCS 信息嵌入，去除本地路径，将压缩后的程序与校验值嵌入安装脚本。路由器安装时只解压当前架构的程序。

| 产物 | 用途 |
| --- | --- |
| `dist/luci-app-pc6panel-v3.1.0.zip` | 含安装脚本、Windows 助手、离线预览、使用说明和第三方声明 |
| `dist/pc6-ddns-install.sh` | 独立安装器 |
| `dist/pc6panel-demo.html` | 独立离线演示 |
| `dist/SHA256SUMS` | 上述三个文件的校验清单 |

不同版本的 Go 或压缩库可能生成不同的文件校验值。使用官方发布文件时请对照同一发布页的校验清单。

## 验证

在 Linux 下验证全部 Go 测试。联动程序依赖 Linux 文件属主信息。

```sh
cd bridge
go test -mod=readonly ./...
```

在其他系统上可在 `bridge` 目录运行 `go test -mod=readonly plan.go plan_test.go`，单独验证联动计划、凭据隔离、同名冲突、重复保存和解除关联。

仅生成界面与离线演示无需 Go。在仓库根目录运行以下命令。浏览器测试需要 Node.js、Playwright 和 Chromium，已有 Chromium 内核浏览器时可通过环境变量 `BROWSER_BIN` 指定其可执行文件。

```sh
python3 tools/build.py --demo
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/demo.cjs
```

使用 `node tests/demo.cjs --capture` 可重新生成模拟截图。演示页不读取本机网络配置，不连接路由器，浏览器测试会检查是否出现 HTTP 请求。请勿把实际路由器配置放进测试样本。

## 验证边界

发布前在隔离的 OpenWrt 25.12.2 x86_64 环境验证安装、升级、取址、规则生成及回退。网络设备、邻居状态、服务启停与 DNS 账户均为模拟。使用 DDNS-GO 6.11.2 配置模块验证生成的命令。未用真实服务商密钥提交 DNS 更新，ARM64 仅做交叉编译和文件校验。

## 依赖说明

联动程序使用 Go 标准库与 yaml.v3，相关声明收录于 [licenses](../licenses)。安装包不含 DDNS-GO、OpenWrt 固件或浏览器。DDNS-GO 需按其[上游项目](https://github.com/jeessy2/ddns-go)单独部署。
