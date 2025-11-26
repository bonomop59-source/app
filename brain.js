/**
 * 🧠 BRAIN - Sistema di Gestione Centralizzato EasyStore
 * 
 * Gestisce automaticamente:
 * - Rilevamento backend
 * - Sincronizzazione dati
 * - Stato applicazione
 * - Configurazione
 */

class EasyStoreBrain {
  constructor() {
    this.status = {
      backend: {
        available: false,
        url: null,
        lastCheck: null,
        error: null
      },
      sync: {
        inProgress: false,
        lastSync: null,
        synced: false
      },
      data: {
        localUsers: 0,
        localMessages: 0,
        backendUsers: 0,
        backendMessages: 0
      }
    };
    
    this.checkInterval = null;
    this.retryCount = 0;
    this.maxRetries = 5;
    
    this.init();
  }

  // Inizializza il cervello
  async init() {
    console.log('🧠 EasyStore Brain - Inizializzazione...');
    
    // Carica stato salvato
    this.loadState();
    
    // Verifica backend
    await this.checkBackend();
    
    // Avvia monitoraggio continuo
    this.startMonitoring();
    
    // Mostra pannello di controllo se necessario
    if (this.shouldShowControlPanel()) {
      this.showControlPanel();
    }
  }

  // Verifica backend con strategia intelligente
  async checkBackend() {
    console.log('🔍 Brain: Verifica backend...');
    
    const urlsToTry = this.getAllPossibleBackendURLs();
    
    for (const url of urlsToTry) {
      try {
        // Normalizza URL (rimuovi tutti i trailing slash, aggiungi /api se manca)
        let normalizedUrl = url.trim().replace(/\/+$/, ''); // Rimuovi trailing slash
        // Assicura che finisca con /api (senza trailing slash)
        if (!normalizedUrl.endsWith('/api')) {
          normalizedUrl = normalizedUrl.replace(/\/+$/, '') + '/api';
        }
        // Costruisci URL status evitando doppi slash
        const statusUrl = normalizedUrl.replace(/\/+$/, '') + '/status';
        
        const response = await fetch(statusUrl, {
          method: 'GET',
          signal: AbortSignal.timeout(5000), // Aumentato timeout
          headers: {
            'Accept': 'application/json'
          }
        });
        
        // Accetta 200, 503 (backend online anche se con problemi)
        if (response.ok || response.status === 200 || response.status === 503) {
          const data = await response.json();
          this.status.backend.available = true;
          this.status.backend.url = normalizedUrl; // Usa URL normalizzato
          this.status.backend.lastCheck = Date.now();
          this.status.backend.error = null;
          this.retryCount = 0;
          
          console.log(`✅ Brain: Backend trovato su ${normalizedUrl}`);
          
          if (response.status === 503) {
            console.log(`⚠️ Brain: Backend online ma con problemi (503) - L'app funzionerà comunque`);
          }
          
          // Salva stato
          this.saveState();
          
          // Aggiorna API client
          this.updateAPIClient(normalizedUrl);
          
          // Avvia sincronizzazione se necessario
          if (!this.status.sync.synced) {
            this.startAutoSync();
          }
          
          return true;
        }
      } catch (error) {
        // Non loggare errori per URL di fallback che non esistono (normale)
        // Logga solo se è un URL configurato dall'utente o se DEBUG è attivo
        const isConfiguredUrl = url === localStorage.getItem('brain_backend_url') || 
                                url === window.API_URL || 
                                url === window.EASYSTORE_CONFIG?.API_URL;
        
        if (isConfiguredUrl || window.EASYSTORE_CONFIG?.DEBUG) {
          // Se è un errore CORS, fornisci suggerimento
          if (error.message.includes('CORS') || error.message.includes('Access-Control')) {
            console.warn(`⚠️ Brain: ${url} - Errore CORS. Verifica CORS_ORIGIN nel backend.`);
          } else {
            console.log(`❌ Brain: ${url} non disponibile: ${error.message}`);
          }
        }
        continue;
      }
    }
    
    // Nessun backend trovato
    this.status.backend.available = false;
    this.status.backend.url = null;
    this.status.backend.lastCheck = Date.now();
    this.status.backend.error = 'Nessun backend raggiungibile';
    this.retryCount++;
    
    console.log('⚠️ Brain: Nessun backend disponibile');
    this.saveState();
    
    return false;
  }

