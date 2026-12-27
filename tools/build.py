"""Build the LuCI page, offline demo, and self-contained dual-architecture release."""
from pathlib import Path
from hashlib import sha256
from tempfile import TemporaryDirectory
import base64
import gzip
import json
import os
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
VERSION = "3.1.0"
INSTALL = "pc6-ddns-install.sh"
DEMO = "pc6panel-demo.html"


def text(name):
    return (ROOT / name).read_text(encoding="utf-8").rstrip()


def render():
    panel = text("ui/panel.js").replace("/*PANEL_CSS*/", text("ui/panel.css"))
    view = text("ui/luci.js.in").replace("/*PANEL_JS*/", panel)
    demo = """<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>IPv6 访问管理 · 离线演示</title>
<style>body{margin:0;background:#fffef5}</style></head><body><script>
""" + panel + "\n" + text("ui/demo.js") + "\n</script></body></html>\n"
    DIST.mkdir(exist_ok=True)
    (DIST / DEMO).write_bytes(demo.encode())
    (DIST / "pc6panel.js").write_bytes((view + "\n").encode())
    return view


def build(view):
    parts = {
        "pc6panel": text("router/pc6panel"),
        "view": view,
        "menu": text("router/menu.json"),
        "acl": text("router/acl.json"),
        "init": text("router/init"),
    }
    for key in ["menu", "acl"]:
        json.loads(parts[key])
    payload = []
    for name, value in parts.items():
        if "PC6_BODY" in value.splitlines():
            raise ValueError(name)
        payload.append("cat >\"$stage/" + name + "\" <<'PC6_BODY'\n" + value + "\nPC6_BODY")
    script = text("packaging/installer.sh.in").replace("@PAYLOAD@", "\n".join(payload)) + "\n"
    with TemporaryDirectory() as temp:
        for arch, machine in [("amd64", 62), ("arm64", 183)]:
            exe = Path(temp) / ("pc6-" + arch)
            env = dict(os.environ, CGO_ENABLED="0", GOOS="linux", GOARCH=arch, GOWORK="off")
            subprocess.run(["go", "build", "-mod=readonly", "-trimpath", "-buildvcs=false",
                            "-ldflags", "-s -w", "-o", str(exe), "."],
                           cwd=ROOT / "bridge", env=env, check=True)
            binary = exe.read_bytes()
            if binary[:4] != b"\x7fELF" or int.from_bytes(binary[18:20], "little") != machine:
                raise ValueError("Unexpected binary format")
            digest = sha256(binary).hexdigest()
            print(arch, digest)
            script = script.replace("@SHA256_" + arch + "@", digest)
            raw = base64.b64encode(gzip.compress(binary, compresslevel=9, mtime=0)).decode("ascii")
            script += "#pc6-" + arch + "\n"
            script += "\n".join(raw[n:n+4096] for n in range(0, len(raw), 4096)) + "\n#end\n"
    if "@SHA256_" in script or "@PAYLOAD@" in script:
        raise ValueError("Missing installer sections")
    (DIST / INSTALL).write_bytes(script.encode())


def release():
    name = "luci-app-pc6panel-v" + VERSION + ".zip"
    files = {f: (DIST / f).read_bytes() for f in [INSTALL, DEMO]}
    windows = "pc6-ddns-windows.cmd"
    files[windows] = (text("packaging/" + windows).replace("\n", "\r\n") + "\r\n").encode()
    for file in ["docs/guide.md", "docs/troubleshooting.md", "docs/panel.png",
                 "licenses/Go-LICENSE.txt", "licenses/yaml.v3-LICENSE.txt",
                 "licenses/yaml.v3-NOTICE.txt"]:
        files[file] = (ROOT / file).read_bytes()
    files["README.md"] = (text("packaging/README.md") + "\n").encode()
    with zipfile.ZipFile(DIST / name, "w") as z:
        for filename, content in sorted(files.items()):
            entry = zipfile.ZipInfo(filename, (2025, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = (0o100755 if filename == INSTALL else 0o100644) << 16
            z.writestr(entry, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(DIST / name) as z:
        if z.testzip() is not None or any(z.read(k) != v for k, v in files.items()):
            raise ValueError("ZIP verification failed")
    report = "".join(sha256((DIST / f).read_bytes()).hexdigest() + "  " + f + "\n"
                     for f in [name, DEMO, INSTALL])
    (DIST / "SHA256SUMS").write_bytes(report.encode())
    print(report, end="")


if __name__ == "__main__":
    view = render()
    if "--demo" not in sys.argv:
        build(view)
        release()
