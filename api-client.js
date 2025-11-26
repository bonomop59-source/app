// API Client per EasyStore App
// SOLO BACKEND - Nessun fallback offline

// Rileva automaticamente l'URL dell'API in base all'ambiente
function getAPIBaseURL() {
  // 1. Se c'è una variabile d'ambiente configurata (priorità massima)
  if (window.API_URL) {
    return window.API_URL;
  }
  
  // 2. Se c'è configurazione in EASYSTORE_CONFIG
  if (window.EASYSTORE_CONFIG && window.EASYSTORE_CONFIG.API_URL) {
    return window.EASYSTORE_CONFIG.API_URL;
  }
  
  // 3. Se siamo in localhost, usa localhost
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:3001/api';
  }
  
  // 4. Se siamo su Netlify, prova URL backend comuni
  const possibleBackendURLs = [];
  
  // Aggiungi URL da config se disponibili
  if (window.EASYSTORE_CONFIG && window.EASYSTORE_CONFIG.FALLBACK_API_URLS) {
    possibleBackendURLs.push(...window.EASYSTORE_CONFIG.FALLBACK_API_URLS);
  }
  
  // Se ci sono URL configurati, usa il primo
  if (possibleBackendURLs.length > 0) {
    return possibleBackendURLs[0];
  }
  
  // 5. Ultimo fallback: localhost (non funzionerà in produzione, ma l'app userà localStorage)
  console.warn('⚠️ API_URL non configurato. L\'app userà localStorage come fallback.');
  return 'http://localhost:3001/api';
}

const API_BASE_URL = getAPIBaseURL();
let API_ENABLED = false;
let AUTH_TOKEN = null;

