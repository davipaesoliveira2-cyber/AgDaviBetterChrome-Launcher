const minBtn = document.getElementById('min-btn');
const closeBtn = document.getElementById('close-btn');
const mainBtn = document.getElementById('main-btn');
const statusText = document.getElementById('status-text');
const btnText = document.querySelector('.btn-text');
const versionDisplay = document.getElementById('version-display');
const progressContainer = document.getElementById('progress-container');
const progressFill = document.getElementById('progress-fill');
const progressText = document.getElementById('progress-text');

let currentExtensionPath = null;
let isInstalled = false;

// Window Controls
minBtn.addEventListener('click', () => window.electronAPI.minimizeWindow());
closeBtn.addEventListener('click', () => window.electronAPI.closeWindow());

// Initialize
async function init() {
  statusText.textContent = "Verificando Atualizações...";
  btnText.textContent = "Aguarde...";
  mainBtn.disabled = true;

  const response = await window.electronAPI.checkUpdate();
  if (response.success) {
    versionDisplay.textContent = response.version;
    statusText.textContent = "Atualização Disponível";
    statusText.className = "text-accent";
    btnText.textContent = "Baixar e Instalar";
  } else {
    // Falhou em achar release, usaremos master
    versionDisplay.textContent = "Dev Build";
    statusText.textContent = "Pronto para Instalar";
    statusText.className = "text-warning";
    btnText.textContent = "Instalar (Master)";
  }
  mainBtn.disabled = false;
}

init();

// Download Progress listener
window.electronAPI.onDownloadProgress((data) => {
  progressText.textContent = data.status;
  progressFill.style.width = `${data.percent}%`;
});

// Main Action Button
mainBtn.addEventListener('click', async () => {
  if (isInstalled && currentExtensionPath) {
    // Já instalou, agora vai lançar o Chrome
    statusText.textContent = "Iniciando Chrome...";
    const res = await window.electronAPI.launchChrome(currentExtensionPath);
    if (!res.success) {
      alert("Erro ao abrir Chrome: " + res.error);
      statusText.textContent = "Erro ao iniciar";
      statusText.className = "text-danger";
    } else {
      statusText.textContent = "Chrome em Execução!";
      statusText.className = "text-success";
    }
    return;
  }

  // Não instalado, iniciar download
  mainBtn.disabled = true;
  progressContainer.classList.remove('hidden');
  statusText.textContent = "Baixando arquivos...";
  statusText.className = "text-accent";
  
  const result = await window.electronAPI.downloadExtension();
  
  if (result.success) {
    currentExtensionPath = result.path;
    isInstalled = true;
    
    // UI update
    setTimeout(() => {
      progressContainer.classList.add('hidden');
      statusText.textContent = "Extensão Pronta!";
      statusText.className = "text-success";
      btnText.textContent = "Lançar Chrome";
      mainBtn.disabled = false;
      
      // Adicionar estilo especial pro botão de Lançar
      mainBtn.style.background = "var(--success)";
    }, 1000);
  } else {
    alert("Erro no download: " + result.error);
    statusText.textContent = "Erro na Instalação";
    statusText.className = "text-danger";
    mainBtn.disabled = false;
    btnText.textContent = "Tentar Novamente";
    progressContainer.classList.add('hidden');
  }
});
