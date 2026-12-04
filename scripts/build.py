#!/usr/bin/env python3
"""
打包 ijhub 离线课堂的 Windows 便携版。
用法：
    python3 scripts/build.py            # 同时构建 x64 与 ia32
    python3 scripts/build.py x64        # 只构建 64 位
    python3 scripts/build.py ia32       # 只构建 32 位

产物位于 build/ 目录：
    ijhub-offline-win7-x64.zip
    ijhub-offline-win7-ia32.zip
"""
import hashlib
import os
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ELECTRON_VERSION = "22.3.27"
RELEASE_URL = f"https://github.com/electron/electron/releases/download/v{ELECTRON_VERSION}"
ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"
CACHE = BUILD / "cache"
APP_DIR = ROOT / "app"
ARCHS = {"x64", "ia32"}


def run(cmd, **kwargs):
    print("+", " ".join(str(c) for c in cmd), flush=True)
    subprocess.run([str(c) for c in cmd], check=True, **kwargs)


def download(url, target):
    if target.exists() and target.stat().st_size > 10_000_000:
        print(f"使用缓存：{target.name}")
        return
    run(["curl", "-fL", "--retry", "3", "--retry-delay", "3", "-o", target, url])


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def verify(arch, zip_path):
    sums = CACHE / "SHASUMS256.txt"
    download(f"{RELEASE_URL}/SHASUMS256.txt", sums)
    name = f"electron-v{ELECTRON_VERSION}-win32-{arch}.zip"
    expected = None
    for line in sums.read_text(encoding="utf-8").splitlines():
        parts = line.split()
        if len(parts) >= 2 and parts[1].strip().lstrip("*") == name:
            expected = parts[0].strip()
            break
    if not expected:
        print("! 未在官方校验文件中找到条目，跳过校验")
        return
    actual = sha256(zip_path)
    if actual.lower() != expected.lower():
        raise RuntimeError(f"校验失败：{name}\n期望 {expected}\n实际 {actual}")
    print(f"校验通过：{name}")


def build(arch):
    zip_name = f"electron-v{ELECTRON_VERSION}-win32-{arch}.zip"
    zip_path = CACHE / zip_name
    download(f"{RELEASE_URL}/{zip_name}", zip_path)
    verify(arch, zip_path)

    runtime_dir = BUILD / f"runtime-{arch}"
    if runtime_dir.exists():
        shutil.rmtree(runtime_dir)
    runtime_dir.mkdir(parents=True)
    with zipfile.ZipFile(zip_path) as zf:
        zf.extractall(runtime_dir)

    out_dir = BUILD / f"ijhub-offline-win7-{arch}"
    if out_dir.exists():
        shutil.rmtree(out_dir)
    shutil.copytree(runtime_dir, out_dir)

    # 替换默认示例应用
    resources = out_dir / "resources"
    default_app = resources / "default_app.asar"
    if default_app.exists():
        default_app.unlink()
    app_target = resources / "app"
    if app_target.exists():
        shutil.rmtree(app_target)
    shutil.copytree(APP_DIR, app_target, ignore=shutil.ignore_patterns("__pycache__"))

    electron_exe = out_dir / "electron.exe"
    if electron_exe.exists():
        electron_exe.rename(out_dir / "ijhub.exe")
    else:
        raise RuntimeError("未找到 electron.exe，解压结构异常")

    # 随包说明与快捷启动脚本（ASCII 文件名，避免部分老系统编码问题）
    (out_dir / "README.txt").write_text(
        "ijhub 离线课堂 - Windows 便携版\n"
        "================================\n"
        "1. 双击 ijhub.exe 启动。\n"
        "2. 系统位数必须与压缩包后缀一致（x64 / ia32）。\n"
        "3. 若启动异常，双击 START-GPU-SAFE.bat 以软件渲染模式启动。\n"
        "4. 若希望把数据存入 U 盘，创建空的 portable-mode.txt 文件后重启。\n"
        "5. 完整说明请在应用内点击“离线版说明”。\n",
        encoding="utf-8",
    )
    (out_dir / "START.bat").write_text(
        '@echo off\nstart "" "%~dp0ijhub.exe"\n', encoding="ascii"
    )
    (out_dir / "START-GPU-SAFE.bat").write_text(
        '@echo off\nstart "" "%~dp0ijhub.exe" --disable-gpu\n', encoding="ascii"
    )

    archive = BUILD / f"ijhub-offline-win7-{arch}.zip"
    if archive.exists():
        archive.unlink()
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for file in sorted(out_dir.rglob("*")):
            if file.is_file():
                zf.write(file, file.relative_to(out_dir.parent))
    print(f"完成：{archive}  ({archive.stat().st_size / 1024 / 1024:.1f} MB)")


def main():
    selected = sys.argv[1:] or sorted(ARCHS)
    unknown = set(selected) - ARCHS
    if unknown:
        raise SystemExit(f"未知架构：{unknown}，可选 {sorted(ARCHS)}")
    BUILD.mkdir(exist_ok=True)
    CACHE.mkdir(exist_ok=True)
    for arch in selected:
        build(arch)


if __name__ == "__main__":
    main()