// Verifica se il backend è disponibile
// Prova anche URL alternativi se il principale non funziona
async function checkBackendAvailable() {
  // PRIORITÀ 1: URL salvato in localStorage (da backend-config.html)
  const savedBackendUrl = localStorage.getItem('brain_backend_url');
  
  // PRIORITÀ 2: URL da config
  const configUrl = window.EASYSTORE_CONFIG?.API_URL || window.API_URL;
  
  // Costruisci lista URL da provare (in ordine di priorità)
  const urlsToTry = [];
  
  // 1. URL salvato (massima priorità)
  if (savedBackendUrl) {
    urlsToTry.push(savedBackendUrl);
  }
  
  // 2. URL da config
  if (configUrl && !urlsToTry.includes(configUrl)) {
    urlsToTry.push(configUrl);
  }
  
  // 3. URL base calcolato
  if (API_BASE_URL && !urlsToTry.includes(API_BASE_URL)) {
    urlsToTry.push(API_BASE_URL);
  }
  
  // 4. URL salvati da tentativi precedenti
  const savedURLs = JSON.parse(localStorage.getItem('brain_backend_urls') || '[]');
  savedURLs.forEach(url => {
    if (url && !urlsToTry.includes(url)) {
      urlsToTry.push(url);
    }
  });
  
  // 5. URL alternativi da config
  if (window.EASYSTORE_CONFIG && window.EASYSTORE_CONFIG.FALLBACK_API_URLS) {
    window.EASYSTORE_CONFIG.FALLBACK_API_URLS.forEach(url => {
      if (url && !urlsToTry.includes(url)) {
        urlsToTry.push(url);
      }
    });
  }
  
  // 6. URL salvato in localStorage (priorità alta)
  const savedBackendUrl = localStorage.getItem('brain_backend_url');
  if (savedBackendUrl && !urlsToTry.includes(savedBackendUrl)) {
    urlsToTry.unshift(savedBackendUrl); // Aggiungi all'inizio (massima priorità)
  }
  
  // 7. URL comuni Railway (prova pattern comuni)
  // Railway genera URL tipo: https://[nome]-[random].railway.app o https://[nome].up.railway.app
  if (window.location.hostname.includes('netlify.app') || 
      window.location.hostname.includes('vercel.app') ||
      window.location.hostname.includes('github.io')) {
    
    // Se c'è un URL Railway salvato, prova varianti
    const savedRailwayUrl = savedBackendUrl && savedBackendUrl.includes('railway') ? savedBackendUrl : null;
    if (savedRailwayUrl) {
      // Estrai il dominio base
      const baseMatch = savedRailwayUrl.match(/https?:\/\/([^\/]+)/);
      if (baseMatch) {
        const baseDomain = baseMatch[1];
        // Prova varianti comuni Railway
        const variants = [
          savedRailwayUrl,
          savedRailwayUrl.replace('.railway.app', '.up.railway.app'),
          savedRailwayUrl.replace('.up.railway.app', '.railway.app'),
          `https://${baseDomain.replace('.up.railway.app', '').replace('.railway.app', '')}.railway.app/api`,
          `https://${baseDomain.replace('.up.railway.app', '').replace('.railway.app', '')}.up.railway.app/api`
        ];
        variants.forEach(variant => {
          if (variant && !urlsToTry.includes(variant)) {
            urlsToTry.push(variant);
          }
        });
      }
    }
    
    // Pattern Railway comuni (solo se non abbiamo già un URL Railway)
    if (!savedRailwayUrl) {
      const railwayPatterns = [
        'https://easystore-backend.railway.app/api',
        'https://easystore-backend.up.railway.app/api',
        'https://backend-production.railway.app/api',
        'https://backend-production.up.railway.app/api'
      ];
      railwayPatterns.forEach(url => {
        if (!urlsToTry.includes(url)) {
          urlsToTry.push(url);
        }
      });
    }
    
    // Altri provider comuni (Vercel, Render, Heroku)
    const commonURLs = [
      'https://easystore-backend.vercel.app/api',
      'https://easystore-api.onrender.com/api',
      'https://easystore-backend.herokuapp.com/api'
    ];
    commonURLs.forEach(url => {
      if (!urlsToTry.includes(url)) {
        urlsToTry.push(url);
      }
    });
  }
  
  // Rimuovi duplicati e URL vuoti, normalizza (rimuovi trailing slash)
  const uniqueURLs = [...new Set(urlsToTry
    .filter(url => url && url.trim())
    .map(url => {
      // Normalizza URL: rimuovi tutti i trailing slash
      let normalized = url.trim().replace(/\/+$/, '');
      // Assicura che finisca con /api (senza trailing slash)
      if (!normalized.endsWith('/api')) {
        normalized = normalized + '/api';
      }
      return normalized;
    })
  )];
  
  if (window.EASYSTORE_CONFIG?.DEBUG) {
    console.log('🔍 URL da provare:', uniqueURLs);
  }
  
  // Prova ogni URL fino a trovarne uno che funziona
  for (const url of uniqueURLs) {
    try {
      const timeout = window.EASYSTORE_CONFIG?.API_TIMEOUT || 5000; // Aumentato a 5s
      // Assicura che l'URL finisca con /status (evita doppi slash)
      let statusUrl = url.trim().replace(/\/+$/, ''); // Rimuovi trailing slash
      if (!statusUrl.endsWith('/status')) {
        statusUrl = statusUrl + '/status';
      }
      
      const response = await fetch(statusUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(timeout),
        headers: {
          'Accept': 'application/json'
        }
      });
      
      // Accetta sia 200 che 503 (backend online anche se con problemi)
      if (response.ok || response.status === 200 || response.status === 503) {
        // Se questo URL funziona, aggiorna API_BASE_URL
        if (url !== API_BASE_URL) {
          console.log(`✅ Backend trovato automaticamente su: ${url}`);
          // Aggiorna la costante (workaround per JavaScript)
          Object.defineProperty(window, 'API_BASE_URL_ACTIVE', {
            value: url,
            writable: false
          });
        } else {
          Object.defineProperty(window, 'API_BASE_URL_ACTIVE', {
            value: url,
            writable: false
          });
        }
        API_ENABLED = true;
        if (response.status === 503) {
          console.log(`⚠️ Backend online ma con problemi (503) - L'app funzionerà comunque`);
        } else if (window.EASYSTORE_CONFIG?.DEBUG) {
          console.log(`✅ Backend API disponibile su: ${url}`);
        }
        return true;
      }
    } catch (error) {
      // Continua a provare il prossimo URL
      // Non loggare errori per URL di fallback che non esistono (normale)
      const isConfiguredUrl = url === localStorage.getItem('brain_backend_url') || 
                              url === window.API_URL || 
                              url === window.EASYSTORE_CONFIG?.API_URL;
      
      if (isConfiguredUrl || window.EASYSTORE_CONFIG?.DEBUG) {
        // Se è un errore CORS, fornisci suggerimento
        if (error.message.includes('CORS') || error.message.includes('Access-Control')) {
          console.warn(`⚠️ ${url} - Errore CORS. Verifica CORS_ORIGIN nel backend Railway.`);
        } else {
          console.log(`❌ Tentativo fallito per ${url}:`, error.message);
        }
      }
      continue;
    }
  }
  
  // Nessun backend disponibile
  API_ENABLED = false;
  console.error('❌ Nessun backend disponibile!');
  console.log('📋 URL provati:', uniqueURLs);
  console.log('💡 SOLUZIONE RAPIDA:');
  console.log('   1. Apri backend-config.html nel browser');
  console.log('   2. Inserisci l\'URL del tuo backend Railway');
  console.log('   3. Clicca "Testa e Salva"');
  console.log('   4. Ricarica questa pagina');
  console.log('');
  console.log('📚 Guida completa: vedi GUIDA_RAILWAY.md');
  
  // Mostra alert solo in produzione (non in localhost)
  if (!window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1')) {
    setTimeout(() => {
      if (confirm('⚠️ Backend non trovato!\n\nVuoi aprire la pagina di configurazione?')) {
        window.open('backend-config.html', '_blank');
      }
    }, 2000);
  }
  
  return false;
}