  // Ottiene tutti i possibili URL backend da provare
  getAllPossibleBackendURLs() {
    const urls = [];
    
    // 1. URL configurato esplicitamente
    if (window.API_URL) {
      urls.push(window.API_URL);
    }
    
    // 2. URL da config
    if (window.EASYSTORE_CONFIG?.API_URL) {
      urls.push(window.EASYSTORE_CONFIG.API_URL);
    }
    
    // 3. URL salvati in localStorage (da tentativi precedenti)
    const savedURLs = JSON.parse(localStorage.getItem('brain_backend_urls') || '[]');
    urls.push(...savedURLs);
    
    // 4. Localhost (solo se siamo in locale)
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      urls.push('http://localhost:3001/api');
    }
    
    // 5. URL da fallback config
    if (window.EASYSTORE_CONFIG?.FALLBACK_API_URLS) {
      urls.push(...window.EASYSTORE_CONFIG.FALLBACK_API_URLS);
    }
    
    // 6. URL salvato in localStorage (priorità alta)
    const savedBackendUrl = localStorage.getItem('brain_backend_url');
    if (savedBackendUrl) {
      urls.unshift(savedBackendUrl); // Aggiungi all'inizio (massima priorità)
    }
    
    // 7. URL comuni (solo se siamo online)
    if (window.location.hostname.includes('netlify.app') || 
        window.location.hostname.includes('vercel.app') ||
        window.location.hostname.includes('github.io')) {
      
      // Se c'è un URL Railway salvato, prova varianti
      if (savedBackendUrl && savedBackendUrl.includes('railway')) {
        const baseMatch = savedBackendUrl.match(/https?:\/\/([^\/]+)/);
        if (baseMatch) {
          const baseDomain = baseMatch[1];
          urls.push(
            savedBackendUrl.replace('.railway.app', '.up.railway.app'),
            savedBackendUrl.replace('.up.railway.app', '.railway.app')
          );
        }
      }
      
      urls.push(
        'https://easystore-backend.vercel.app/api',
        'https://easystore-backend.railway.app/api',
        'https://easystore-backend.up.railway.app/api',
        'https://easystore-api.onrender.com/api',
        'https://easystore-backend.herokuapp.com/api'
      );
    }
    
