@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
set "PC6_FILE=%~dp0pc6-ddns-install.sh"
if not exist "%PC6_FILE%" goto missing
if not exist "%SystemRoot%\System32\OpenSSH\scp.exe" goto openssh
if not exist "%SystemRoot%\System32\OpenSSH\ssh.exe" goto openssh
echo.
echo   LuCI IPv6 访问管理 3.1
echo.
echo 请先记下未保存的草稿。升级会备份已安装的旧版本并重启 rpcd。
echo 首次连接请核对主机密钥。可能需要输入两次 SSH 密码，输入时没有回显。
echo.
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$ip=(Read-Host '请输入路由器的局域网 IPv4 地址').Trim();" ^
  "if ($ip -notmatch '^[0-9]{1,3}(\.[0-9]{1,3}){3}$' -or -not ($ip -as [ipaddress]) -or ([ipaddress]$ip).ToString() -ne $ip){Write-Host 'IPv4 地址无效，已取消。';exit 1};" ^
  "$target='root@'+$ip; $bin=Join-Path $env:SystemRoot 'System32\OpenSSH';" ^
  "if ((Read-Host ('上传并安装到 '+$target+' ？按 Y 确认')) -ne 'Y'){Write-Host '已取消。';exit 2};" ^
  "& (Join-Path $bin 'scp.exe') -O $env:PC6_FILE ($target+':/tmp/pc6-ddns-install.sh');" ^
  "if ($LASTEXITCODE -ne 0){Write-Host '上传失败，未执行安装。';exit 1};" ^
  "& (Join-Path $bin 'ssh.exe') $target 'sh /tmp/pc6-ddns-install.sh';" ^
  "if ($LASTEXITCODE -ne 0){Write-Host '安装未成功返回，请检查上方提示。';exit 1};" ^
  "Write-Host '请重新登录 LuCI，在网络菜单中打开 IPv6 访问管理，按 Ctrl+F5 刷新。'"
set "result=%ERRORLEVEL%"
pause
exit /b %result%
:missing
echo 请解压整个安装包，保留同目录的 pc6-ddns-install.sh 文件。
goto fail
:openssh
echo 未找到 Windows OpenSSH 客户端，请按说明使用其他 SSH 工具。
:fail
pause
exit /b 1