// Inizializza API client
async function initAPI() {
  AUTH_TOKEN = localStorage.getItem('authToken');
  
  // Controlla se c'è un URL salvato in localStorage (priorità massima)
  const savedBackendUrl = localStorage.getItem('brain_backend_url');
  if (savedBackendUrl) {
    console.log('🔍 Trovato URL backend salvato:', savedBackendUrl);
    // Usa l'URL salvato
    Object.defineProperty(window, 'API_BASE_URL_ACTIVE', {
      value: savedBackendUrl,
      writable: false
    });
  }
  
  // Mostra info di debug
  console.log('🔍 Verifica backend...');
  const urlToCheck = savedBackendUrl || API_BASE_URL;
  console.log('📍 URL tentativo:', urlToCheck);
  console.log('🌐 Hostname corrente:', window.location.hostname);
  
  await checkBackendAvailable();
  
  if (API_ENABLED) {
    const activeURL = window.API_BASE_URL_ACTIVE || API_BASE_URL;
    console.log('✅ Backend API disponibile su:', activeURL);
  } else {
    console.log('⚠️  Backend non disponibile, uso localStorage');
    console.log('💡 SOLUZIONE RAPIDA:');
    console.log('   1. Apri backend-config.html nel browser');
    console.log('   2. Inserisci l\'URL del tuo backend');
    console.log('   3. Clicca "Testa e Salva"');
    console.log('   4. Ricarica questa pagina');
    
    // Mostra anche un alert se siamo online
    if (!window.location.hostname.includes('localhost')) {
      setTimeout(() => {
        if (confirm('⚠️ Backend non trovato!\n\nVuoi aprire la pagina di configurazione?')) {
          window.open('backend-config.html', '_blank');
        }
      }, 2000);
    }
  }
}

