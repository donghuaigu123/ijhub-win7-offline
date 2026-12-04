# ijhub 离线课堂（Windows 7 兼容版）

[![Electron 22](https://img.shields.io/badge/Electron-22.3.27-blue)](https://www.electronjs.org/)
[![Windows 7](https://img.shields.io/badge/Windows-7%2F8%2F8.1%2F10%2F11-green)](#系统要求)
[![离线可用](https://img.shields.io/badge/Offline-100%25-brightgreen)](#完全离线)

把开源项目 [zhangzhangfish1127/ijhub](https://github.com/zhangzhangfish1127/ijhub) 的初中全科交互实验室，重新封装成 **解压即用、断网可用** 的 Windows 桌面软件。原站的物理、化学、生物、地理、数学实验与题库全部保留；原依赖云端接口的记录备份改为本地实现。

> 这是非官方桌面封装版。原站内容与交互实验版权归原作者 [@zhangzhangfish1127](https://github.com/zhangzhangfish1127) 所有，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 下载

前往 [Releases](https://github.com/donghuaigu123/ijhub-win7-offline/releases/latest) 下载：

| 文件 | 适用系统 |
| --- | --- |
| `ijhub-offline-win7-x64.zip` | 64 位 Windows 7 SP1 / 8 / 8.1 / 10 / 11 |
| `ijhub-offline-win7-ia32.zip` | 32 位 Windows 7 SP1 / 8 / 8.1 / 10 / 11 |

解压后双击 `ijhub.exe` 即可，**不需要安装** .NET、Java、Python 或任何运行环境。

## 系统要求

- Windows 7 **SP1** 及以上（Win7 SP0、XP、Vista 不在支持范围内）。
- 32 位系统必须用 `ia32` 包，64 位系统建议用 `x64` 包。
- 本版基于 **Electron 22.3.27 / Chromium 108**——这是 Electron 官方最后一个支持 Windows 7/8/8.1 的主版本（[官方说明](https://electronjs.org/zh/blog/windows-7-to-8-1-deprecation-notice)）。

## 做了哪些本地化改造

1. **完全离线**：所有页面、脚本、图片、题库打包进程序；主进程阻断所有 HTTP/HTTPS/WebSocket 请求，并补充 CSP，应用本身不会联网。
2. **备份不再依赖云端**：原 `/api/sync` 加解密接口用完全相同的算法在浏览器本地实现，导出的备份文件与原站互相兼容。
3. **本地协议加载**：使用自定义 `ijhub://` 协议而不是 `file://`，相对路径、`localStorage`、页面跳转在 Windows 上稳定工作；找不到页面时显示本地 404 页。
4. **外链可控**：GitHub、网盘等需要联网的链接会弹窗确认，确认后只调用系统浏览器打开。
5. **便携模式**：exe 同目录放一个空的 `portable-mode.txt`，学习和做题数据就会写进程序目录的 `user-data`，方便放 U 盘带走；默认写在 `%APPDATA%\ijhub-win7-offline`。
6. **老机器兼容开关**：exe 同目录放 `disable-gpu.txt`，或运行 `START-GPU-SAFE.bat`，以软件渲染方式启动，规避老显卡驱动问题。
7. **中文菜单与说明**：菜单提供返回首页、缩放、全屏、离线版说明等；首页加入“离线版说明”入口。

## 数据与安全

- 做题记录、色觉模式偏好保存在浏览器 `localStorage`，位于上述用户数据目录。
- 首页的“导出/导入记录”仍可用：生成带校验码的 `.log` 文件，手动拷贝到另一台电脑恢复。
- 没有任何账号系统、遥测或上传行为。

## 从源码构建

在 Linux/macOS 上（需要 Python 3、curl、unzip）：

```bash
git clone https://github.com/donghuaigu123/ijhub-win7-offline.git
cd ijhub-win7-offline
python3 scripts/build.py          # 构建 x64 + ia32
python3 scripts/build.py x64      # 只构建 64 位
```

脚本会下载 Electron 22.3.27 官方 Windows 二进制并用 `SHASUMS256.txt` 校验，产物输出到 `build/*.zip`。

## 项目结构

```
app/
  main.js            Electron 主进程：本地协议、离线拦截、菜单、外链处理
  preload.js         安全的渲染进程桥接
  icon.ico/png       应用图标
  web/               原站文件 + 离线适配后的页面
    shared/local-sync.js   本地版记录加解密
    offline.html           离线版说明
scripts/build.py      Windows 便携版打包脚本
```

## 许可与致谢

- 原项目：[zhangzhangfish1127/ijhub](https://github.com/zhangzhangfish1127/ijhub)，作者 zhangzhangfish。原仓库未声明开源许可证，因此其网页内容、图形与实验代码仍归原作者所有。
- 本仓库新增的封装代码、构建脚本与文档采用 MIT 许可（见 [LICENSE](LICENSE)），但不覆盖上述原始内容。
- Electron 与 Chromium 按其各自许可证发布。

如需商业使用或再分发原始内容，请先与原作者联系取得授权。
