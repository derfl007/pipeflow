const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
let server;
app.whenReady().then(async () => {
  process.env.PIPEFLOW_DATA = app.getPath('userData');
  server = require('./server.cjs').start(0, () => {
    const win = new BrowserWindow({ width: 1500, height: 980, minWidth: 850, minHeight: 650, backgroundColor: '#f5f0e5', title: 'Pipeflow', webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
    win.loadURL(`http://127.0.0.1:${server.address().port}`);
    win.webContents.setWindowOpenHandler(({url}) => { if (/^https?:/.test(url)) shell.openExternal(url); return {action:'deny'}; });
  });
});
app.on('window-all-closed', () => { if (server) server.close(); app.quit(); });
