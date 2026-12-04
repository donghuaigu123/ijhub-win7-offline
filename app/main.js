// ijhub 离线课堂 - Electron 22 主进程
// Electron 22.3.27 是官方最后一个支持 Windows 7/8/8.1 的主版本。
const { app, BrowserWindow, protocol, session, dialog, shell, Menu, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const SCHEME = 'ijhub';
const HOST = 'app';
const WEB_ROOT = path.join(__dirname, 'web');
const HOME_URL = `${SCHEME}://${HOST}/index.html`;

// 便携模式：exe 同目录存在 portable-mode.txt 时，数据写到程序目录的 user-data 文件夹。
// 默认仍写入 %APPDATA%，适合无写入权限的安装目录。
const exeDir = path.dirname(app.getPath('exe'));
const portableFlag = path.join(exeDir, 'portable-mode.txt');
if (fs.existsSync(portableFlag)) {
  try {
    app.setPath('userData', path.join(exeDir, 'user-data'));
  } catch (e) {
    console.warn('无法启用便携数据目录：', e.message);
  }
}

// 老机器兼容开关：exe 同目录存在 disable-gpu.txt，或用 --disable-gpu 启动。
if (fs.existsSync(path.join(exeDir, 'disable-gpu.txt'))) {
  app.commandLine.appendSwitch('disable-gpu');
  app.commandLine.appendSwitch('disable-gpu-compositing');
}

// 注册为 standard + secure 协议，保证相对路径、localStorage 与 fetch 正常工作。
protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      bypassCSP: false,
      allowServiceWorkers: false,
      stream: false
    }
  }
]);

let mainWindow = null;

function safeResolve(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname || '/');
  } catch (e) {
    decoded = '/';
  }
  if (!decoded || decoded === '/') decoded = '/index.html';
  // 去掉开头的斜杠再拼接，阻止越权访问应用目录之外的文件
  const relative = decoded.replace(/^[/\\]+/, '');
  let filePath = path.resolve(WEB_ROOT, relative);
  if (filePath !== WEB_ROOT && !filePath.startsWith(WEB_ROOT + path.sep)) {
    filePath = path.join(WEB_ROOT, '404.html');
  }
  try {
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      filePath = path.join(WEB_ROOT, '404.html');
    }
  } catch (e) {
    filePath = path.join(WEB_ROOT, '404.html');
  }
  return filePath;
}

function registerLocalProtocol() {
  protocol.registerFileProtocol(SCHEME, (request, callback) => {
    try {
      const url = new URL(request.url);
      if (url.host && url.host !== HOST) {
        callback({ path: path.join(WEB_ROOT, '404.html') });
        return;
      }
      callback({ path: safeResolve(url.pathname) });
    } catch (e) {
      callback({ error: -6 });
    }
  });
}

function installOfflineGuards() {
  const ses = session.defaultSession;

  // 1) 彻底阻断应用内一切远程请求，确保离线可用、无数据外传。
  ses.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (details, callback) => callback({ cancel: true })
  );

  // 2) 本地页面补充 CSP：只允许本地协议与 data/blob，拒绝远程脚本与连接。
  ses.webRequest.onHeadersReceived(
    { urls: [`${SCHEME}://*/*`] },
    (details, callback) => {
      const csp = [
        "default-src 'self' ijhub: data: blob:",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' ijhub: blob:",
        "style-src 'self' 'unsafe-inline' ijhub:",
        "img-src 'self' ijhub: data: blob:",
        "font-src 'self' ijhub: data:",
        "connect-src 'self' ijhub:",
        "media-src 'self' ijhub: data: blob:",
        "frame-src 'self' ijhub:",
        "object-src 'none'",
        "base-uri 'self'"
      ].join('; ');
      const headers = (details.responseHeaders || []).filter(
        (h) => h.name.toLowerCase() !== 'content-security-policy'
      );
      headers.push({ name: 'Content-Security-Policy', value: csp });
      callback({ responseHeaders: headers });
    }
  );
}

function askOpenExternal(url) {
  if (!/^https?:\/\//i.test(url)) return;
  const win = BrowserWindow.getFocusedWindow() || mainWindow;
  dialog.showMessageBox(win, {
    type: 'question',
    buttons: ['用系统浏览器打开', '取消'],
    defaultId: 1,
    cancelId: 1,
    title: '外部链接',
    message: '该链接需要联网，是否使用系统浏览器打开？',
    detail: url
  }).then((result) => {
    if (result.response === 0) shell.openExternal(url);
  }).catch(() => {});
}

function installLinkGuards() {
  app.on('web-contents-created', (event, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      askOpenExternal(url);
      return { action: 'deny' };
    });
    contents.on('will-navigate', (event, url) => {
      if (/^https?:\/\//i.test(url)) {
        event.preventDefault();
        askOpenExternal(url);
      } else if (!url.startsWith(`${SCHEME}://`)) {
        event.preventDefault();
      }
    });
  });
}

function buildMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        { label: '返回首页', accelerator: 'Ctrl+Home', click: () => mainWindow && mainWindow.loadURL(HOME_URL) },
        { label: '重新加载', accelerator: 'Ctrl+R', role: 'reload' },
        { type: 'separator' },
        { label: '退出', accelerator: 'Alt+F4', role: 'quit' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { label: '放大', role: 'zoomIn' },
        { label: '缩小', role: 'zoomOut' },
        { label: '实际大小', role: 'resetZoom' },
        { type: 'separator' },
        { label: '全屏', role: 'togglefullscreen' }
      ]
    },
    {
      label: '帮助',
      submenu: [
        { label: '离线版说明', click: () => mainWindow && mainWindow.loadURL(`${SCHEME}://${HOST}/offline.html`) },
        { label: '关于', click: () => {
          dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: '关于 ijhub 离线课堂',
            message: `ijhub 离线课堂 v${app.getVersion()}`,
            detail: '基于 zhangzhangfish1127/ijhub 制作的 Win7 兼容离线桌面版。\n原站内容与版权归原作者所有。'
          });
        } }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const iconPath = path.join(__dirname, 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 820,
    minHeight: 560,
    title: 'ijhub 离线课堂',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  mainWindow.loadURL(HOME_URL);
  mainWindow.on('closed', () => { mainWindow = null; });
}

ipcMain.handle('open-external', (event, url) => {
  askOpenExternal(url);
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    registerLocalProtocol();
    installOfflineGuards();
    installLinkGuards();
    buildMenu();
    createWindow();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