    // Rimuovi duplicati e URL vuoti
    return [...new Set(urls.filter(url => url && url.trim()))];
  }

  // Aggiorna API client con URL funzionante
  updateAPIClient(url) {
    if (window.API) {
      // Aggiorna URL
      if (typeof window.API.setBaseURL === 'function') {
        window.API.setBaseURL(url);
      } else {
        Object.defineProperty(window, 'API_BASE_URL_ACTIVE', {
          value: url,
          writable: false
        });
      }
      
      // Forza riabilitazione API
      if (typeof window.API.setEnabled === 'function') {
        window.API.setEnabled(true);
      }
      
      // Forza riabilitazione anche nella variabile interna
      if (window.API.isEnabled) {
        // L'API client userà API_BASE_URL_ACTIVE per le chiamate
      }
    }
    
    // Salva URL funzionante per prossimi tentativi
    const savedURLs = JSON.parse(localStorage.getItem('brain_backend_urls') || '[]');
    if (!savedURLs.includes(url)) {
      savedURLs.unshift(url);
      // Mantieni solo ultimi 5
      localStorage.setItem('brain_backend_urls', JSON.stringify(savedURLs.slice(0, 5)));
    }
  }

  // Avvia sincronizzazione automatica
  async startAutoSync() {
    if (this.status.sync.inProgress) {
      return;
    }
    
    if (!this.status.backend.available) {
      return;
    }
    
    if (window.autoSyncToBackend) {
      this.status.sync.inProgress = true;
      console.log('🔄 Brain: Avvio sincronizzazione...');
      
      try {
        await window.autoSyncToBackend();
        this.status.sync.synced = true;
        this.status.sync.lastSync = Date.now();
        this.status.sync.inProgress = false;
        this.saveState();
        console.log('✅ Brain: Sincronizzazione completata');
      } catch (error) {
        this.status.sync.inProgress = false;
        console.error('❌ Brain: Errore sincronizzazione:', error);
      }
    }
  }

  // Monitoraggio continuo
  startMonitoring() {
    // Verifica backend ogni 30 secondi
    this.checkInterval = setInterval(() => {
      this.checkBackend();
    }, 30000);
    
    // Aggiorna statistiche ogni 10 secondi
    setInterval(() => {
      this.updateDataStats();
    }, 10000);
  }

  // Aggiorna statistiche dati
  updateDataStats() {
    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const messages = JSON.parse(localStorage.getItem('messages') || '[]');
      
      this.status.data.localUsers = users.length;
      this.status.data.localMessages = messages.length;
      
      // Se backend disponibile, prova a contare dati backend
      if (this.status.backend.available && window.API) {
        // Questo verrà aggiornato quando carichiamo i dati
      }
    } catch (error) {
      // Ignora errori
    }
  }

  // Salva stato
  saveState() {
    try {
      localStorage.setItem('brain_state', JSON.stringify({
        backend: this.status.backend,
        sync: this.status.sync,
        lastUpdate: Date.now()
      }));
    } catch (error) {
      console.error('Errore salvataggio stato brain:', error);
    }
  }

  // Carica stato salvato
  loadState() {
    try {
      const saved = localStorage.getItem('brain_state');
      if (saved) {
        const state = JSON.parse(saved);
        this.status.backend = { ...this.status.backend, ...state.backend };
        this.status.sync = { ...this.status.sync, ...state.sync };
      }
    } catch (error) {
      // Ignora errori
    }
  }

  // Mostra pannello di controllo
  showControlPanel() {
    // Rimuovi pannello esistente se presente
    const existing = document.getElementById('brain-control-panel');
    if (existing) {
      existing.remove();
    }
    
    const panel = document.createElement('div');
    panel.id = 'brain-control-panel';
    panel.innerHTML = this.getControlPanelHTML();
    panel.style.cssText = this.getControlPanelStyles();
    
    document.body.appendChild(panel);
    
    // Aggiungi event listeners
    this.attachControlPanelListeners(panel);
    
    // Aggiorna periodicamente
    setInterval(() => {
      this.updateControlPanel();
    }, 2000);
  }

  // HTML pannello di controllo
  getControlPanelHTML() {
    const backendStatus = this.status.backend.available ? '✅ Online' : '❌ Offline';
    const backendURL = this.status.backend.url || 'Nessuno';
    const syncStatus = this.status.sync.synced ? '✅ Sincronizzato' : '⏳ In attesa';
    
    return `
      <div class="brain-panel-header">
        <h3>🧠 EasyStore Brain</h3>
        <button class="brain-close-btn" onclick="window.brain.hideControlPanel()">✕</button>
      </div>
      <div class="brain-panel-content">
        <div class="brain-section">
          <h4>📡 Backend</h4>
          <div class="brain-status">${backendStatus}</div>
          <div class="brain-url">${backendURL}</div>
          <button class="brain-btn" onclick="window.brain.forceCheckBackend()">🔄 Ricontrolla</button>
        </div>
        <div class="brain-section">
          <h4>🔄 Sincronizzazione</h4>
          <div class="brain-status">${syncStatus}</div>
          <button class="brain-btn" onclick="window.brain.forceSync()">🔄 Sincronizza Ora</button>
        </div>
        <div class="brain-section">
          <h4>📊 Dati</h4>
          <div>Utenti Locali: ${this.status.data.localUsers}</div>
          <div>Messaggi Locali: ${this.status.data.localMessages}</div>
        </div>
        <div class="brain-section">
          <h4>⚙️ Configurazione</h4>
          <input type="text" id="brain-backend-url" placeholder="URL Backend (es: https://backend.com/api)" 
                 value="${this.status.backend.url || ''}">
          <button class="brain-btn" onclick="window.brain.saveBackendURL()">💾 Salva URL</button>
        </div>
      </div>
    `;
  }

  // Stili pannello
  getControlPanelStyles() {
    return `
      position: fixed;
      top: 20px;
      right: 20px;
      width: 350px;
      background: rgba(0, 0, 0, 0.95);
      border: 2px solid #00e6d1;
      border-radius: 8px;
      padding: 0;
      z-index: 99999;
      font-family: Arial, sans-serif;
      color: #00e6d1;
      box-shadow: 0 4px 20px rgba(0, 230, 209, 0.3);
    `;
  }

  // Attacca event listeners
  attachControlPanelListeners(panel) {
    // Stili inline per il pannello
    const style = document.createElement('style');
    style.textContent = `
      #brain-control-panel {
        font-size: 14px;
      }
      .brain-panel-header {
        background: #00e6d1;
        color: #000;
        padding: 15px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-radius: 6px 6px 0 0;
      }
      .brain-panel-header h3 {
        margin: 0;
        font-size: 18px;
      }
      .brain-close-btn {
        background: transparent;
        border: none;
        color: #000;
        font-size: 20px;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
      }
      .brain-panel-content {
        padding: 15px;
      }
      .brain-section {
        margin-bottom: 20px;
        padding-bottom: 15px;
        border-bottom: 1px solid rgba(0, 230, 209, 0.3);
      }
      .brain-section:last-child {
        border-bottom: none;
      }
      .brain-section h4 {
        margin: 0 0 10px 0;
        color: #00e6d1;
        font-size: 16px;
      }
      .brain-status {
        font-weight: bold;
        margin: 5px 0;
      }
      .brain-url {
        font-size: 12px;
        color: rgba(0, 230, 209, 0.7);
        word-break: break-all;
        margin: 5px 0;
      }
      .brain-btn {
        background: #00e6d1;
        color: #000;
        border: none;
        padding: 8px 15px;
        border-radius: 4px;
        cursor: pointer;
        font-weight: bold;
        margin-top: 10px;
        width: 100%;
      }
      .brain-btn:hover {
        background: #00b8a3;
      }
      #brain-backend-url {
        width: 100%;
        padding: 8px;
        background: rgba(0, 0, 0, 0.5);
        border: 1px solid #00e6d1;
        color: #00e6d1;
        border-radius: 4px;
        margin-top: 10px;
        box-sizing: border-box;
      }
    `;
    document.head.appendChild(style);
  }

  // Aggiorna pannello
  updateControlPanel() {
    const panel = document.getElementById('brain-control-panel');
    if (panel) {
      const content = panel.querySelector('.brain-panel-content');
      if (content) {
        content.innerHTML = this.getControlPanelHTML().split('</div>').slice(1).join('</div>');
        this.attachControlPanelListeners(panel);
      }
    }
  }

  // Nascondi pannello
  hideControlPanel() {
    const panel = document.getElementById('brain-control-panel');
    if (panel) {
      panel.remove();
      localStorage.setItem('brain_panel_hidden', 'true');
    }
  }

  // Mostra pannello se necessario
  shouldShowControlPanel() {
    // Mostra sempre per ora (puoi cambiare questa logica)
    return !localStorage.getItem('brain_panel_hidden');
  }

  // Forza controllo backend
  async forceCheckBackend() {
    console.log('🔄 Brain: Controllo backend forzato...');
    await this.checkBackend();
    this.updateControlPanel();
  }

  // Forza sincronizzazione
  async forceSync() {
    if (window.autoSyncToBackend) {
      await window.autoSyncToBackend();
      this.status.sync.synced = true;
      this.status.sync.lastSync = Date.now();
      this.saveState();
      this.updateControlPanel();
    }
  }

  // Salva URL backend
  saveBackendURL() {
    const input = document.getElementById('brain-backend-url');
    if (input && input.value.trim()) {
      const url = input.value.trim();
      
      // Salva in config
      if (!window.EASYSTORE_CONFIG) {
        window.EASYSTORE_CONFIG = {};
      }
      window.EASYSTORE_CONFIG.API_URL = url;
      
      // Salva in localStorage
      localStorage.setItem('brain_backend_url', url);
      
      // Ricontrolla backend
      this.checkBackend();
      this.updateControlPanel();
      
      alert('✅ URL salvato! Ricontrollo backend...');
    }
  }

  // Ottieni stato completo
  getStatus() {
    return { ...this.status };
  }
}

// Inizializza brain quando tutto è pronto
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    // Aspetta che API client sia caricato
    setTimeout(() => {
      window.brain = new EasyStoreBrain();
      console.log('🧠 EasyStore Brain attivo!');
    }, 1000);
  });
}

