const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const AdmZip = require('adm-zip');
const { exec } = require('child_process');

// GitHub Repo config
const GITHUB_OWNER = 'davipaesoliveira2-cyber';
const GITHUB_REPO = 'AgDaviBetterChrome';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 500,
    frame: false, // Frameless window
    transparent: true,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    },
    icon: path.join(__dirname, 'src', 'assets', 'icon.png')
  });

  mainWindow.loadFile('src/index.html');
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// IPC for Titlebar
ipcMain.on('window-minimize', () => {
  mainWindow.minimize();
});

ipcMain.on('window-close', () => {
  app.quit();
});

// IPC for Extension Logic
ipcMain.handle('check-update', async () => {
  try {
    const response = await axios.get(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`);
    return { success: true, version: response.data.tag_name, releaseInfo: response.data };
  } catch (error) {
    // Se não houver releases, podemos usar o branch master para testes
    return { success: false, error: 'No releases found yet. Publish a release on GitHub first.' };
  }
});

// Baixar o zip do master branch caso não tenha release (Para facilitar testes iniciais)
ipcMain.handle('download-extension', async (event) => {
  try {
    const appDataPath = app.getPath('userData');
    const extractPath = path.join(appDataPath, 'ExtensionData');
    const zipPath = path.join(appDataPath, 'extension.zip');

    // Avisar UI que começou
    event.sender.send('download-progress', { status: 'Downloading...', percent: 10 });

    const zipUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/archive/refs/heads/master.zip`;
    
    const response = await axios({
      method: 'GET',
      url: zipUrl,
      responseType: 'stream'
    });

    const writer = fs.createWriteStream(zipPath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', () => {
        event.sender.send('download-progress', { status: 'Extracting...', percent: 80 });
        try {
          const zip = new AdmZip(zipPath);
          // Extrai sobrescrevendo
          zip.extractAllTo(extractPath, true);
          event.sender.send('download-progress', { status: 'Done', percent: 100 });
          
          // O caminho final onde fica o manifest.json
          // Como o github empacota na pasta "AgDaviBetterChrome-master/extension", nós montamos o path:
          const finalExtPath = path.join(extractPath, 'AgDaviBetterChrome-master', 'extension');
          
          resolve({ success: true, path: finalExtPath });
        } catch(e) {
          reject({ success: false, error: e.message });
        }
      });
      writer.on('error', (err) => {
        reject({ success: false, error: err.message });
      });
    });

  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('launch-chrome', async (event, extensionPath) => {
  try {
    // Caminhos padrão do Chrome no Windows
    const chromePaths = [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    ];
    
    let chromeExe = null;
    for (const p of chromePaths) {
      if (fs.existsSync(p)) {
        chromeExe = p;
        break;
      }
    }

    if (!chromeExe) {
      return { success: false, error: 'Google Chrome não foi encontrado.' };
    }

    // Lançar o Chrome passando o path da extensão
    const command = `"${chromeExe}" --load-extension="${extensionPath}"`;
    exec(command);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