// Helper per chiamate API
async function apiCall(endpoint, options = {}) {
  if (!API_ENABLED) {
    throw new Error('Backend non disponibile. Configura il backend in backend-config.html');
  }

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (AUTH_TOKEN) {
    headers['Authorization'] = `Bearer ${AUTH_TOKEN}`;
  }

  // Usa l'URL attivo se disponibile (dalla ricerca automatica)
  const activeURL = window.API_BASE_URL_ACTIVE || API_BASE_URL;

  const response = await fetch(`${activeURL}${endpoint}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Errore sconosciuto' }));
    throw new Error(error.error || `Errore API: ${response.status}`);
  }

  return await response.json();
}

// API Functions
const API = {
  // Auth
  async register(username, displayName, password) {
    // Il backend richiede solo username e password (displayName non è nel modello semplificato)
    const result = await apiCall('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });

    if (result.token) {
      AUTH_TOKEN = result.token;
      localStorage.setItem('authToken', result.token);
      return result;
    }

    throw new Error('Registrazione fallita: nessun token ricevuto');
  },

  async login(username, password) {
    const result = await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });

    if (result.token) {
      AUTH_TOKEN = result.token;
      localStorage.setItem('authToken', result.token);
      return result;
    }

    throw new Error('Login fallito: nessun token ricevuto');
  },

  async verifyToken() {
    const result = await apiCall('/auth/me');
    if (!result.user) {
      throw new Error('Token non valido');
    }
    return result;
  },

  // Users
  async getUser(username) {
    return await apiCall(`/users/${username}`);
  },

  async searchUsers(query) {
    const result = await apiCall(`/users?search=${encodeURIComponent(query)}`);
    return Array.isArray(result) ? result : [];
  },

  async updateProfile(data) {
    return await apiCall('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  // Messages
  async getMessages(limit = 100, skip = 0) {
    const result = await apiCall(`/messages?limit=${limit}&skip=${skip}`);
    return Array.isArray(result) ? result : [];
  },

  async createMessage(messageData) {
    return await apiCall('/messages', {
      method: 'POST',
      body: JSON.stringify(messageData)
    });
  },

  async addReaction(messageId, emoji) {
    return await apiCall(`/messages/${messageId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji })
    });
  },

  async addComment(messageId, text) {
    return await apiCall(`/messages/${messageId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text })
    });
  },

  async deleteMessage(messageId) {
    await apiCall(`/messages/${messageId}`, {
      method: 'DELETE'
    });
    return true;
  },

  // Posts
  async getPosts(limit = 50, skip = 0, type = null) {
    const query = `limit=${limit}&skip=${skip}${type ? `&type=${type}` : ''}`;
    const result = await apiCall(`/posts?${query}`);
    return Array.isArray(result) ? result : [];
  },

  async createPost(postData) {
    return await apiCall('/posts', {
      method: 'POST',
      body: JSON.stringify(postData)
    });
  },

  // Groups
  async getGroups() {
    const result = await apiCall('/groups');
    return Array.isArray(result) ? result : [];
  },

  async searchGroups(query) {
    const result = await apiCall(`/groups/search?query=${encodeURIComponent(query)}`);
    return Array.isArray(result) ? result : [];
  },

  async getGroup(groupId) {
    return await apiCall(`/groups/${groupId}`);
  },

  async createGroup(groupData) {
    return await apiCall('/groups', {
      method: 'POST',
      body: JSON.stringify(groupData)
    });
  },

  async updateGroup(groupId, groupData) {
    return await apiCall(`/groups/${groupId}`, {
      method: 'PUT',
      body: JSON.stringify(groupData)
    });
  },

  async addGroupMember(groupId, username) {
    return await apiCall(`/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify({ username })
    });
  },

  async removeGroupMember(groupId, username) {
    return await apiCall(`/groups/${groupId}/members/${username}`, {
      method: 'DELETE'
    });
  },

  async joinGroup(groupId) {
    return await apiCall(`/groups/${groupId}/join`, {
      method: 'POST'
    });
  },

  async leaveGroup(groupId) {
    return await apiCall(`/groups/${groupId}/leave`, {
      method: 'POST'
    });
  },

  async deleteGroup(groupId) {
    await apiCall(`/groups/${groupId}`, {
      method: 'DELETE'
    });
    return true;
  },

  async sendGroupMessage(groupId, messageData) {
    return await apiCall(`/groups/${groupId}/messages`, {
      method: 'POST',
      body: JSON.stringify(messageData)
    });
  },

  // DM
  async getDMs() {
    const result = await apiCall('/dm');
    return Array.isArray(result) ? result : [];
  },

  async getDM(otherUsername) {
    return await apiCall(`/dm/${otherUsername}`);
  },

  async sendDMMessage(otherUsername, messageData) {
    return await apiCall(`/dm/${otherUsername}/messages`, {
      method: 'POST',
      body: JSON.stringify(messageData)
    });
  },

  async markDMRead(otherUsername) {
    await apiCall(`/dm/${otherUsername}/read`, {
      method: 'POST'
    });
    return true;
  },

  // Vendors
  async getVendors(search = '') {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    const result = await apiCall(`/vendors${query}`);
    return Array.isArray(result) ? result : [];
  },

  async createVendor(vendorData) {
    return await apiCall('/vendors', {
      method: 'POST',
      body: JSON.stringify(vendorData)
    });
  },

  // Utility
  isEnabled() {
    return API_ENABLED;
  },
  
  setEnabled(enabled) {
    API_ENABLED = enabled;
  },
  
  setBaseURL(url) {
    // Aggiorna URL attivo
    Object.defineProperty(window, 'API_BASE_URL_ACTIVE', {
      value: url,
      writable: false
    });
  },

  setToken(token) {
    AUTH_TOKEN = token;
    if (token) {
      localStorage.setItem('authToken', token);
    } else {
      localStorage.removeItem('authToken');
    }
  },

  getToken() {
    return AUTH_TOKEN;
  }
};

// Inizializza all'avvio
if (typeof window !== 'undefined') {
  // Inizializza subito se DOM è già caricato, altrimenti aspetta
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => {
      initAPI();
    });
  } else {
    // DOM già caricato
    initAPI();
  }
}

// Export per uso globale
if (typeof window !== 'undefined') {
  window.API = API;
  window.initAPI = initAPI;
}


