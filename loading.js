// Creazione tiles neon glitch
const container = document.querySelector('.tiles-container');
const cols = Math.floor(window.innerWidth / 25);
const rows = Math.floor(window.innerHeight / 25);
const colors = ['#00e6d1', '#ff2fb3', '#ac6bff'];

for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const tile = document.createElement('div');
    tile.classList.add('tile');
    container.appendChild(tile);
  }
}

// Effetto glitch sui tiles
function randomGlitch() {
  const tiles = document.querySelectorAll('.tile');
  const tile = tiles[Math.floor(Math.random() * tiles.length)];
  const color = colors[Math.floor(Math.random() * colors.length)];
  tile.style.background = color;
  setTimeout(() => tile.style.background = 'transparent', 200 + Math.random() * 300);
}

setInterval(randomGlitch, 50);

// ==================== UTILITY FUNCTIONS ====================
// Utility per error handling e logging
const AppUtils = {
  // Logging sicuro (solo in dev mode)
  log: function(message, data = null) {
    if (window.DEBUG_MODE !== false) {
      if (data) {
        console.log(`[EasyStore] ${message}`, data);
      } else {
        console.log(`[EasyStore] ${message}`);
      }
    }
  },
  
  error: function(message, error = null) {
    console.error(`[EasyStore Error] ${message}`, error || '');
    // Qui potresti aggiungere invio errori a servizio esterno (Sentry, ecc.)
  },
  
  // Safe localStorage operations con error handling
  getStorage: function(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(key);
      if (item === null) return defaultValue;
      return JSON.parse(item);
    } catch (e) {
      this.error(`Errore lettura localStorage key: ${key}`, e);
      return defaultValue;
    }
  },
  
  setStorage: function(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      this.error(`Errore scrittura localStorage key: ${key}`, e);
      // Se localStorage è pieno, prova a pulire dati vecchi
      if (e.name === 'QuotaExceededError') {
        this.cleanupOldStorage();
        try {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (e2) {
          this.error(`Errore persistente localStorage`, e2);
          return false;
        }
      }
      return false;
    }
  },
  
  // Pulizia dati vecchi se localStorage è pieno
  cleanupOldStorage: function() {
    try {
      const keys = Object.keys(localStorage);
      const now = Date.now();
      const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 giorni
      
      keys.forEach(key => {
        try {
          const data = JSON.parse(localStorage.getItem(key));
          if (data && data.timestamp && (now - data.timestamp > maxAge)) {
            localStorage.removeItem(key);
            this.log(`Rimosso dato vecchio: ${key}`);
          }
        } catch (e) {
          // Ignora errori di parsing
        }
      });
    } catch (e) {
      this.error('Errore durante cleanup localStorage', e);
    }
  },
  
  // Hashing password semplice (non bcrypt, ma meglio di niente)
  hashPassword: function(password) {
    if (!password) return '';
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    // Aggiungi salt basato su timestamp per maggiore sicurezza
    const salt = Date.now().toString(36);
    return (hash.toString(36) + salt).substring(0, 50);
  },
  
  // Verifica password (compatibile con vecchie password in chiaro)
  verifyPassword: function(inputPassword, storedPassword) {
    if (!inputPassword || !storedPassword) return false;
    // Se la password salvata è in chiaro (vecchi account), confronta direttamente
    if (storedPassword.length < 20) {
      return inputPassword === storedPassword;
    }
    // Altrimenti verifica hash (per nuovi account)
    const hash = this.hashPassword(inputPassword);
    return hash === storedPassword;
  },
  
  // Validazione input
  validateUsername: function(username) {
    if (!username || typeof username !== 'string') return false;
    const clean = username.replace(/^@/, '').toLowerCase().trim();
    return /^[a-z0-9_]{3,30}$/.test(clean);
  },
  
  validateDisplayName: function(displayName) {
    if (!displayName || typeof displayName !== 'string') return false;
    const trimmed = displayName.trim();
    return trimmed.length >= 1 && trimmed.length <= 50;
  },
  
  validatePassword: function(password) {
    if (!password || typeof password !== 'string') return false;
    return password.length >= 4 && password.length <= 100;
  },
  
  sanitizeInput: function(input) {
    if (typeof input !== 'string') return '';
    return input.trim().replace(/[<>]/g, '');
  },
  
  // Debounce function
  debounce: function(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },
  
  // Throttle function
  throttle: function(func, limit) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  },
  
  // Genera ID univoco migliore
  generateId: function(prefix = '') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}_${performance.now().toString(36).substr(2, 9)}`;
  },
  
  // Escape HTML per prevenire XSS
  escapeHtml: function(text) {
    if (typeof text !== 'string') return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },
  
  // Formatta tempo in modo sicuro
  formatTime: function(timestamp) {
    if (!timestamp || isNaN(timestamp)) return 'Data non valida';
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diff = now - date;
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);
      
      if (minutes < 1) return 'Adesso';
      if (minutes < 60) return `${minutes}m fa`;
      if (hours < 24) return `${hours}h fa`;
      if (days < 7) return `${days}g fa`;
      return date.toLocaleDateString('it-IT');
    } catch (e) {
      this.error('Errore formattazione tempo', e);
      return 'Data non valida';
    }
  },
  
  // Simple cache system per evitare ricariche inutili
  cache: {
    data: {},
    maxAge: 5 * 60 * 1000, // 5 minuti
    
    get: function(key) {
      const item = this.data[key];
      if (!item) return null;
      if (Date.now() - item.timestamp > this.maxAge) {
        delete this.data[key];
        return null;
      }
      return item.value;
    },
    
    set: function(key, value) {
      this.data[key] = {
        value: value,
        timestamp: Date.now()
      };
    },
    
    clear: function(key) {
      if (key) {
        delete this.data[key];
      } else {
        this.data = {};
      }
    }
  }
};

// ==================== END UTILITY FUNCTIONS ====================

// Funzione di migrazione per aggiornare account esistenti
function migrateExistingAccounts() {
  try {
    // Migra account admin
    const adminData = AppUtils.getStorage('admin_profile');
    if (adminData) {
      if (!adminData.displayName) {
        adminData.displayName = 'Admin';
        AppUtils.setStorage('admin_profile', adminData);
      }
    }
    
    // Migra account utenti
    const users = AppUtils.getStorage('users', []);
    let updated = false;
    users.forEach(user => {
      if (!user.displayName && user.username) {
        user.displayName = user.username.charAt(0).toUpperCase() + user.username.slice(1);
        updated = true;
      }
    });
    
    if (updated) {
      AppUtils.setStorage('users', users);
    }
  } catch (e) {
    AppUtils.error('Errore durante migrazione account', e);
  }
}

// Esegui migrazione all'avvio
migrateExistingAccounts();

// After 3s, go to login screen
setTimeout(() => {
  document.body.innerHTML = `
    <div class="tiles-container"></div>
    <div class="login-container">
      <div class="login-card">
        <div class="login-logo">
          <img src="logo.png" alt="EasyStore" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <div class="logo-placeholder" style="display:none;">ES</div>
        </div>
        <h2 class="login-title">EASYSTORE</h2>
        <p class="login-subtitle">Accedi alla community</p>
        <div id="backendWarning" style="display: none; margin-top: 15px; padding: 10px; background: rgba(255, 193, 7, 0.2); border: 1px solid rgba(255, 193, 7, 0.5); border-radius: 6px; font-size: 12px; color: #ffc107;">
          ⚠️ Backend non configurato. <a href="backend-config.html" style="color: #ffc107; text-decoration: underline;">Configura ora</a>
        </div>
        
        <form id="loginForm" class="login-form">
          <div class="form-group">
            <input type="text" id="username" class="form-input" placeholder="@username" required>
          </div>
          <div class="form-group">
            <input type="password" id="password" class="form-input" placeholder="Password" required>
          </div>
          <div id="errorMessage" class="error-message"></div>
          <button type="submit" class="login-btn">Accedi</button>
        </form>
        
        <p class="login-footer">
          Non hai un account? <a href="#" id="showRegister" class="register-link">Registrati</a>
        </p>
      </div>
      
      <div class="register-card" id="registerCard" style="display:none;">
        <div class="login-logo">
          <img src="logo.png" alt="EasyStore" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <div class="logo-placeholder" style="display:none;">ES</div>
        </div>
        <h2 class="login-title">Registrazione</h2>
        <p class="login-subtitle">Crea il tuo account</p>
        
        <form id="registerForm" class="login-form">
          <div class="form-group">
            <label class="form-label">Nome Visualizzato</label>
            <input type="text" id="regDisplayName" class="form-input" placeholder="Il tuo nome" required>
            <small class="form-hint">Come vuoi essere chiamato</small>
          </div>
          <div class="form-group">
            <label class="form-label">@Username</label>
            <input type="text" id="regUsername" class="form-input" placeholder="@username" required>
            <small class="form-hint">Identificatore univoco (solo lettere, numeri e _)</small>
          </div>
          <div class="form-group">
            <input type="password" id="regPassword" class="form-input" placeholder="Password" required>
          </div>
          <div class="form-group">
            <input type="password" id="regPasswordConfirm" class="form-input" placeholder="Conferma Password" required>
          </div>
          <div id="registerErrorMessage" class="error-message"></div>
          <button type="submit" class="login-btn">Registrati</button>
        </form>
        
        <p class="login-footer">
          Hai già un account? <a href="#" id="showLogin" class="register-link">Accedi</a>
        </p>
      </div>
    </div>
  `;
  
  // Aggiungi stili login
  const style = document.createElement('style');
  style.textContent = `
    .login-container {
      position: relative;
      z-index: 10;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      padding: 20px;
    }
    
    .login-card, .register-card {
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 47, 179, 0.3);
      border-radius: 20px;
      padding: 40px;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 0 30px rgba(255, 47, 179, 0.2);
    }
    
    .login-logo {
      width: 80px;
      height: 80px;
      margin: 0 auto 20px;
      border-radius: 50%;
      background: radial-gradient(circle, #ac6bff 0%, transparent 70%);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 20px #ac6bff;
      position: relative;
      overflow: hidden;
    }
    
    .login-logo img {
      width: 90%;
      height: 90%;
      border-radius: 50%;
      object-fit: cover;
      position: absolute;
    }
    
    .logo-placeholder {
      font-size: 2rem;
      font-weight: bold;
      color: #000;
    }
    
    .login-title {
      text-align: center;
      color: #ff2fb3;
      font-size: 2rem;
      text-transform: uppercase;
      letter-spacing: 4px;
      margin-bottom: 10px;
      text-shadow: 0 0 10px #ff2fb3;
    }
    
    .login-subtitle {
      text-align: center;
      color: rgba(255, 255, 255, 0.7);
      margin-bottom: 30px;
      font-size: 0.9rem;
    }
    
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    
    .form-group {
      display: flex;
      flex-direction: column;
    }
    
    .form-input {
      padding: 12px 15px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      color: #fff;
      font-size: 1rem;
      outline: none;
      transition: all 0.3s ease;
    }
    
    .form-input:focus {
      border-color: #ff2fb3;
      box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
      background: rgba(255, 255, 255, 0.08);
    }
    
    .form-input::placeholder {
      color: rgba(255, 255, 255, 0.4);
    }
    
    .error-message {
      color: #ff2f6d;
      font-size: 0.85rem;
      min-height: 20px;
      display: none;
    }
    
    .error-message.show {
      display: block;
    }
    
    .login-btn {
      padding: 12px;
      background: linear-gradient(90deg, #ff2fb3, #00e6d1);
      border: none;
      border-radius: 10px;
      color: #fff;
      font-weight: bold;
      font-size: 1rem;
      cursor: pointer;
      transition: all 0.3s ease;
      box-shadow: 0 0 20px rgba(255, 47, 179, 0.4);
      margin-top: 10px;
    }
    
    .login-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 0 30px rgba(255, 47, 179, 0.6);
    }
    
    .login-footer {
      text-align: center;
      margin-top: 20px;
      color: rgba(255, 255, 255, 0.7);
      font-size: 0.9rem;
    }
    
    .register-link {
      color: #00e6d1;
      text-decoration: none;
      font-weight: bold;
      transition: color 0.3s ease;
    }
    
    .register-link:hover {
      color: #ff2fb3;
      text-shadow: 0 0 10px #ff2fb3;
    }
  `;
  document.head.appendChild(style);
  
  // Ricrea i tiles per lo sfondo login
  const loginTilesContainer = document.querySelector('.tiles-container');
  if (loginTilesContainer) {
    const loginCols = Math.floor(window.innerWidth / 25);
    const loginRows = Math.floor(window.innerHeight / 25);
    
    for (let r = 0; r < loginRows; r++) {
      for (let c = 0; c < loginCols; c++) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        loginTilesContainer.appendChild(tile);
      }
    }
    
    // Continua l'effetto glitch sui tiles
    setInterval(() => {
      const tiles = loginTilesContainer.querySelectorAll('.tile');
      if (tiles.length > 0) {
        const tile = tiles[Math.floor(Math.random() * tiles.length)];
        const color = colors[Math.floor(Math.random() * colors.length)];
        tile.style.background = color;
        setTimeout(() => tile.style.background = 'transparent', 200 + Math.random() * 300);
      }
    }, 50);
  }
  
  // Effetto glitch sulla scritta EASYSTORE
  function applyTextGlitch() {
    const glitchTexts = document.querySelectorAll('.login-title');
    
    function glitch() {
      glitchTexts.forEach(text => {
        if (!text) return;
        
        const shouldGlitch = Math.random() > 0.5; // 50% probabilità
        
        if (shouldGlitch) {
          const xOffset = (Math.random() - 0.5) * 4;
          const yOffset = (Math.random() - 0.5) * 4;
          const hue = Math.random() * 360;
          
          text.style.transform = `translate(${xOffset}px, ${yOffset}px)`;
          text.style.filter = `hue-rotate(${hue}deg)`;
          
          setTimeout(() => {
            text.style.transform = '';
            text.style.filter = '';
          }, 50 + Math.random() * 100);
        }
      });
      
      setTimeout(glitch, 500 + Math.random() * 1500); // Glitch ogni 0.5-2 secondi
    }
    
    glitch();
  }
  
  // Avvia glitch dopo un breve delay
  setTimeout(applyTextGlitch, 500);
  
  // Event listeners
  const showRegister = document.getElementById('showRegister');
  const showLogin = document.getElementById('showLogin');
  const loginCard = document.querySelector('.login-card');
  const registerCard = document.getElementById('registerCard');
  
  if (showRegister) {
    showRegister.addEventListener('click', (e) => {
      e.preventDefault();
      loginCard.style.display = 'none';
      registerCard.style.display = 'block';
    });
  }
  
  if (showLogin) {
    showLogin.addEventListener('click', (e) => {
      e.preventDefault();
      registerCard.style.display = 'none';
      loginCard.style.display = 'block';
    });
  }
  
  // Mostra warning backend se non disponibile (dopo che API è inizializzata)
  setTimeout(() => {
    const backendWarning = document.getElementById('backendWarning');
    if (backendWarning && (!window.API || !window.API.isEnabled || !window.API.isEnabled())) {
      backendWarning.style.display = 'block';
    }
  }, 4000);
  
  // Login form handler
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value;
      const errorEl = document.getElementById('errorMessage');
      
      // Rimuovi @ se presente e normalizza
      username = username.replace(/^@/, '').toLowerCase();
      
      let user = null;
      
      // Validazione input
      if (!AppUtils.validateUsername(username)) {
        if (errorEl) {
          errorEl.textContent = 'Username non valido';
          errorEl.classList.add('show');
        }
        return;
      }
      
      if (!AppUtils.validatePassword(password)) {
        if (errorEl) {
          errorEl.textContent = 'Password non valida';
          errorEl.classList.add('show');
        }
        return;
      }
      
      // SOLO BACKEND - Nessun fallback
      if (!window.API || !window.API.isEnabled || !window.API.isEnabled()) {
        if (errorEl) {
          errorEl.textContent = 'Backend non disponibile. Configura il backend in backend-config.html';
          errorEl.classList.add('show');
        }
        return;
      }
      
      // Login solo tramite backend (admin può essere gestito lato backend)
      try {
        const result = await window.API.login(username, password);
        
        if (result && result.token) {
          // Login riuscito con API
          user = {
            username: result.user.username,
            displayName: result.user.username, // Il backend non ha displayName, usa username
            role: result.user.role || 'new-entry',
            grade: 1,
            gradeProgress: 0,
            completedQuests: [],
            staffRole: 0
          };
          AppUtils.setStorage('currentUser', user);
          showApp(user);
        } else {
          throw new Error('Login fallito: nessun token ricevuto');
        }
      } catch (error) {
        AppUtils.error('Errore login API', error);
        
        // Gestione errori specifici
        let errorMessage = 'Errore durante il login. Riprova.';
        
        if (error.message) {
          if (error.message.includes('non trovato') || error.message.includes('NOT_FOUND')) {
            errorMessage = 'Account non trovato. Verifica l\'@username';
          } else if (error.message.includes('Password') || error.message.includes('INVALID_PASSWORD')) {
            errorMessage = 'Password non corretta';
          } else if (error.message.includes('Backend non disponibile')) {
            errorMessage = 'Backend non disponibile. Configura il backend in backend-config.html';
          } else {
            errorMessage = error.message;
          }
        }
        
        if (errorEl) {
          errorEl.textContent = errorMessage;
          errorEl.classList.add('show');
        }
      }
    });
  }
  
  // Register form handler
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const displayName = document.getElementById('regDisplayName').value.trim();
      let username = document.getElementById('regUsername').value.trim();
      const password = document.getElementById('regPassword').value;
      const passwordConfirm = document.getElementById('regPasswordConfirm').value;
      const errorEl = document.getElementById('registerErrorMessage');
      
      // Sanitizza input
      const sanitizedDisplayName = AppUtils.sanitizeInput(displayName);
      let sanitizedUsername = AppUtils.sanitizeInput(username);
      
      // Validazione displayName
      if (!AppUtils.validateDisplayName(sanitizedDisplayName)) {
        if (errorEl) {
          errorEl.textContent = 'Il nome visualizzato deve essere tra 1 e 50 caratteri';
          errorEl.classList.add('show');
        }
        return;
      }
      
      // Rimuovi @ se presente e normalizza
      sanitizedUsername = sanitizedUsername.replace(/^@/, '').toLowerCase().trim();
      
      // Validazione username
      if (!AppUtils.validateUsername(sanitizedUsername)) {
        if (errorEl) {
          errorEl.textContent = 'L\'@username deve contenere 3-30 caratteri (solo lettere, numeri e underscore)';
          errorEl.classList.add('show');
        }
        return;
      }
      
      username = sanitizedUsername;
      
      // Validazione password
      if (!AppUtils.validatePassword(password)) {
        if (errorEl) {
          errorEl.textContent = 'La password deve essere tra 4 e 100 caratteri';
          errorEl.classList.add('show');
        }
        return;
      }
      
      if (password !== passwordConfirm) {
        if (errorEl) {
          errorEl.textContent = 'Le password non corrispondono';
          errorEl.classList.add('show');
        }
        return;
      }
      
      // Verifica che non sia "admin"
      if (username === 'admin') {
        if (errorEl) {
          errorEl.textContent = 'Questo @username non è disponibile';
          errorEl.classList.add('show');
        }
        return;
      }
      
      // SOLO BACKEND - Nessun fallback
      if (!window.API || !window.API.isEnabled || !window.API.isEnabled()) {
        if (errorEl) {
          errorEl.textContent = 'Backend non disponibile. Configura il backend in backend-config.html';
          errorEl.classList.add('show');
        }
        return;
      }
      
      try {
        // Il backend richiede solo username e password (displayName non è nel modello semplificato)
        const result = await window.API.register(username, displayName, password);
        
        if (result && result.token) {
          // Registrazione riuscita con API
          const user = {
            username: result.user.username,
            displayName: sanitizedDisplayName, // Mantieni displayName per il frontend
            role: result.user.role || 'new-entry',
            grade: 1,
            gradeProgress: 0,
            completedQuests: [],
            staffRole: 0
          };
          
          // Salva utente corrente (solo per sessione frontend)
          AppUtils.setStorage('currentUser', user);
          showApp(user);
        } else {
          throw new Error('Registrazione fallita: nessun token ricevuto');
        }
      } catch (error) {
        AppUtils.error('Errore registrazione API', error);
        
        // Gestione errori specifici
        let errorMessage = 'Errore durante la registrazione. Riprova.';
        
        if (error.message) {
          if (error.message.includes('già in uso') || error.message.includes('USERNAME_EXISTS')) {
            errorMessage = 'Questo @username è già in uso';
          } else if (error.message.includes('Password') || error.message.includes('PASSWORD')) {
            errorMessage = 'La password deve essere di almeno 6 caratteri';
          } else if (error.message.includes('Username') || error.message.includes('USERNAME')) {
            errorMessage = 'Username non valido (min 3 caratteri, solo lettere, numeri e underscore)';
          } else if (error.message.includes('Backend non disponibile')) {
            errorMessage = 'Backend non disponibile. Configura il backend in backend-config.html';
          } else {
            errorMessage = error.message;
          }
        }
        
        if (errorEl) {
          errorEl.textContent = errorMessage;
          errorEl.classList.add('show');
        }
      }
    });
  }
  
  // Funzione helper per ottenere l'avatar dell'utente
  function getUserAvatar(user) {
    const displayName = user.displayName || user.username;
    if (user.avatarUrl) {
      return `<img src="${user.avatarUrl}" alt="${displayName}" onerror="this.parentElement.innerHTML='${displayName[0].toUpperCase()}'">`;
    }
    return displayName[0].toUpperCase();
  }
  
  // Funzione per mostrare l'app dopo il login
  function showApp(user) {
    document.body.innerHTML = `
      <div class="tiles-container"></div>
      <div class="app-container">
        <header class="app-header">
          <div class="header-left">
            <div class="app-logo">
              <img src="logo.png" alt="EasyStore" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
              <div class="logo-placeholder" style="display:none;">ES</div>
            </div>
            <div>
              <h1 class="app-title">EASYSTORE</h1>
              <p class="app-subtitle">Benvenuto, ${user.displayName || user.username}!</p>
            </div>
          </div>
          <div class="header-right">
            <div id="backendStatusIndicator" class="backend-status-indicator" title="Stato Backend">
              <span class="status-dot"></span>
              <span class="status-text">Offline</span>
            </div>
            <button id="brainBtn" class="brain-header-btn" title="Pannello di Controllo Brain">🧠</button>
            <button id="logoutBtn" class="logout-btn">Logout</button>
          </div>
        </header>
        
        <main class="app-main">
          <section id="tab-home" class="tab-content active">
            <div class="home-welcome">
              <h2 class="welcome-title">Benvenuto, ${user.displayName || user.username}!</h2>
              <p class="welcome-subtitle">Esplora la community EasyStore</p>
            </div>
            
            <div class="stats-grid">
              <div class="stat-card">
                <div class="stat-icon">💬</div>
                <div class="stat-value" id="statMessages">0</div>
                <div class="stat-label">Messaggi</div>
              </div>
              <div class="stat-card">
                <div class="stat-icon">⭐</div>
                <div class="stat-value" id="statLevel">1</div>
                <div class="stat-label">Livello</div>
              </div>
              <div class="stat-card">
                <div class="stat-icon">👥</div>
                <div class="stat-value" id="statUsers">0</div>
                <div class="stat-label">Utenti Online</div>
              </div>
            </div>
            
            <div class="home-grade-progress-section" id="homeGradeProgressSection" style="cursor: pointer;" title="Clicca per vedere tutti i gradi">
              <h3 class="grade-progress-title">Progresso Grado</h3>
              <div class="grade-progress-container">
                <div class="grade-progress-bar">
                  <div class="grade-progress-fill" id="homeGradeProgressFill" style="width: ${user.gradeProgress || 0}%"></div>
                </div>
                <div class="grade-progress-text">
                  <span id="homeGradeProgressText">${user.gradeProgress || 0}%</span>
                  <span class="grade-progress-next" id="homeGradeProgressNext">${(user.grade || 1) >= 6 ? '⭐ Grado Massimo' : `→ ${formatGrade((user.grade || 1) + 1)}`}</span>
                </div>
              </div>
            </div>
            
            <div class="quick-actions">
              <h3 class="section-title">Azioni Rapide</h3>
              <div class="actions-grid">
                <button class="action-btn" data-action="chat">
                  <span class="action-icon">💬</span>
                  <span class="action-text">Vai alla Chat</span>
                </button>
                <button class="action-btn" data-action="profile">
                  <span class="action-icon">👤</span>
                  <span class="action-text">Vedi Profilo</span>
                </button>
                <button class="action-btn" data-action="explore">
                  <span class="action-icon">🔍</span>
                  <span class="action-text">Esplora</span>
                </button>
                <button class="action-btn" data-action="settings">
                  <span class="action-icon">⚙️</span>
                  <span class="action-text">Impostazioni</span>
                </button>
              </div>
            </div>
            
            <div class="recent-activity">
              <h3 class="section-title">Attività Recente</h3>
              <div id="activityList" class="activity-list">
                <div class="activity-item">
                  <span class="activity-icon">🎉</span>
                  <div class="activity-content">
                    <div class="activity-text">Benvenuto nella community!</div>
                    <div class="activity-time">Adesso</div>
                  </div>
                </div>
              </div>
            </div>
            
            <div class="announcements">
              <h3 class="section-title">Annunci</h3>
              <div class="announcement-card">
                <div class="announcement-icon">📢</div>
                <div class="announcement-content">
                  <div class="announcement-title">Benvenuto in EasyStore!</div>
                  <div class="announcement-text">Inizia a chattare con la community e scopri tutte le funzionalità disponibili.</div>
                </div>
              </div>
            </div>
          </section>
          
          <section id="tab-community" class="tab-content">
            <div class="community-container">
              <h2 class="section-title">Community Chat</h2>
              
              <div class="user-status-banner" id="userStatusBanner">
                <div class="user-status-item">
                  <span class="user-status-label">Grado:</span>
                  <span class="user-status-value" id="communityUserGrade">${formatGrade(user.grade || 1)}</span>
                </div>
                <div class="user-status-item">
                  <span class="user-status-label">Ruolo Staff:</span>
                  <span class="user-status-value" id="communityUserStaffRole">${formatStaffRole(user.staffRole || 0)}</span>
                </div>
              </div>
              
              <div class="community-post-section">
                <div class="community-post-input-container">
                  <button id="openPostWizardBtn" class="community-post-btn" style="width: 100%;">➕ Pubblica un nuovo post</button>
                </div>
              </div>
              <div id="postPublishingLoader" class="post-publishing-loader" style="display: none;">
                <div class="post-publishing-loader-content">
                  <div class="post-publishing-loader-icon">📤</div>
                  <div class="post-publishing-loader-text">Pubblicazione in corso...</div>
                  <div class="post-publishing-loader-bar">
                    <div class="post-publishing-loader-progress" id="postPublishingProgress"></div>
                  </div>
                  <div class="post-publishing-loader-percent" id="postPublishingPercent">0%</div>
                </div>
              </div>
              <div id="communityFeed" class="community-feed">
                <!-- I messaggi verranno caricati qui -->
              </div>
              <div class="chat-input-container">
                <input type="text" id="communityMessageInput" class="chat-input" placeholder="Scrivi un messaggio alla community...">
                <button id="communitySendBtn" class="send-btn">Invia</button>
              </div>
            </div>
          </section>
          
          <section id="tab-dm" class="tab-content">
            <div class="dm-container">
              <div class="dm-conversations-list" id="dmConversationsList">
                <div class="dm-header-actions">
                  <h2 class="section-title">Messaggi Diretti</h2>
                  <button id="createGroupBtn" class="create-group-btn" title="Crea nuovo gruppo">➕ Nuovo Gruppo</button>
                </div>
                <div class="dm-search-box">
                  <input type="text" id="dmSearchInput" class="dm-search-input" placeholder="Cerca utente o gruppo (@username)...">
                  <button class="dm-search-btn">🔍</button>
                </div>
                <div id="dmSearchResults" class="dm-search-results" style="display: none;"></div>
                <div id="dmConversations" class="dm-conversations">
                  <!-- Le conversazioni verranno caricate qui -->
                </div>
              </div>
              <div class="dm-chat-container" id="dmChatContainer" style="display: none;">
                <div class="dm-chat-header">
                  <button class="dm-back-btn">← Indietro</button>
                  <div class="dm-chat-user-info" id="dmChatUserInfo" style="cursor: pointer;">
                    <div class="dm-chat-avatar" id="dmChatAvatar"></div>
                    <div>
                      <div class="dm-chat-username" id="dmChatUsername"></div>
                      <div class="dm-chat-status" id="dmChatStatus">Caricamento...</div>
                    </div>
                  </div>
                  <button class="dm-settings-btn" id="dmSettingsBtn" title="Impostazioni chat">⚙️</button>
                </div>
                <div class="dm-chat-messages" id="dmChatMessages">
                  <!-- I messaggi verranno caricati qui -->
                </div>
                <div class="dm-chat-input-container">
                  <input type="file" id="dmMediaInput" class="dm-media-input" accept="image/*,video/*,audio/*" style="display: none;">
                  <label for="dmMediaInput" class="dm-media-btn" title="Aggiungi foto, video o audio">📎</label>
                  <input type="text" id="dmMessageInput" class="dm-chat-input" placeholder="Scrivi un messaggio...">
                  <div class="dm-input-options">
                    <label class="dm-self-destruct-toggle" title="Messaggio autodistruttivo">
                      <input type="checkbox" id="dmSelfDestructToggle">
                      <span>💣</span>
                    </label>
                  </div>
                  <button id="dmSendBtn" class="dm-send-btn">Invia</button>
                </div>
              </div>
            </div>
          </section>
          
          <section id="tab-vendor" class="tab-content">
            <div class="vendor-container">
              <h2 class="section-title">Vendor</h2>
              <div class="vendor-filters">
                <input type="text" id="vendorSearch" class="vendor-search-input" placeholder="Cerca vendor...">
                <select id="vendorFilter" class="vendor-filter">
                  <option value="all">Tutti</option>
                  <option value="verified">Verificati</option>
                  <option value="new">Nuovi</option>
                </select>
              </div>
              <div id="vendorList" class="vendor-list">
                <!-- I vendor verranno caricati qui -->
              </div>
            </div>
          </section>
          
          <section id="tab-profile" class="tab-content">
            <div class="profile-card">
              <div class="profile-avatar" id="profileAvatar">
                ${getUserAvatar(user)}
              </div>
              <h2 id="profileDisplayName">${user.displayName || user.username}</h2>
              <p class="profile-username">@${user.username}</p>
              <p class="profile-role">Ruolo: ${user.role || 'Member'}</p>
              
              <div class="profile-stats-grid">
                <div class="stat-card">
                  <div class="stat-icon">💬</div>
                  <div class="stat-value" id="profileStatMessages">0</div>
                  <div class="stat-label">Messaggi</div>
                </div>
                <div class="stat-card">
                  <div class="stat-icon">⭐</div>
                  <div class="stat-value" id="profileStatLevel">1</div>
                  <div class="stat-label">Livello</div>
                </div>
                <div class="stat-card">
                  <div class="stat-icon">🎖️</div>
                  <div class="stat-value" id="profileStatGrade">${formatGrade(user.grade || 1)}</div>
                  <div class="stat-label">Grado</div>
                </div>
              </div>
              
              <div class="profile-grade-section" id="profileGradeSection" style="cursor: pointer;" title="Clicca per vedere tutti i gradi">
                <h3 class="grade-progress-title">Progresso Grado</h3>
                <div class="grade-progress-container">
                  <div class="grade-progress-bar">
                    <div class="grade-progress-fill" id="gradeProgressFill" style="width: ${user.gradeProgress || 0}%"></div>
                  </div>
                  <div class="grade-progress-text">
                    <span id="gradeProgressText">${user.gradeProgress || 0}%</span>
                    <span class="grade-progress-next">${(user.grade || 1) >= 6 ? '⭐ Grado Massimo' : `→ ${formatGrade((user.grade || 1) + 1)}`}</span>
                  </div>
                </div>
              </div>
                
                <div class="quests-section">
                  <h4 class="quests-title">🎯 Quest Disponibili</h4>
                  <div class="quest-timer-container">
                    <div class="quest-timer-label">⏰ Reset tra:</div>
                    <div class="quest-timer" id="questTimer">00:00:00</div>
                  </div>
                  <div class="quests-list" id="questsList">
                    <!-- Le quest verranno caricate dinamicamente -->
                  </div>
                </div>
              </div>
              
              <button id="editProfileBtn" class="edit-profile-btn">✏️ Modifica Profilo</button>
              
              <div id="editProfileForm" class="edit-profile-form" style="display: none;">
                <h3 class="form-title">Modifica Profilo</h3>
                <div class="form-group">
                  <label class="form-label">Nome Visualizzato</label>
                  <input type="text" id="editDisplayName" class="form-input" value="${user.displayName || user.username}" placeholder="Il tuo nome">
                  <small class="form-hint">Come vuoi essere chiamato</small>
                </div>
                <div class="form-group">
                  <label class="form-label">@Username</label>
                  <input type="text" id="editUsername" class="form-input" value="${user.username}" placeholder="@username">
                  <small class="form-hint" id="usernameChangeHint">Puoi modificare l'@username solo ogni 7 giorni</small>
                </div>
                <div class="form-group">
                  <label class="form-label">Immagine Profilo (URL)</label>
                  <input type="text" id="editAvatarUrl" class="form-input" value="${user.avatarUrl || ''}" placeholder="https://example.com/image.jpg">
                  <small class="form-hint">Incolla l'URL di un'immagine</small>
                </div>
                <div class="form-group">
                  <label class="form-label">Oppure carica un'immagine</label>
                  <input type="file" id="editAvatarFile" class="form-input-file" accept="image/*">
                </div>
                <div class="form-divider"></div>
                <h4 class="form-section-title">Cambia Password</h4>
                <div class="form-group">
                  <label class="form-label">Password Attuale</label>
                  <input type="password" id="editCurrentPassword" class="form-input" placeholder="Inserisci la password attuale">
                  <small class="form-hint">Richiesta solo se vuoi cambiare la password</small>
                </div>
                <div class="form-group">
                  <label class="form-label">Nuova Password</label>
                  <input type="password" id="editNewPassword" class="form-input" placeholder="Inserisci la nuova password">
                </div>
                <div class="form-group">
                  <label class="form-label">Conferma Nuova Password</label>
                  <input type="password" id="editConfirmPassword" class="form-input" placeholder="Conferma la nuova password">
                </div>
                <div class="form-actions">
                  <button id="saveProfileBtn" class="save-btn">💾 Salva</button>
                  <button id="cancelEditBtn" class="cancel-btn">❌ Annulla</button>
                </div>
              </div>
            </div>
          </section>
        </main>
        
        <nav class="app-nav">
          <button data-tab="home" class="nav-btn active">
            <span class="nav-icon">🏠</span>
            <span class="nav-label">Home</span>
          </button>
          <button data-tab="community" class="nav-btn">
            <span class="nav-icon">👥</span>
            <span class="nav-label">Community</span>
          </button>
          <button data-tab="dm" class="nav-btn">
            <span class="nav-icon">💬</span>
            <span class="nav-label">DM</span>
            <span class="nav-badge" id="dmNavBadge" style="display: none;">0</span>
          </button>
          <button data-tab="vendor" class="nav-btn">
            <span class="nav-icon">🛒</span>
            <span class="nav-label">Vendor</span>
          </button>
          <button data-tab="profile" class="nav-btn">
            <span class="nav-icon">👤</span>
            <span class="nav-label">Profilo</span>
          </button>
        </nav>
      </div>
      
      <!-- Modal Scala Gradi -->
      <div id="gradeLadderModal" class="grade-ladder-modal" style="display: none;">
        <div class="grade-ladder-modal-content">
          <button class="grade-ladder-modal-close" id="gradeLadderModalClose">&times;</button>
          <h2 class="grade-ladder-modal-title">📊 Scala dei Gradi</h2>
          <div class="grade-ladder-modal-info">
            <p class="grade-ladder-modal-current">Grado Attuale: <span id="gradeLadderModalCurrentGrade">${formatGrade(user.grade || 1)}</span></p>
            <p class="grade-ladder-modal-progress">Progresso: <span id="gradeLadderModalProgress">${user.gradeProgress || 0}%</span></p>
          </div>
          <div class="grade-ladder" id="gradeLadderModalList">
            <!-- La scala verrà generata dinamicamente -->
          </div>
        </div>
      </div>
      
      <!-- Modal Wizard Pubblicazione Post -->
      <div id="postWizardModal" class="post-wizard-modal" style="display: none;">
        <div class="post-wizard-content">
          <button class="post-wizard-close" id="postWizardClose">&times;</button>
          <div class="post-wizard-header">
            <h2 class="post-wizard-title">Pubblica un nuovo post</h2>
            <div class="post-wizard-steps">
              <span class="post-wizard-step active" data-step="1">1</span>
              <span class="post-wizard-step" data-step="2">2</span>
              <span class="post-wizard-step" data-step="3">3</span>
            </div>
          </div>
          
          <!-- STEP 1: Scelta Tipo Post -->
          <div class="post-wizard-step-content" id="wizardStep1" data-step="1">
            <h3 class="post-wizard-step-title">Scegli il tipo di post</h3>
            <div class="post-type-grid">
              <button class="post-type-btn" data-type="material">
                <span class="post-type-icon">📦</span>
                <span class="post-type-name">Nuovo Materiale / Review</span>
              </button>
              <button class="post-type-btn" data-type="scam">
                <span class="post-type-icon">⚠️</span>
                <span class="post-type-name">Segnalazione Scammer</span>
              </button>
              <button class="post-type-btn" data-type="guide">
                <span class="post-type-icon">📝</span>
                <span class="post-type-name">Guida / Tutorial</span>
              </button>
              <button class="post-type-btn" data-type="support">
                <span class="post-type-icon">🌐</span>
                <span class="post-type-name">Richiesta Info / Supporto</span>
              </button>
              <button class="post-type-btn" data-type="discussion">
                <span class="post-type-icon">💬</span>
                <span class="post-type-name">Discussione Generale</span>
              </button>
            </div>
          </div>
          
          <!-- STEP 2: Campi Dinamici -->
          <div class="post-wizard-step-content" id="wizardStep2" data-step="2" style="display: none;">
            <h3 class="post-wizard-step-title" id="wizardStep2Title">Compila i dettagli</h3>
            <div id="wizardStep2Fields">
              <!-- I campi verranno generati dinamicamente in base al tipo -->
            </div>
          </div>
          
          <!-- STEP 3: Anteprima e Conferma -->
          <div class="post-wizard-step-content" id="wizardStep3" data-step="3" style="display: none;">
            <h3 class="post-wizard-step-title">Anteprima e Conferma</h3>
            <div id="wizardPreview" class="wizard-preview">
              <!-- L'anteprima verrà generata dinamicamente -->
            </div>
            <div class="wizard-guidelines">
              <label class="wizard-guidelines-checkbox">
                <input type="checkbox" id="wizardGuidelinesCheck">
                <span>Confermi di aver letto le linee guida della community?</span>
              </label>
            </div>
          </div>
          
          <div class="post-wizard-actions">
            <button class="post-wizard-btn post-wizard-btn-secondary" id="wizardPrevBtn" style="display: none;">Indietro</button>
            <button class="post-wizard-btn post-wizard-btn-primary" id="wizardNextBtn">Avanti</button>
            <button class="post-wizard-btn post-wizard-btn-primary" id="wizardPublishBtn" style="display: none;">Pubblica</button>
          </div>
        </div>
      </div>
      
    `;
    
    // Aggiungi stili app
    const appStyle = document.createElement('style');
    appStyle.textContent = `
      .app-container {
        position: relative;
        z-index: 10;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background: transparent;
      }
      
      .app-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px 20px;
        background: rgba(255, 255, 255, 0.05);
        backdrop-filter: blur(10px);
        border-bottom: 1px solid rgba(255, 47, 179, 0.3);
      }
      
      .header-left {
        display: flex;
        align-items: center;
        gap: 15px;
      }
      
      .header-right {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      
      .brain-header-btn {
        padding: 8px 12px;
        background: rgba(0, 230, 209, 0.2);
        border: 1px solid rgba(0, 230, 209, 0.5);
        border-radius: 8px;
        color: #00e6d1;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 18px;
      }
      
      .brain-header-btn:hover {
        background: rgba(0, 230, 209, 0.3);
        box-shadow: 0 0 15px rgba(0, 230, 209, 0.5);
      }
      
      .backend-status-indicator {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        background: rgba(255, 0, 0, 0.2);
        border: 1px solid rgba(255, 0, 0, 0.5);
        border-radius: 6px;
        font-size: 12px;
        color: #ff6b6b;
      }
      
      .backend-status-indicator.online {
        background: rgba(0, 255, 0, 0.2);
        border-color: rgba(0, 255, 0, 0.5);
        color: #51cf66;
      }
      
      .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ff6b6b;
        animation: pulse 2s infinite;
      }
      
      .backend-status-indicator.online .status-dot {
        background: #51cf66;
        animation: none;
      }
      
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
      
      .app-logo {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        background: radial-gradient(circle, #ac6bff 0%, transparent 70%);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 0 15px #ac6bff;
        position: relative;
        overflow: hidden;
      }
      
      .app-logo img {
        width: 90%;
        height: 90%;
        border-radius: 50%;
        object-fit: cover;
        position: absolute;
      }
      
      .logo-placeholder {
        font-size: 1.5rem;
        font-weight: bold;
        color: #000;
      }
      
      .app-title {
        font-size: 1.5rem;
        color: #ff2fb3;
        text-transform: uppercase;
        letter-spacing: 2px;
        margin: 0;
        text-shadow: 0 0 10px #ff2fb3;
      }
      
      .app-subtitle {
        font-size: 0.85rem;
        color: rgba(255, 255, 255, 0.7);
        margin: 0;
      }
      
      .logout-btn {
        padding: 8px 16px;
        background: rgba(255, 47, 109, 0.2);
        border: 1px solid rgba(255, 47, 109, 0.5);
        border-radius: 8px;
        color: #ff2f6d;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .logout-btn:hover {
        background: rgba(255, 47, 109, 0.3);
        box-shadow: 0 0 15px rgba(255, 47, 109, 0.5);
      }
      
      .app-nav {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        display: flex;
        justify-content: space-around;
        align-items: center;
        padding: 10px 0;
        background: rgba(0, 0, 0, 0.9);
        backdrop-filter: blur(20px);
        border-top: 1px solid rgba(255, 47, 179, 0.3);
        z-index: 100;
        box-shadow: 0 -5px 30px rgba(0, 0, 0, 0.5);
      }
      
      .nav-btn {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        background: transparent;
        border: none;
        color: rgba(255, 255, 255, 0.6);
        cursor: pointer;
        transition: all 0.3s ease;
        padding: 8px 12px;
        border-radius: 12px;
        min-width: 60px;
        flex: 1;
      }
      
      .nav-icon {
        font-size: 1.4rem;
        transition: transform 0.3s ease;
      }
      
      .nav-label {
        font-size: 0.7rem;
        font-weight: 500;
      }
      
      .nav-btn.active {
        color: #ff2fb3;
      }
      
      .nav-btn.active .nav-icon {
        transform: scale(1.2);
        filter: drop-shadow(0 0 8px #ff2fb3);
      }
      
      .nav-btn:hover {
        color: #ff2fb3;
        background: rgba(255, 47, 179, 0.1);
      }
      
      .nav-btn:hover .nav-icon {
        transform: scale(1.1);
      }
      
      .nav-badge {
        position: absolute;
        top: 5px;
        right: 5px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        color: #000;
        font-weight: bold;
        font-size: 0.65rem;
        padding: 2px 6px;
        border-radius: 10px;
        min-width: 18px;
        text-align: center;
        box-shadow: 0 0 10px rgba(255, 47, 179, 0.6);
        animation: pulse 2s infinite;
      }
      
      .app-main {
        flex: 1;
        padding: 20px;
        padding-bottom: 90px;
        overflow-y: visible;
        min-height: calc(100vh - 150px);
      }
      
      html {
        overflow-y: auto;
        overflow-x: hidden;
      }
      
      .tab-content {
        display: none;
      }
      
      .tab-content.active {
        display: block;
      }
      
      .chat-container {
        display: flex;
        flex-direction: column;
        height: calc(100vh - 250px);
        max-height: 600px;
      }
      
      .messages {
        flex: 1;
        overflow-y: auto;
        padding: 15px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 10px;
        margin-bottom: 15px;
      }
      
      .message {
        padding: 10px;
        margin-bottom: 10px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        border-left: 3px solid #ff2fb3;
      }
      
      .message-author {
        font-weight: bold;
        color: #00e6d1;
        margin-bottom: 5px;
      }
      
      .message-time {
        color: rgba(255, 255, 255, 0.4);
        font-size: 0.75rem;
        margin-top: 5px;
      }
      
      .chat-input-container {
        display: flex;
        gap: 8px;
        margin-top: 8px;
      }
      
      .chat-input {
        flex: 1;
        padding: 10px 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        outline: none;
        font-size: 0.9rem;
      }
      
      .chat-input:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 10px rgba(255, 47, 179, 0.2);
      }
      
      .send-btn {
        padding: 10px 20px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        border: none;
        border-radius: 10px;
        color: #fff;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
        font-size: 0.9rem;
      }
      
      .send-btn:hover {
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.5);
      }
      
      .profile-card {
        text-align: center;
        padding: 40px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 20px;
        border: 1px solid rgba(255, 47, 179, 0.3);
      }
      
      .profile-avatar {
        width: 120px;
        height: 120px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 3rem;
        font-weight: bold;
        color: #000;
        margin: 0 auto 20px;
        box-shadow: 0 0 30px rgba(255, 47, 179, 0.5);
        position: relative;
        overflow: hidden;
      }
      
      .profile-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      
      .profile-card h2 {
        color: #ff2fb3;
        margin-bottom: 10px;
      }
      
      .profile-username {
        color: rgba(0, 230, 209, 0.8);
        font-size: 0.9rem;
        margin: -5px 0 10px 0;
        text-shadow: 0 0 10px rgba(0, 230, 209, 0.5);
      }
      
      .profile-role {
        color: rgba(255, 255, 255, 0.7);
        margin-bottom: 20px;
      }
      
      .form-input:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        background: rgba(255, 255, 255, 0.02);
      }
      
      .profile-stats-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 15px;
        margin-bottom: 30px;
      }
      
      @media (max-width: 768px) {
        .profile-stats-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      
      .profile-grade-section {
        margin-bottom: 20px;
        padding: 20px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 15px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        transition: all 0.3s ease;
      }
      
      .profile-grade-section:hover {
        background: rgba(255, 255, 255, 0.05);
        border-color: rgba(255, 47, 179, 0.5);
        transform: translateY(-2px);
        box-shadow: 0 5px 20px rgba(255, 47, 179, 0.2);
      }
      
      .grade-progress-title {
        color: #fff;
        font-size: 1.1rem;
        margin-bottom: 15px;
        text-align: center;
      }
      
      .grade-progress-container {
        margin-bottom: 25px;
      }
      
      .grade-progress-bar {
        width: 100%;
        height: 25px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        overflow: hidden;
        margin-bottom: 10px;
        position: relative;
      }
      
      .grade-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #ac6bff, #3ad7ff);
        border-radius: 15px;
        transition: width 0.5s ease;
        box-shadow: 0 0 15px rgba(172, 107, 255, 0.5);
      }
      
      .grade-progress-text {
        display: flex;
        justify-content: space-between;
        color: rgba(255, 255, 255, 0.8);
        font-size: 0.9rem;
      }
      
      .grade-progress-next {
        color: rgba(172, 107, 255, 0.8);
      }
      
      .grade-ladder-section {
        margin-top: 25px;
        margin-bottom: 25px;
      }
      
      .grade-ladder-title {
        color: #fff;
        font-size: 1rem;
        margin-bottom: 15px;
        text-align: center;
      }
      
      .grade-ladder {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 15px;
        background: rgba(255, 255, 255, 0.02);
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .grade-ladder-item {
        display: flex;
        align-items: center;
        padding: 10px 15px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        transition: all 0.3s ease;
      }
      
      .grade-ladder-item.current {
        background: linear-gradient(90deg, rgba(172, 107, 255, 0.2), rgba(58, 215, 255, 0.2));
        border-color: rgba(172, 107, 255, 0.5);
        box-shadow: 0 0 15px rgba(172, 107, 255, 0.3);
      }
      
      .grade-ladder-item.completed {
        opacity: 0.6;
        background: rgba(0, 255, 136, 0.1);
        border-color: rgba(0, 255, 136, 0.3);
      }
      
      .grade-ladder-number {
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 50%;
        color: #fff;
        font-weight: bold;
        font-size: 0.85rem;
        margin-right: 12px;
      }
      
      .grade-ladder-item.current .grade-ladder-number {
        background: linear-gradient(135deg, #ac6bff, #3ad7ff);
        box-shadow: 0 0 10px rgba(172, 107, 255, 0.5);
      }
      
      .grade-ladder-item.completed .grade-ladder-number {
        background: rgba(0, 255, 136, 0.3);
      }
      
      .grade-ladder-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      
      .grade-ladder-name {
        color: #fff;
        font-weight: 500;
        font-size: 0.9rem;
      }
      
      .grade-ladder-item.current .grade-ladder-name {
        color: #ac6bff;
        text-shadow: 0 0 10px rgba(172, 107, 255, 0.5);
      }
      
      .grade-ladder-desc {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.75rem;
        font-style: italic;
      }
      
      .grade-ladder-check {
        color: rgba(0, 255, 136, 0.8);
        font-size: 1.2rem;
      }
      
      .staff-roles-section {
        margin-top: 25px;
        margin-bottom: 25px;
        padding: 20px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 15px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .staff-roles-title {
        color: #fff;
        font-size: 1rem;
        margin-bottom: 15px;
        text-align: center;
      }
      
      .staff-roles-info {
        margin-bottom: 15px;
        text-align: center;
      }
      
      .staff-roles-current {
        color: rgba(255, 255, 255, 0.8);
        font-size: 0.9rem;
        margin-bottom: 10px;
      }
      
      .staff-roles-current span {
        color: #ac6bff;
        font-weight: bold;
      }
      
      .assign-staff-role-btn {
        padding: 10px 20px;
        background: linear-gradient(90deg, #ac6bff, #3ad7ff);
        border: none;
        border-radius: 8px;
        color: #fff;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 0.9rem;
      }
      
      .assign-staff-role-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 0 15px rgba(172, 107, 255, 0.5);
      }
      
      .staff-roles-ladder {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 15px;
        background: rgba(255, 255, 255, 0.02);
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .staff-role-item {
        display: flex;
        align-items: center;
        padding: 12px 15px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        transition: all 0.3s ease;
      }
      
      .staff-role-item.locked {
        opacity: 0.4;
      }
      
      .staff-role-item.current {
        background: linear-gradient(90deg, rgba(172, 107, 255, 0.2), rgba(58, 215, 255, 0.2));
        border-color: rgba(172, 107, 255, 0.5);
        box-shadow: 0 0 15px rgba(172, 107, 255, 0.3);
      }
      
      .staff-role-item.unlocked:not(.current) {
        background: rgba(0, 255, 136, 0.1);
        border-color: rgba(0, 255, 136, 0.3);
      }
      
      .staff-role-number {
        width: 35px;
        height: 35px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 50%;
        color: #fff;
        font-weight: bold;
        font-size: 0.9rem;
        margin-right: 12px;
      }
      
      .staff-role-item.current .staff-role-number {
        background: linear-gradient(135deg, #ac6bff, #3ad7ff);
        box-shadow: 0 0 10px rgba(172, 107, 255, 0.5);
      }
      
      .staff-role-item.unlocked .staff-role-number {
        background: rgba(0, 255, 136, 0.3);
      }
      
      .staff-role-info {
        flex: 1;
      }
      
      .staff-role-name {
        color: #fff;
        font-weight: 600;
        font-size: 0.95rem;
        margin-bottom: 3px;
      }
      
      .staff-role-item.current .staff-role-name {
        color: #ac6bff;
        text-shadow: 0 0 10px rgba(172, 107, 255, 0.5);
      }
      
      .staff-role-desc {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.8rem;
      }
      
      .staff-role-check {
        color: rgba(0, 255, 136, 0.8);
        font-size: 1.2rem;
      }
      
      .staff-role-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        backdrop-filter: blur(10px);
        z-index: 2000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: fadeIn 0.3s ease;
      }
      
      .staff-role-modal-content {
        background: linear-gradient(135deg, rgba(24, 0, 51, 0.95), rgba(7, 1, 10, 0.95));
        border: 2px solid rgba(172, 107, 255, 0.3);
        border-radius: 20px;
        padding: 30px;
        max-width: 600px;
        width: 100%;
        max-height: 80vh;
        overflow-y: auto;
        position: relative;
        box-shadow: 0 0 50px rgba(172, 107, 255, 0.3);
      }
      
      .staff-role-modal-close {
        position: absolute;
        top: 15px;
        right: 15px;
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: #fff;
        font-size: 1.5rem;
        width: 35px;
        height: 35px;
        border-radius: 50%;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .staff-role-modal-close:hover {
        background: rgba(255, 47, 109, 0.5);
        transform: rotate(90deg);
      }
      
      .staff-role-modal-title {
        color: #fff;
        font-size: 1.5rem;
        margin-bottom: 20px;
        text-align: center;
      }
      
      .staff-role-modal-search {
        margin-bottom: 20px;
      }
      
      .staff-role-modal-users {
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-height: 400px;
        overflow-y: auto;
      }
      
      .staff-role-user-item {
        display: flex;
        align-items: center;
        gap: 15px;
        padding: 15px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        transition: all 0.3s ease;
      }
      
      .staff-role-user-item:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(172, 107, 255, 0.5);
      }
      
      .staff-role-user-avatar {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        overflow: hidden;
        background: rgba(255, 255, 255, 0.1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        color: #fff;
      }
      
      .staff-role-user-info {
        flex: 1;
      }
      
      .staff-role-user-name {
        color: #fff;
        font-weight: bold;
        margin-bottom: 5px;
      }
      
      .staff-role-user-username {
        color: rgba(0, 230, 209, 0.8);
        font-size: 0.85rem;
        margin-bottom: 5px;
      }
      
      .staff-role-user-current {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.8rem;
      }
      
      .staff-role-select {
        padding: 8px 12px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 8px;
        color: #fff;
        font-size: 0.9rem;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .staff-role-select:hover {
        border-color: rgba(172, 107, 255, 0.5);
        box-shadow: 0 0 10px rgba(172, 107, 255, 0.3);
      }
      
      .staff-role-select option {
        background: #180033;
        color: #fff;
      }
      
      .quests-section {
        margin-top: 20px;
      }
      
      .quests-title {
        color: #fff;
        font-size: 1rem;
        margin-bottom: 15px;
        text-align: center;
      }
      
      .quest-timer-container {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 15px;
        background: rgba(255, 47, 179, 0.1);
        border: 1px solid rgba(255, 47, 179, 0.3);
        border-radius: 10px;
        margin-bottom: 15px;
        overflow: hidden;
      }
      
      .quest-timer-label {
        color: #fff;
        font-size: 0.9rem;
        font-weight: 500;
      }
      
      .quest-timer {
        color: #00e6d1;
        font-size: 1.1rem;
        font-weight: bold;
        font-family: 'Courier New', monospace;
        text-shadow: 0 0 10px rgba(0, 230, 209, 0.5);
        letter-spacing: 2px;
        position: relative;
        animation: timerGlitch 3s infinite;
        overflow: hidden;
        display: inline-block;
        min-width: 90px;
      }
      
      .quest-timer::before,
      .quest-timer::after {
        content: attr(data-time);
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        opacity: 0;
      }
      
      .quest-timer::before {
        color: #ff2fb3;
        animation: timerGlitchBefore 3s infinite;
        clip-path: inset(0 0 0 0);
      }
      
      .quest-timer::after {
        color: #ac6bff;
        animation: timerGlitchAfter 3s infinite;
        clip-path: inset(0 0 0 0);
      }
      
      @keyframes timerGlitch {
        0%, 100% {
          transform: translate(0);
          text-shadow: 0 0 10px rgba(0, 230, 209, 0.5);
        }
        20% {
          transform: translate(-1px, 1px);
          text-shadow: -1px 1px 0 rgba(255, 47, 179, 0.5), 1px -1px 0 rgba(172, 107, 255, 0.5);
        }
        40% {
          transform: translate(1px, -1px);
          text-shadow: 1px -1px 0 rgba(255, 47, 179, 0.5), -1px 1px 0 rgba(172, 107, 255, 0.5);
        }
        60% {
          transform: translate(-1px, -1px);
          text-shadow: -1px -1px 0 rgba(255, 47, 179, 0.5), 1px 1px 0 rgba(172, 107, 255, 0.5);
        }
        80% {
          transform: translate(1px, 1px);
          text-shadow: 1px 1px 0 rgba(255, 47, 179, 0.5), -1px -1px 0 rgba(172, 107, 255, 0.5);
        }
      }
      
      @keyframes timerGlitchBefore {
        0%, 100% {
          opacity: 0;
          transform: translate(0);
        }
        10% {
          opacity: 0.8;
          transform: translate(-2px, 2px);
          clip-path: inset(0 0 50% 0);
        }
        20% {
          opacity: 0;
          transform: translate(0);
        }
        30% {
          opacity: 0.6;
          transform: translate(2px, -2px);
          clip-path: inset(50% 0 0 0);
        }
        40% {
          opacity: 0;
          transform: translate(0);
        }
        50% {
          opacity: 0.7;
          transform: translate(-1px, 1px);
          clip-path: inset(0 0 30% 0);
        }
        60% {
          opacity: 0;
          transform: translate(0);
        }
      }
      
      @keyframes timerGlitchAfter {
        0%, 100% {
          opacity: 0;
          transform: translate(0);
        }
        15% {
          opacity: 0.7;
          transform: translate(2px, -2px);
          clip-path: inset(50% 0 0 0);
        }
        25% {
          opacity: 0;
          transform: translate(0);
        }
        35% {
          opacity: 0.8;
          transform: translate(-2px, 2px);
          clip-path: inset(0 0 50% 0);
        }
        45% {
          opacity: 0;
          transform: translate(0);
        }
        55% {
          opacity: 0.6;
          transform: translate(1px, -1px);
          clip-path: inset(30% 0 0 0);
        }
        65% {
          opacity: 0;
          transform: translate(0);
        }
      }
      
      .quests-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      
      .quest-item {
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        transition: all 0.3s ease;
      }
      
      .quest-item:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(172, 107, 255, 0.5);
      }
      
      .quest-item.completed {
        opacity: 0.5;
        background: rgba(0, 255, 136, 0.1);
        border-color: rgba(0, 255, 136, 0.3);
      }
      
      .quest-info {
        flex: 1;
      }
      
      .quest-name {
        color: #fff;
        font-weight: bold;
        margin-bottom: 5px;
      }
      
      .quest-reward {
        color: rgba(172, 107, 255, 0.8);
        font-size: 0.85rem;
      }
      
      .quest-btn {
        padding: 8px 16px;
        background: linear-gradient(90deg, #ac6bff, #3ad7ff);
        border: none;
        border-radius: 8px;
        color: #fff;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 0.85rem;
      }
      
      .quest-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 0 15px rgba(172, 107, 255, 0.5);
      }
      
      .quest-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      
      .edit-profile-btn {
        width: 100%;
        padding: 12px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        border: none;
        border-radius: 10px;
        color: #fff;
        font-weight: bold;
        font-size: 1rem;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.4);
        margin-top: 20px;
      }
      
      .edit-profile-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 0 30px rgba(255, 47, 179, 0.6);
      }
      
      .edit-profile-form {
        margin-top: 30px;
        padding: 25px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 15px;
        border: 1px solid rgba(255, 47, 179, 0.2);
        text-align: left;
      }
      
      .form-title {
        color: #ff2fb3;
        font-size: 1.3rem;
        margin-bottom: 20px;
        text-align: center;
        text-shadow: 0 0 10px #ff2fb3;
      }
      
      .form-label {
        display: block;
        color: rgba(255, 255, 255, 0.8);
        margin-bottom: 8px;
        font-size: 0.9rem;
        font-weight: 600;
      }
      
      .form-hint {
        display: block;
        color: rgba(255, 255, 255, 0.5);
        font-size: 0.75rem;
        margin-top: 5px;
      }
      
      .form-divider {
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(255, 47, 179, 0.5), transparent);
        margin: 25px 0;
      }
      
      .form-section-title {
        color: #00e6d1;
        font-size: 1.1rem;
        margin-bottom: 15px;
        text-shadow: 0 0 10px #00e6d1;
      }
      
      .form-input-file {
        width: 100%;
        padding: 10px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        font-size: 0.9rem;
        cursor: pointer;
      }
      
      .form-input-file::-webkit-file-upload-button {
        padding: 8px 15px;
        background: rgba(255, 47, 179, 0.3);
        border: 1px solid rgba(255, 47, 179, 0.5);
        border-radius: 8px;
        color: #fff;
        cursor: pointer;
        margin-right: 10px;
      }
      
      .form-actions {
        display: flex;
        gap: 10px;
        margin-top: 20px;
      }
      
      .save-btn, .cancel-btn {
        flex: 1;
        padding: 12px;
        border: none;
        border-radius: 10px;
        font-weight: bold;
        font-size: 1rem;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .save-btn {
        background: linear-gradient(90deg, #00e6d1, #ac6bff);
        color: #fff;
        box-shadow: 0 0 20px rgba(0, 230, 209, 0.4);
      }
      
      .save-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 0 30px rgba(0, 230, 209, 0.6);
      }
      
      .cancel-btn {
        background: rgba(255, 47, 109, 0.2);
        border: 1px solid rgba(255, 47, 109, 0.5);
        color: #ff2f6d;
      }
      
      .cancel-btn:hover {
        background: rgba(255, 47, 109, 0.3);
        box-shadow: 0 0 15px rgba(255, 47, 109, 0.5);
      }
      
      /* HOME STYLES */
      .home-welcome {
        text-align: center;
        margin-bottom: 30px;
        padding: 20px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 15px;
        border: 1px solid rgba(255, 47, 179, 0.2);
      }
      
      .welcome-title {
        color: #ff2fb3;
        font-size: 2rem;
        margin-bottom: 10px;
        text-shadow: 0 0 15px #ff2fb3;
      }
      
      .welcome-subtitle {
        color: rgba(255, 255, 255, 0.7);
        font-size: 1rem;
      }
      
      .stats-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 15px;
        margin-bottom: 30px;
      }
      
      .stat-card {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 47, 179, 0.2);
        border-radius: 15px;
        padding: 20px;
        text-align: center;
        transition: all 0.3s ease;
      }
      
      .stat-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.3);
        border-color: #ff2fb3;
      }
      
      .stat-icon {
        font-size: 2rem;
        margin-bottom: 10px;
      }
      
      .stat-value {
        font-size: 2rem;
        font-weight: bold;
        color: #00e6d1;
        margin-bottom: 5px;
        text-shadow: 0 0 10px #00e6d1;
      }
      
      .stat-label {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.85rem;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      
      .home-grade-progress-section {
        margin-bottom: 30px;
        padding: 20px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 15px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        transition: all 0.3s ease;
      }
      
      .home-grade-progress-section:hover {
        background: rgba(255, 255, 255, 0.05);
        border-color: rgba(255, 47, 179, 0.5);
        transform: translateY(-2px);
        box-shadow: 0 5px 20px rgba(255, 47, 179, 0.2);
      }
      
      .section-title {
        color: #ff2fb3;
        font-size: 1.3rem;
        margin-bottom: 15px;
        text-shadow: 0 0 10px #ff2fb3;
      }
      
      .quick-actions {
        margin-bottom: 30px;
      }
      
      .actions-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 15px;
      }
      
      .action-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        cursor: pointer;
        transition: all 0.3s ease;
        color: #fff;
      }
      
      .action-btn:hover {
        background: rgba(255, 47, 179, 0.1);
        border-color: #ff2fb3;
        transform: translateY(-3px);
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.3);
      }
      
      .action-icon {
        font-size: 2.5rem;
      }
      
      .action-text {
        font-size: 0.9rem;
        font-weight: 600;
      }
      
      .recent-activity {
        margin-bottom: 30px;
      }
      
      .activity-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      
      .activity-item {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        padding: 15px;
        display: flex;
        align-items: center;
        gap: 15px;
        transition: all 0.3s ease;
      }
      
      .activity-item:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(0, 230, 209, 0.3);
      }
      
      .activity-icon {
        font-size: 1.5rem;
      }
      
      .activity-content {
        flex: 1;
      }
      
      .activity-text {
        color: #fff;
        margin-bottom: 5px;
      }
      
      .activity-time {
        color: rgba(255, 255, 255, 0.5);
        font-size: 0.8rem;
      }
      
      .announcements {
        margin-bottom: 20px;
      }
      
      .announcement-card {
        background: rgba(0, 230, 209, 0.1);
        border: 1px solid rgba(0, 230, 209, 0.3);
        border-radius: 15px;
        padding: 20px;
        display: flex;
        gap: 15px;
        box-shadow: 0 0 20px rgba(0, 230, 209, 0.2);
      }
      
      .announcement-icon {
        font-size: 2rem;
      }
      
      .announcement-content {
        flex: 1;
      }
      
      .announcement-title {
        color: #00e6d1;
        font-weight: bold;
        margin-bottom: 8px;
        text-shadow: 0 0 10px #00e6d1;
      }
      
      .announcement-text {
        color: rgba(255, 255, 255, 0.8);
        font-size: 0.9rem;
        line-height: 1.5;
      }
      
      /* COMMUNITY STYLES */
      .community-container {
        padding: 10px 0;
        display: flex;
        flex-direction: column;
        height: calc(100vh - 200px);
        max-height: 600px;
        position: relative;
      }
      
      .community-post-section {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 47, 179, 0.15);
        border-radius: 10px;
        padding: 12px;
        margin-bottom: 15px;
      }
      
      .community-post-input-container {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        flex-wrap: wrap;
      }
      
      .community-post-media-input {
        display: none;
      }
      
      .community-post-media-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        padding: 10px 12px;
        color: #fff;
        cursor: pointer;
        font-size: 1.2rem;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      
      .community-post-media-btn:hover {
        background: rgba(255, 47, 179, 0.2);
        border-color: rgba(255, 47, 179, 0.5);
        transform: scale(1.05);
      }
      
      .community-post-text-input {
        flex: 1;
        min-width: 200px;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        font-size: 0.9rem;
        outline: none;
        font-family: inherit;
        resize: vertical;
        min-height: 50px;
        max-height: 150px;
      }
      
      .community-post-text-input:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 10px rgba(255, 47, 179, 0.2);
      }
      
      .community-post-text-input::placeholder {
        color: rgba(255, 255, 255, 0.5);
      }
      
      .community-post-btn {
        padding: 12px 24px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        border: none;
        border-radius: 10px;
        color: #fff;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
        transition: all 0.3s ease;
        flex-shrink: 0;
        white-space: nowrap;
        font-size: 0.9rem;
      }
      
      .community-post-btn:hover {
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.5);
        transform: translateY(-1px);
      }
      
      .community-post-preview {
        margin-top: 10px;
        padding: 10px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      
      .community-post-preview img,
      .community-post-preview video {
        max-width: 120px;
        max-height: 120px;
        border-radius: 8px;
        object-fit: cover;
      }
      
      .community-post-preview video {
        object-fit: contain;
      }
      
      .community-post-preview-item {
        position: relative;
      }
      
      .community-post-preview-remove {
        position: absolute;
        top: -5px;
        right: -5px;
        background: rgba(255, 47, 109, 0.9);
        border: 1px solid rgba(255, 47, 109, 1);
        border-radius: 50%;
        width: 22px;
        height: 22px;
        color: #fff;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.8rem;
        transition: all 0.3s ease;
        z-index: 10;
      }
      
      .community-post-preview-remove:hover {
        background: rgba(255, 47, 109, 1);
        transform: scale(1.1);
      }
      
      .user-status-banner {
        display: flex;
        justify-content: space-around;
        align-items: center;
        padding: 8px 12px;
        background: linear-gradient(135deg, rgba(172, 107, 255, 0.1), rgba(58, 215, 255, 0.1));
        border: 1px solid rgba(172, 107, 255, 0.2);
        border-radius: 10px;
        margin-bottom: 10px;
        box-shadow: 0 0 10px rgba(172, 107, 255, 0.1);
      }
      
      .user-status-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }
      
      .user-status-label {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      
      .user-status-value {
        color: #fff;
        font-size: 0.9rem;
        font-weight: bold;
        text-shadow: 0 0 8px rgba(172, 107, 255, 0.4);
      }
      
      .post-publishing-loader {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        backdrop-filter: blur(10px);
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 15px;
      }
      
      .post-publishing-loader-content {
        background: linear-gradient(135deg, rgba(20, 20, 40, 0.95), rgba(10, 10, 30, 0.95));
        border: 2px solid rgba(255, 47, 179, 0.5);
        border-radius: 20px;
        padding: 30px;
        text-align: center;
        min-width: 300px;
        box-shadow: 0 0 40px rgba(255, 47, 179, 0.3);
      }
      
      .post-publishing-loader-icon {
        font-size: 3rem;
        margin-bottom: 15px;
        animation: bounce 1s ease-in-out infinite;
      }
      
      @keyframes bounce {
        0%, 100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(-10px);
        }
      }
      
      .post-publishing-loader-text {
        color: #fff;
        font-size: 1.1rem;
        margin-bottom: 20px;
        font-weight: 600;
      }
      
      .post-publishing-loader-bar {
        width: 100%;
        height: 8px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        overflow: hidden;
        margin-bottom: 10px;
      }
      
      .post-publishing-loader-progress {
        height: 100%;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        border-radius: 10px;
        width: 0%;
        transition: width 0.3s ease;
        box-shadow: 0 0 10px rgba(255, 47, 179, 0.5);
      }
      
      .post-publishing-loader-percent {
        color: #00e6d1;
        font-size: 1.2rem;
        font-weight: bold;
        text-shadow: 0 0 10px rgba(0, 230, 209, 0.5);
      }
      
      /* Post Wizard Styles */
      .post-wizard-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        animation: fadeIn 0.3s ease;
      }
      
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      
      .post-wizard-content {
        background: linear-gradient(135deg, rgba(20, 20, 40, 0.95), rgba(10, 10, 30, 0.95));
        border: 2px solid rgba(255, 47, 179, 0.5);
        border-radius: 20px;
        padding: 30px;
        max-width: 700px;
        width: 90%;
        max-height: 90vh;
        overflow-y: auto;
        position: relative;
        box-shadow: 0 0 50px rgba(255, 47, 179, 0.3);
      }
      
      .post-wizard-close {
        position: absolute;
        top: 15px;
        right: 15px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        width: 35px;
        height: 35px;
        color: #fff;
        font-size: 1.5rem;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
      }
      
      .post-wizard-close:hover {
        background: rgba(255, 47, 179, 0.3);
        border-color: #ff2fb3;
        transform: rotate(90deg);
      }
      
      .post-wizard-header {
        margin-bottom: 25px;
        text-align: center;
      }
      
      .post-wizard-title {
        color: #ff2fb3;
        font-size: 1.8rem;
        margin-bottom: 15px;
        text-shadow: 0 0 15px rgba(255, 47, 179, 0.5);
      }
      
      .post-wizard-steps {
        display: flex;
        justify-content: center;
        gap: 15px;
        margin-top: 15px;
      }
      
      .post-wizard-step {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.1);
        border: 2px solid rgba(255, 255, 255, 0.3);
        color: rgba(255, 255, 255, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        transition: all 0.3s ease;
      }
      
      .post-wizard-step.active {
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        border-color: #ff2fb3;
        color: #fff;
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.5);
      }
      
      .post-wizard-step-content {
        min-height: 400px;
      }
      
      .post-wizard-step-title {
        color: #00e6d1;
        font-size: 1.3rem;
        margin-bottom: 20px;
        text-align: center;
      }
      
      .post-type-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 15px;
        margin-top: 20px;
      }
      
      .post-type-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 2px solid rgba(255, 255, 255, 0.2);
        border-radius: 15px;
        padding: 20px;
        color: #fff;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        text-align: center;
      }
      
      .post-type-btn:hover {
        background: rgba(255, 47, 179, 0.2);
        border-color: rgba(255, 47, 179, 0.5);
        transform: translateY(-3px);
        box-shadow: 0 5px 20px rgba(255, 47, 179, 0.3);
      }
      
      .post-type-btn.selected {
        background: linear-gradient(135deg, rgba(255, 47, 179, 0.3), rgba(0, 230, 209, 0.2));
        border-color: #ff2fb3;
        box-shadow: 0 0 25px rgba(255, 47, 179, 0.5);
      }
      
      .post-type-icon {
        font-size: 2.5rem;
      }
      
      .post-type-name {
        font-size: 0.95rem;
        font-weight: 600;
      }
      
      .wizard-field {
        margin-bottom: 20px;
      }
      
      .wizard-field label {
        display: block;
        color: #fff;
        margin-bottom: 8px;
        font-size: 0.95rem;
      }
      
      .wizard-field label .required {
        color: #ff2f6d;
      }
      
      .wizard-field input[type="text"],
      .wizard-field input[type="number"],
      .wizard-field textarea,
      .wizard-field select {
        width: 100%;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 10px;
        color: #fff;
        font-size: 0.95rem;
        outline: none;
        transition: all 0.3s ease;
      }
      
      .wizard-field input:focus,
      .wizard-field textarea:focus,
      .wizard-field select:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
      }
      
      .wizard-field textarea {
        min-height: 100px;
        resize: vertical;
      }
      
      .wizard-file-label {
        display: inline-block;
        padding: 10px 20px;
        background: rgba(255, 47, 179, 0.2);
        border: 1px solid rgba(255, 47, 179, 0.4);
        border-radius: 10px;
        color: #fff;
        cursor: pointer;
        margin-top: 10px;
        transition: all 0.3s ease;
      }
      
      .wizard-file-label:hover {
        background: rgba(255, 47, 179, 0.3);
        border-color: #ff2fb3;
      }
      
      .wizard-file-preview {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 15px;
      }
      
      .wizard-file-preview img,
      .wizard-file-preview video {
        max-width: 120px;
        max-height: 120px;
        border-radius: 8px;
        object-fit: cover;
      }
      
      .wizard-file-preview video {
        object-fit: contain;
      }
      
      .wizard-radio-group,
      .wizard-checkbox-group {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 10px;
      }
      
      .wizard-radio-item,
      .wizard-checkbox-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .wizard-radio-item:hover,
      .wizard-checkbox-item:hover {
        background: rgba(255, 47, 179, 0.1);
        border-color: rgba(255, 47, 179, 0.3);
      }
      
      .wizard-radio-item input,
      .wizard-checkbox-item input {
        width: auto;
        margin: 0;
      }
      
      .wizard-preview {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 15px;
        padding: 20px;
        margin-bottom: 20px;
      }
      
      .wizard-preview-badge {
        display: inline-block;
        padding: 8px 15px;
        border-radius: 20px;
        font-size: 0.85rem;
        font-weight: bold;
        margin-bottom: 15px;
      }
      
      .wizard-preview-badge.material {
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        color: #fff;
      }
      
      .wizard-preview-badge.scam {
        background: linear-gradient(135deg, #ff2f6d, #ff6b6b);
        color: #fff;
      }
      
      .wizard-preview-badge.guide {
        background: linear-gradient(135deg, #00e6d1, #00b8a3);
        color: #fff;
      }
      
      .wizard-preview-badge.support {
        background: linear-gradient(135deg, #ac6bff, #7c3aed);
        color: #fff;
      }
      
      .wizard-preview-badge.discussion {
        background: linear-gradient(135deg, #ffa500, #ff8c00);
        color: #fff;
      }
      
      .wizard-preview-content {
        color: #fff;
      }
      
      .wizard-preview-field {
        margin-bottom: 15px;
      }
      
      .wizard-preview-label {
        color: rgba(255, 255, 255, 0.7);
        font-size: 0.85rem;
        margin-bottom: 5px;
      }
      
      .wizard-preview-value {
        color: #fff;
        font-size: 1rem;
      }
      
      .wizard-preview-images {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 15px;
      }
      
      .wizard-preview-images img,
      .wizard-preview-images video {
        max-width: 150px;
        max-height: 150px;
        border-radius: 8px;
        object-fit: cover;
      }
      
      .wizard-preview-images video {
        object-fit: contain;
      }
      
      .wizard-guidelines {
        margin-top: 20px;
        padding: 15px;
        background: rgba(255, 47, 179, 0.1);
        border: 1px solid rgba(255, 47, 179, 0.3);
        border-radius: 10px;
      }
      
      .wizard-guidelines-checkbox {
        display: flex;
        align-items: center;
        gap: 10px;
        color: #fff;
        cursor: pointer;
      }
      
      .wizard-guidelines-checkbox input {
        width: auto;
        margin: 0;
      }
      
      .post-wizard-actions {
        display: flex;
        justify-content: space-between;
        gap: 15px;
        margin-top: 25px;
        padding-top: 20px;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .post-wizard-btn {
        padding: 12px 30px;
        border: none;
        border-radius: 10px;
        font-size: 1rem;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .post-wizard-btn-primary {
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        color: #fff;
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.3);
      }
      
      .post-wizard-btn-primary:hover {
        box-shadow: 0 0 30px rgba(255, 47, 179, 0.5);
        transform: translateY(-2px);
      }
      
      .post-wizard-btn-secondary {
        background: rgba(255, 255, 255, 0.1);
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.2);
      }
      
      .post-wizard-btn-secondary:hover {
        background: rgba(255, 255, 255, 0.2);
        border-color: rgba(255, 255, 255, 0.3);
      }
      
      .post-wizard-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      
      @media (max-width: 768px) {
        .post-wizard-content {
          width: 95%;
          padding: 20px;
        }
        
        .post-type-grid {
          grid-template-columns: 1fr;
        }
      }
      
      .community-feed {
        display: flex;
        flex-direction: column;
        gap: 8px;
        overflow-y: auto;
        flex: 1;
        padding-right: 5px;
        margin-bottom: 10px;
        position: relative;
      }
      
      .community-feed::-webkit-scrollbar {
        width: 6px;
      }
      
      .community-feed::-webkit-scrollbar-track {
        background: rgba(255, 255, 255, 0.05);
        border-radius: 10px;
      }
      
      .community-feed::-webkit-scrollbar-thumb {
        background: rgba(255, 47, 179, 0.5);
        border-radius: 10px;
      }
      
      .community-feed::-webkit-scrollbar-thumb:hover {
        background: rgba(255, 47, 179, 0.7);
      }
      
      .feed-item {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px;
        padding: 10px;
        display: flex;
        gap: 10px;
        transition: all 0.2s ease;
      }
      
      .feed-item:hover {
        background: rgba(255, 255, 255, 0.05);
        border-color: rgba(255, 47, 179, 0.2);
        transform: translateX(2px);
      }
      
      .feed-avatar {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 1.2rem;
        color: #000;
        flex-shrink: 0;
      }
      
      .feed-content {
        flex: 1;
      }
      
      .feed-author-container {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 4px;
        flex-wrap: wrap;
      }
      
      .feed-author {
        font-weight: bold;
        color: #00e6d1;
        font-size: 0.9rem;
        transition: all 0.3s ease;
      }
      
      .feed-grade-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 0.65rem;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        border: 1.5px solid;
        background: rgba(0, 0, 0, 0.3);
        backdrop-filter: blur(5px);
        position: relative;
        overflow: hidden;
        transition: all 0.3s ease;
        cursor: pointer;
      }
      
      .feed-grade-badge:hover {
        transform: scale(1.05);
      }
      
      .feed-grade-badge::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
        transition: left 0.5s ease;
      }
      
      .feed-grade-badge:hover::before {
        left: 100%;
      }
      
      .feed-grade-badge[data-grade="1"] {
        border-color: #00e6d1;
        color: #00e6d1;
        background: linear-gradient(135deg, rgba(0, 230, 209, 0.2), rgba(0, 230, 209, 0.05));
        box-shadow: 0 0 15px rgba(0, 230, 209, 0.4), inset 0 0 10px rgba(0, 230, 209, 0.1);
        text-shadow: 0 0 10px rgba(0, 230, 209, 0.8);
      }
      
      .feed-grade-badge[data-grade="1"]:hover {
        transform: scale(1.1);
        box-shadow: 0 0 20px rgba(0, 230, 209, 0.6), inset 0 0 15px rgba(0, 230, 209, 0.2);
      }
      
      .feed-grade-badge[data-grade="2"] {
        border-color: #00e6d1;
        color: #00e6d1;
        background: linear-gradient(135deg, rgba(0, 230, 209, 0.25), rgba(0, 230, 209, 0.1));
        box-shadow: 0 0 15px rgba(0, 230, 209, 0.5), inset 0 0 10px rgba(0, 230, 209, 0.15);
        text-shadow: 0 0 10px rgba(0, 230, 209, 0.8);
        animation: glowPulse 3s ease-in-out infinite;
      }
      
      .feed-grade-badge[data-grade="2"]:hover {
        transform: scale(1.1);
        box-shadow: 0 0 25px rgba(0, 230, 209, 0.7), inset 0 0 15px rgba(0, 230, 209, 0.25);
      }
      
      .feed-grade-badge[data-grade="3"] {
        border-color: #ac6bff;
        color: #ac6bff;
        background: linear-gradient(135deg, rgba(172, 107, 255, 0.25), rgba(172, 107, 255, 0.1));
        box-shadow: 0 0 15px rgba(172, 107, 255, 0.5), inset 0 0 10px rgba(172, 107, 255, 0.15);
        text-shadow: 0 0 10px rgba(172, 107, 255, 0.8);
        animation: glowPulse 2.5s ease-in-out infinite;
      }
      
      .feed-grade-badge[data-grade="3"]:hover {
        transform: scale(1.1);
        box-shadow: 0 0 25px rgba(172, 107, 255, 0.7), inset 0 0 15px rgba(172, 107, 255, 0.25);
      }
      
      .feed-grade-badge[data-grade="4"] {
        border-color: #3ad7ff;
        color: #3ad7ff;
        background: linear-gradient(135deg, rgba(58, 215, 255, 0.25), rgba(58, 215, 255, 0.1));
        box-shadow: 0 0 15px rgba(58, 215, 255, 0.5), inset 0 0 10px rgba(58, 215, 255, 0.15);
        text-shadow: 0 0 10px rgba(58, 215, 255, 0.8);
        animation: glowPulse 2s ease-in-out infinite;
      }
      
      .feed-grade-badge[data-grade="4"]:hover {
        transform: scale(1.1);
        box-shadow: 0 0 25px rgba(58, 215, 255, 0.7), inset 0 0 15px rgba(58, 215, 255, 0.25);
      }
      
      .feed-grade-badge[data-grade="5"] {
        border-color: #ff2fb3;
        color: #ff2fb3;
        background: linear-gradient(135deg, rgba(255, 47, 179, 0.3), rgba(255, 47, 179, 0.15));
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.6), inset 0 0 12px rgba(255, 47, 179, 0.2);
        text-shadow: 0 0 12px rgba(255, 47, 179, 0.9);
        animation: glowPulse 1.5s ease-in-out infinite;
      }
      
      .feed-grade-badge[data-grade="5"]:hover {
        transform: scale(1.15);
        box-shadow: 0 0 30px rgba(255, 47, 179, 0.8), inset 0 0 18px rgba(255, 47, 179, 0.3);
      }
      
      .feed-grade-badge[data-grade="6"] {
        border-color: #ffd700;
        color: #ffd700;
        background: linear-gradient(135deg, rgba(255, 215, 0, 0.35), rgba(255, 215, 0, 0.2));
        box-shadow: 0 0 25px rgba(255, 215, 0, 0.7), inset 0 0 15px rgba(255, 215, 0, 0.25);
        text-shadow: 0 0 15px rgba(255, 215, 0, 1);
        animation: eliteGlow 1.5s ease-in-out infinite;
      }
      
      .feed-grade-badge[data-grade="6"]:hover {
        transform: scale(1.2);
        box-shadow: 0 0 40px rgba(255, 215, 0, 0.9), inset 0 0 20px rgba(255, 215, 0, 0.4);
      }
      
      @keyframes glowPulse {
        0%, 100% {
          box-shadow: 0 0 15px currentColor, inset 0 0 10px rgba(255, 255, 255, 0.1);
        }
        50% {
          box-shadow: 0 0 25px currentColor, inset 0 0 15px rgba(255, 255, 255, 0.2);
        }
      }
      
      @keyframes eliteGlow {
        0%, 100% {
          box-shadow: 0 0 25px rgba(255, 215, 0, 0.7), inset 0 0 15px rgba(255, 215, 0, 0.25);
          transform: scale(1);
        }
        50% {
          box-shadow: 0 0 35px rgba(255, 215, 0, 0.9), inset 0 0 20px rgba(255, 215, 0, 0.35);
          transform: scale(1.05);
        }
      }
      
      .feed-staff-role-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 0.65rem;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        border: 1.5px solid;
        background: rgba(0, 0, 0, 0.3);
        backdrop-filter: blur(5px);
        position: relative;
        overflow: hidden;
        transition: all 0.3s ease;
      }
      
      .feed-staff-role-badge::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
        transition: left 0.5s ease;
      }
      
      .feed-staff-role-badge:hover::before {
        left: 100%;
      }
      
      .feed-staff-role-badge[data-staff-role="1"] {
        border-color: #00ff88;
        color: #00ff88;
        background: linear-gradient(135deg, rgba(0, 255, 136, 0.25), rgba(0, 255, 136, 0.1));
        box-shadow: 0 0 15px rgba(0, 255, 136, 0.5), inset 0 0 10px rgba(0, 255, 136, 0.15);
        text-shadow: 0 0 10px rgba(0, 255, 136, 0.8);
        animation: glowPulse 2.5s ease-in-out infinite;
      }
      
      .feed-staff-role-badge[data-staff-role="1"]:hover {
        transform: scale(1.1);
        box-shadow: 0 0 25px rgba(0, 255, 136, 0.7), inset 0 0 15px rgba(0, 255, 136, 0.25);
      }
      
      .feed-staff-role-badge[data-staff-role="2"] {
        border-color: #ff2fb3;
        color: #ff2fb3;
        background: linear-gradient(135deg, rgba(255, 47, 179, 0.3), rgba(255, 47, 179, 0.15));
        box-shadow: 0 0 18px rgba(255, 47, 179, 0.6), inset 0 0 12px rgba(255, 47, 179, 0.2);
        text-shadow: 0 0 12px rgba(255, 47, 179, 0.9);
        animation: glowPulse 2s ease-in-out infinite;
      }
      
      .feed-staff-role-badge[data-staff-role="2"]:hover {
        transform: scale(1.1);
        box-shadow: 0 0 28px rgba(255, 47, 179, 0.8), inset 0 0 18px rgba(255, 47, 179, 0.3);
      }
      
      .feed-staff-role-badge[data-staff-role="3"] {
        border-color: #3ad7ff;
        color: #3ad7ff;
        background: linear-gradient(135deg, rgba(58, 215, 255, 0.3), rgba(58, 215, 255, 0.15));
        box-shadow: 0 0 18px rgba(58, 215, 255, 0.6), inset 0 0 12px rgba(58, 215, 255, 0.2);
        text-shadow: 0 0 12px rgba(58, 215, 255, 0.9);
        animation: glowPulse 1.8s ease-in-out infinite;
      }
      
      .feed-staff-role-badge[data-staff-role="3"]:hover {
        transform: scale(1.1);
        box-shadow: 0 0 28px rgba(58, 215, 255, 0.8), inset 0 0 18px rgba(58, 215, 255, 0.3);
      }
      
      .feed-staff-role-badge[data-staff-role="4"] {
        border-color: #ffaa00;
        color: #ffaa00;
        background: linear-gradient(135deg, rgba(255, 170, 0, 0.3), rgba(255, 170, 0, 0.15));
        box-shadow: 0 0 18px rgba(255, 170, 0, 0.6), inset 0 0 12px rgba(255, 170, 0, 0.2);
        text-shadow: 0 0 12px rgba(255, 170, 0, 0.9);
        animation: glowPulse 1.6s ease-in-out infinite;
      }
      
      .feed-staff-role-badge[data-staff-role="4"]:hover {
        transform: scale(1.1);
        box-shadow: 0 0 28px rgba(255, 170, 0, 0.8), inset 0 0 18px rgba(255, 170, 0, 0.3);
      }
      
      .feed-staff-role-badge[data-staff-role="5"] {
        border-color: #ff2f6d;
        color: #ff2f6d;
        background: linear-gradient(135deg, rgba(255, 47, 109, 0.35), rgba(255, 47, 109, 0.2));
        box-shadow: 0 0 22px rgba(255, 47, 109, 0.7), inset 0 0 14px rgba(255, 47, 109, 0.25);
        text-shadow: 0 0 14px rgba(255, 47, 109, 1);
        animation: adminGlow 1.4s ease-in-out infinite;
      }
      
      .feed-staff-role-badge[data-staff-role="5"]:hover {
        transform: scale(1.15);
        box-shadow: 0 0 35px rgba(255, 47, 109, 0.9), inset 0 0 20px rgba(255, 47, 109, 0.35);
      }
      
      .feed-staff-role-badge[data-staff-role="6"] {
        border-color: #ffd700;
        color: #ffd700;
        background: linear-gradient(135deg, rgba(255, 215, 0, 0.4), rgba(255, 215, 0, 0.25));
        box-shadow: 0 0 28px rgba(255, 215, 0, 0.8), inset 0 0 16px rgba(255, 215, 0, 0.3);
        text-shadow: 0 0 16px rgba(255, 215, 0, 1);
        animation: founderGlow 1.2s ease-in-out infinite;
      }
      
      .feed-staff-role-badge[data-staff-role="6"]:hover {
        transform: scale(1.2);
        box-shadow: 0 0 45px rgba(255, 215, 0, 1), inset 0 0 25px rgba(255, 215, 0, 0.4);
      }
      
      @keyframes adminGlow {
        0%, 100% {
          box-shadow: 0 0 22px rgba(255, 47, 109, 0.7), inset 0 0 14px rgba(255, 47, 109, 0.25);
          transform: scale(1);
        }
        50% {
          box-shadow: 0 0 32px rgba(255, 47, 109, 0.9), inset 0 0 18px rgba(255, 47, 109, 0.35);
          transform: scale(1.03);
        }
      }
      
      @keyframes founderGlow {
        0%, 100% {
          box-shadow: 0 0 28px rgba(255, 215, 0, 0.8), inset 0 0 16px rgba(255, 215, 0, 0.3);
          transform: scale(1);
        }
        50% {
          box-shadow: 0 0 38px rgba(255, 215, 0, 1), inset 0 0 22px rgba(255, 215, 0, 0.4);
          transform: scale(1.05);
        }
      }
      
      .feed-post-type-badge {
        display: inline-block;
        padding: 1px 6px;
        border-radius: 6px;
        font-size: 0.6rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        border: 1px solid;
        background: rgba(0, 0, 0, 0.2);
        backdrop-filter: blur(3px);
        position: relative;
        overflow: hidden;
        transition: all 0.2s ease;
      }
      
      .feed-post-type-badge.material {
        border-color: #00e6d1;
        color: #00e6d1;
        background: rgba(0, 230, 209, 0.15);
        box-shadow: 0 0 5px rgba(0, 230, 209, 0.2);
      }
      
      .feed-post-type-badge.scam {
        border-color: #ff2f6d;
        color: #ff2f6d;
        background: rgba(255, 47, 109, 0.2);
        box-shadow: 0 0 8px rgba(255, 47, 109, 0.3);
        animation: scamPulse 2s ease-in-out infinite;
      }
      
      @keyframes scamPulse {
        0%, 100% {
          box-shadow: 0 0 8px rgba(255, 47, 109, 0.3);
        }
        50% {
          box-shadow: 0 0 12px rgba(255, 47, 109, 0.5);
        }
      }
      
      .feed-post-type-badge.guide {
        border-color: #ac6bff;
        color: #ac6bff;
        background: rgba(172, 107, 255, 0.15);
        box-shadow: 0 0 5px rgba(172, 107, 255, 0.2);
      }
      
      .feed-post-type-badge.support {
        border-color: #3ad7ff;
        color: #3ad7ff;
        background: rgba(58, 215, 255, 0.15);
        box-shadow: 0 0 5px rgba(58, 215, 255, 0.2);
      }
      
      .feed-post-type-badge.discussion {
        border-color: #ff2fb3;
        color: #ff2fb3;
        background: rgba(255, 47, 179, 0.15);
        box-shadow: 0 0 5px rgba(255, 47, 179, 0.2);
      }
      
      .feed-author[data-username]:hover,
      .feed-avatar[data-username]:hover {
        opacity: 0.8;
        transform: scale(1.05);
      }
      
      .feed-author[data-username] {
        cursor: pointer;
      }
      
      .feed-text {
        color: #fff;
        margin-bottom: 4px;
        line-height: 1.4;
        font-size: 0.9rem;
      }
      
      .feed-image {
        margin-top: 6px;
        margin-bottom: 6px;
        border-radius: 8px;
        overflow: hidden;
        max-width: 100%;
      }
      
      .feed-image img {
        max-width: 100%;
        max-height: 300px;
        width: auto;
        height: auto;
        object-fit: contain;
        display: block;
        cursor: pointer;
        transition: transform 0.3s ease;
        border-radius: 8px;
      }
      
      .feed-image img:hover {
        transform: scale(1.02);
      }
      
      .feed-media-container {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      
      .feed-video {
        margin-top: 6px;
        margin-bottom: 6px;
        border-radius: 8px;
        overflow: hidden;
        max-width: 100%;
      }
      
      .feed-video video {
        max-width: 100%;
        max-height: 300px;
        width: auto;
        height: auto;
        object-fit: contain;
        display: block;
      }
      
      .feed-item.post {
        background: rgba(20, 20, 30, 0.4);
        border: 1px solid rgba(255, 47, 179, 0.15);
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 12px;
        position: relative;
        backdrop-filter: blur(5px);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(255, 47, 179, 0.08) inset;
        transition: all 0.2s ease;
      }
      
      .feed-item.post::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1, #ff2fb3);
        background-size: 200% 100%;
        animation: gradientShift 3s ease infinite;
        border-radius: 12px 12px 0 0;
      }
      
      @keyframes gradientShift {
        0%, 100% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
      }
      
      .feed-item.post:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(255, 47, 179, 0.15), 0 0 0 1px rgba(255, 47, 179, 0.2) inset;
        border-color: rgba(255, 47, 179, 0.25);
      }
      
      .feed-item.post .feed-author-container {
        margin-bottom: 10px;
        padding-bottom: 8px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      
      .feed-item.post .feed-avatar {
        width: 36px;
        height: 36px;
        border: 1.5px solid rgba(255, 47, 179, 0.3);
        box-shadow: 0 0 8px rgba(255, 47, 179, 0.2);
      }
      
      .feed-item.post .feed-author {
        font-size: 0.95rem;
        font-weight: 600;
        color: #fff;
        text-shadow: 0 0 5px rgba(255, 47, 179, 0.3);
      }
      
      .feed-item.post .feed-text {
        font-size: 0.9rem;
        line-height: 1.5;
        color: rgba(255, 255, 255, 0.9);
        margin: 10px 0;
        white-space: pre-wrap;
        word-wrap: break-word;
        padding: 0;
      }
      
      .feed-item.post .feed-text strong {
        color: #00e6d1;
        font-weight: 700;
        text-shadow: 0 0 10px rgba(0, 230, 209, 0.6);
      }
      
      .feed-item.post .feed-image,
      .feed-item.post .feed-video {
        border-radius: 8px;
        overflow: hidden;
        margin: 8px 0;
        border: 1px solid rgba(255, 47, 179, 0.2);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        background: rgba(0, 0, 0, 0.2);
      }
      
      .feed-item.post .feed-image img {
        max-height: 250px;
        width: 100%;
        object-fit: contain;
        display: block;
      }
      
      .feed-item.post .feed-video video {
        max-height: 250px;
        width: 100%;
        display: block;
      }
      
      .feed-item.post .feed-actions {
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      
      .feed-item.post .feed-time {
        color: rgba(255, 255, 255, 0.4);
        font-size: 0.75rem;
        margin-top: 6px;
      }
      
      .feed-time {
        color: rgba(255, 255, 255, 0.4);
        font-size: 0.75rem;
        margin-top: 2px;
      }
      
      .feed-actions {
        display: flex;
        gap: 8px;
        margin-top: 6px;
        margin-bottom: 4px;
      }
      
      .feed-reaction-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        padding: 4px 10px;
        color: #fff;
        font-size: 0.8rem;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        gap: 4px;
      }
      
      .feed-reaction-btn:hover {
        background: rgba(255, 47, 179, 0.2);
        border-color: rgba(255, 47, 179, 0.5);
        transform: scale(1.05);
      }
      
      .feed-reaction-btn[data-reacted="true"] {
        background: rgba(255, 47, 179, 0.15);
        border-color: rgba(255, 47, 179, 0.4);
      }
      
      .feed-delete-btn {
        background: rgba(255, 47, 109, 0.1);
        border: 1px solid rgba(255, 47, 109, 0.3);
        border-radius: 15px;
        padding: 4px 10px;
        color: #ff2f6d;
        font-size: 0.8rem;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .feed-delete-btn:hover {
        background: rgba(255, 47, 109, 0.2);
        border-color: rgba(255, 47, 109, 0.5);
        transform: scale(1.05);
      }
      
      .feed-comments-section {
        margin-top: 6px;
        margin-bottom: 6px;
      }
      
      .feed-comments-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 6px;
        background: rgba(255, 255, 255, 0.02);
        border-radius: 6px;
        border-left: 2px solid rgba(0, 230, 209, 0.2);
      }
      
      .feed-comment-item {
        display: flex;
        align-items: flex-start;
        gap: 6px;
        font-size: 0.8rem;
        color: rgba(255, 255, 255, 0.75);
        line-height: 1.3;
      }
      
      .feed-comment-author {
        font-weight: bold;
        color: #00e6d1;
        cursor: pointer;
        font-size: 0.75rem;
      }
      
      .feed-comment-author:hover {
        color: #ff2fb3;
      }
      
      .feed-comment-text {
        flex: 1;
        word-wrap: break-word;
      }
      
      .feed-comment-time {
        color: rgba(255, 255, 255, 0.35);
        font-size: 0.7rem;
        white-space: nowrap;
      }
      
      .feed-comment-input-container {
        display: flex;
        gap: 6px;
        margin-top: 6px;
        margin-bottom: 4px;
      }
      
      .feed-comment-input {
        flex: 1;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        padding: 6px 10px;
        color: #fff;
        font-size: 0.8rem;
        outline: none;
        transition: all 0.3s ease;
      }
      
      .feed-comment-input:focus {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(0, 230, 209, 0.4);
        box-shadow: 0 0 8px rgba(0, 230, 209, 0.15);
      }
      
      .feed-comment-input::placeholder {
        color: rgba(255, 255, 255, 0.4);
      }
      
      .feed-comment-btn {
        background: rgba(0, 230, 209, 0.2);
        border: 1px solid rgba(0, 230, 209, 0.4);
        border-radius: 12px;
        padding: 6px 12px;
        color: #00e6d1;
        font-size: 0.8rem;
        cursor: pointer;
        transition: all 0.3s ease;
        white-space: nowrap;
      }
      
      .feed-comment-btn:hover {
        background: rgba(0, 230, 209, 0.3);
        border-color: rgba(0, 230, 209, 0.6);
        transform: scale(1.05);
        box-shadow: 0 0 10px rgba(0, 230, 209, 0.3);
      }
      
      /* SEARCH STYLES */
      .search-container {
        padding: 10px 0;
      }
      
      .search-box {
        display: flex;
        gap: 10px;
        margin-bottom: 20px;
      }
      
      .search-input {
        flex: 1;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        outline: none;
      }
      
      .search-input:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
      }
      
      .search-btn {
        padding: 12px 20px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        border: none;
        border-radius: 10px;
        color: #fff;
        cursor: pointer;
        font-size: 1.2rem;
      }
      
      .search-results {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      
      .search-placeholder {
        text-align: center;
        color: rgba(255, 255, 255, 0.5);
        padding: 40px;
      }
      
      .search-result-item {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        padding: 15px;
        display: flex;
        gap: 15px;
        align-items: center;
        transition: all 0.3s ease;
      }
      
      .search-result-item.user-profile-item:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 47, 179, 0.3);
        transform: translateX(5px);
      }
      
      .result-icon {
        font-size: 1.5rem;
      }
      
      .result-content {
        flex: 1;
      }
      
      .result-title {
        font-weight: bold;
        color: #ff2fb3;
        margin-bottom: 5px;
      }
      
      .result-text {
        color: rgba(255, 255, 255, 0.7);
        font-size: 0.9rem;
      }
      
      /* VENDOR STYLES */
      .vendor-container {
        padding: 10px 0;
      }
      
      .vendor-filters {
        display: flex;
        gap: 10px;
        margin-bottom: 20px;
      }
      
      .vendor-search-input {
        flex: 1;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        outline: none;
      }
      
      .vendor-filter {
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        outline: none;
        cursor: pointer;
      }
      
      .vendor-list {
        display: flex;
        flex-direction: column;
        gap: 15px;
      }
      
      .vendor-card {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        padding: 20px;
        display: flex;
        gap: 15px;
        align-items: center;
        transition: all 0.3s ease;
      }
      
      .vendor-card:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 47, 179, 0.3);
        transform: translateY(-3px);
        box-shadow: 0 5px 20px rgba(255, 47, 179, 0.2);
      }
      
      .vendor-avatar {
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ac6bff, #ff2fb3);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 1.8rem;
        color: #000;
        flex-shrink: 0;
      }
      
      .vendor-info {
        flex: 1;
      }
      
      .vendor-name {
        font-weight: bold;
        color: #ff2fb3;
        font-size: 1.1rem;
        margin-bottom: 5px;
      }
      
      .vendor-rating {
        color: #ffd700;
        margin-bottom: 5px;
      }
      
      .vendor-location {
        color: rgba(255, 255, 255, 0.7);
        font-size: 0.9rem;
      }
      
      /* DM STYLES */
      .dm-container {
        display: flex;
        flex-direction: column;
        height: calc(100vh - 200px);
        max-height: 600px;
      }
      
      .dm-conversations-list {
        flex: 1;
        overflow-y: auto;
        padding: 10px 0;
      }
      
      .dm-search-box {
        display: flex;
        gap: 10px;
        margin-bottom: 15px;
      }
      
      .dm-search-input {
        flex: 1;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        outline: none;
      }
      
      .dm-search-input:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
      }
      
      .dm-search-btn {
        padding: 12px 20px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        border: none;
        border-radius: 10px;
        color: #fff;
        cursor: pointer;
        font-size: 1.2rem;
        transition: all 0.3s ease;
      }
      
      .dm-search-btn:hover {
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.5);
      }
      
      .dm-search-results {
        margin-bottom: 15px;
        max-height: 200px;
        overflow-y: auto;
      }
      
      .dm-search-result-item {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 8px;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        gap: 12px;
      }
      
      .dm-search-result-item:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 47, 179, 0.3);
        transform: translateX(5px);
      }
      
      .dm-search-result-avatar {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 1.2rem;
        color: #000;
        flex-shrink: 0;
        overflow: hidden;
      }
      
      .dm-search-result-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      
      .dm-search-result-info {
        flex: 1;
      }
      
      .dm-search-result-name {
        font-weight: bold;
        color: #00e6d1;
        font-size: 0.9rem;
      }
      
      .dm-search-result-username {
        color: rgba(255, 255, 255, 0.5);
        font-size: 0.8rem;
      }
      
      .dm-search-result-name-container {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      
      .dm-search-result-badges {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      
      .dm-conversations {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 15px;
      }
      
      .dm-conversation-item {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        padding: 15px;
        display: flex;
        gap: 15px;
        align-items: center;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .dm-conversation-item:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 47, 179, 0.3);
        transform: translateX(5px);
      }
      
      .dm-conversation-avatar {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 1.5rem;
        color: #000;
        flex-shrink: 0;
        overflow: hidden;
      }
      
      .dm-conversation-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      
      .dm-conversation-info {
        flex: 1;
        min-width: 0;
      }
      
      .dm-conversation-name {
        font-weight: bold;
        color: #00e6d1;
        margin-bottom: 3px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .dm-unread-badge {
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        color: #000;
        font-weight: bold;
        font-size: 0.75rem;
        padding: 2px 8px;
        border-radius: 12px;
        min-width: 20px;
        text-align: center;
        box-shadow: 0 0 10px rgba(255, 47, 179, 0.5);
        animation: pulse 2s infinite;
      }
      
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.7; }
      }
      
      .dm-conversation-name-container {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      
      .dm-conversation-badges {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      
      .dm-grade-badge {
        font-size: 0.65rem !important;
        padding: 3px 8px !important;
      }
      
      .dm-conversation-preview {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.85rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      
      .dm-conversation-time {
        color: rgba(255, 255, 255, 0.4);
        font-size: 0.75rem;
        margin-left: auto;
        flex-shrink: 0;
      }
      
      .dm-chat-container {
        display: flex;
        flex-direction: column;
        height: calc(100vh - 200px);
        max-height: 600px;
      }
      
      .dm-chat-header {
        display: flex;
        align-items: center;
        gap: 15px;
        padding: 15px;
        background: rgba(255, 255, 255, 0.05);
        border-bottom: 1px solid rgba(255, 47, 179, 0.3);
        border-radius: 15px 15px 0 0;
        margin-bottom: 10px;
      }
      
      .dm-back-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        padding: 8px 12px;
        color: #fff;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .dm-back-btn:hover {
        background: rgba(255, 47, 179, 0.2);
        border-color: rgba(255, 47, 179, 0.5);
      }
      
      .dm-chat-user-info {
        display: flex;
        align-items: center;
        gap: 12px;
        flex: 1;
        transition: all 0.3s ease;
        border-radius: 10px;
        padding: 5px;
      }
      
      .dm-chat-user-info:hover {
        background: rgba(255, 255, 255, 0.05);
        transform: scale(1.02);
      }
      
      .dm-chat-username-container {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      
      .dm-chat-username-text {
        font-weight: bold;
        color: #ff2fb3;
        font-size: 1rem;
      }
      
      .dm-chat-badges {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      
      .dm-chat-badge {
        font-size: 0.65rem !important;
        padding: 3px 8px !important;
      }
      
      .dm-chat-avatar {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 1.2rem;
        color: #000;
        overflow: hidden;
      }
      
      .dm-chat-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      
      .dm-chat-username {
        font-weight: bold;
        color: #ff2fb3;
        font-size: 1rem;
      }
      
      .dm-chat-status {
        color: rgba(0, 230, 209, 0.8);
        font-size: 0.8rem;
      }
      
      .dm-settings-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        padding: 8px 12px;
        color: #fff;
        cursor: pointer;
        font-size: 1.2rem;
        transition: all 0.3s ease;
      }
      
      .dm-settings-btn:hover {
        background: rgba(255, 47, 179, 0.2);
        border-color: rgba(255, 47, 179, 0.5);
        transform: rotate(90deg);
      }
      
      .dm-chat-messages {
        flex: 1;
        overflow-y: auto;
        padding: 15px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-bottom: 10px;
      }
      
      .dm-message {
        display: flex;
        gap: 10px;
        max-width: 80%;
      }
      
      .dm-message.sent {
        align-self: flex-end;
        flex-direction: row-reverse;
      }
      
      .dm-message-avatar {
        width: 35px;
        height: 35px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 0.9rem;
        color: #000;
        flex-shrink: 0;
        overflow: hidden;
      }
      
      .dm-message-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      
      .dm-message-content {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        padding: 10px 15px;
      }
      
      .dm-message.sent .dm-message-content {
        background: rgba(255, 47, 179, 0.2);
        border-color: rgba(255, 47, 179, 0.3);
      }
      
      .dm-message-text {
        color: #fff;
        margin-bottom: 5px;
        line-height: 1.4;
      }
      
      .dm-message-time {
        color: rgba(255, 255, 255, 0.4);
        font-size: 0.7rem;
      }
      
      .dm-message-media {
        margin-bottom: 8px;
        border-radius: 10px;
        overflow: hidden;
        max-width: 100%;
      }
      
      .dm-message-media img {
        max-width: 100%;
        max-height: 400px;
        width: auto;
        height: auto;
        display: block;
        border-radius: 10px;
        cursor: pointer;
        transition: transform 0.3s ease;
      }
      
      .dm-message-media img:hover {
        transform: scale(1.02);
      }
      
      .dm-message-media video {
        max-width: 100%;
        max-height: 400px;
        width: auto;
        height: auto;
        display: block;
        border-radius: 10px;
        cursor: pointer;
      }
      
      .dm-message-media audio {
        width: 100%;
        max-width: 400px;
        margin: 8px 0;
        border-radius: 10px;
        outline: none;
      }
      
      .dm-message-media audio::-webkit-media-controls-panel {
        background: rgba(255, 255, 255, 0.1);
        border-radius: 10px;
      }
      
      .dm-media-preview {
        display: flex !important;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 47, 179, 0.3);
        border-radius: 8px;
        flex-shrink: 0;
        max-width: 350px;
        min-width: 150px;
        order: 3;
      }
      
      .dm-media-preview img,
      .dm-media-preview video {
        max-width: 60px;
        max-height: 60px;
        border-radius: 6px;
        object-fit: cover;
      }
      
      .dm-media-preview audio {
        width: 200px;
        min-width: 150px;
        height: 40px;
        flex-shrink: 0;
      }
      
      .dm-media-preview .audio-icon {
        font-size: 1.8rem;
        color: #00e6d1;
        flex-shrink: 0;
        margin-right: 5px;
      }
      
      .dm-media-preview-remove {
        background: rgba(255, 47, 109, 0.3);
        border: 1px solid rgba(255, 47, 109, 0.5);
        border-radius: 50%;
        width: 24px;
        height: 24px;
        color: #ff2f6d;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.9rem;
        transition: all 0.3s ease;
      }
      
      .dm-media-preview-remove:hover {
        background: rgba(255, 47, 109, 0.5);
        transform: scale(1.1);
      }
      
      .dm-media-input {
        display: none;
      }
      
      .dm-media-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        padding: 10px 12px;
        color: #fff;
        cursor: pointer;
        font-size: 1.2rem;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .dm-media-btn:hover {
        background: rgba(255, 47, 179, 0.2);
        border-color: rgba(255, 47, 179, 0.5);
        transform: scale(1.1);
      }
      
      .dm-message.self-destruct {
        position: relative;
      }
      
      .dm-message.self-destruct .dm-message-content {
        border: 2px solid rgba(255, 47, 179, 0.5);
        background: rgba(255, 47, 179, 0.15);
      }
      
      .dm-message.self-destruct::after {
        content: '💣';
        position: absolute;
        top: -5px;
        right: -5px;
        font-size: 0.8rem;
        animation: pulse 1s infinite;
      }
      
      .dm-message-timer {
        color: #ff2fb3;
        font-size: 0.7rem;
        font-weight: bold;
        margin-top: 5px;
      }
      
      .dm-message-actions {
        display: flex;
        gap: 5px;
        margin-top: 5px;
        opacity: 0;
        transition: opacity 0.3s ease;
      }
      
      .dm-message:hover .dm-message-actions {
        opacity: 1;
      }
      
      .dm-message-action-btn {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 6px;
        padding: 4px 8px;
        color: #fff;
        font-size: 0.75rem;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .dm-message-action-btn:hover {
        background: rgba(255, 47, 179, 0.3);
        border-color: rgba(255, 47, 179, 0.5);
      }
      
      .dm-message-action-btn.delete {
        color: #ff2f6d;
      }
      
      .dm-message-action-btn.delete:hover {
        background: rgba(255, 47, 109, 0.3);
        border-color: rgba(255, 47, 109, 0.5);
      }
      
      .dm-message-edit-input {
        width: 100%;
        padding: 8px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 47, 179, 0.5);
        border-radius: 8px;
        color: #fff;
        font-size: 0.9rem;
        outline: none;
        margin-top: 5px;
      }
      
      .dm-message-edit-input:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 10px rgba(255, 47, 179, 0.3);
      }
      
      .dm-message-edit-actions {
        display: flex;
        gap: 5px;
        margin-top: 5px;
      }
      
      .dm-message-edit-btn {
        padding: 4px 12px;
        border-radius: 6px;
        font-size: 0.75rem;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .dm-message-edit-btn.save {
        background: rgba(0, 230, 209, 0.3);
        border: 1px solid rgba(0, 230, 209, 0.5);
        color: #00e6d1;
      }
      
      .dm-message-edit-btn.save:hover {
        background: rgba(0, 230, 209, 0.5);
      }
      
      .dm-message-edit-btn.cancel {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #fff;
      }
      
      .dm-message-edit-btn.cancel:hover {
        background: rgba(255, 255, 255, 0.2);
      }
      
      .dm-message.glitch-effect {
        animation: messageGlitch 0.5s ease-in-out;
      }
      
      @keyframes messageGlitch {
        0% {
          transform: translate(0);
          filter: hue-rotate(0deg);
        }
        10% {
          transform: translate(-2px, 2px);
          filter: hue-rotate(90deg);
        }
        20% {
          transform: translate(2px, -2px);
          filter: hue-rotate(180deg);
        }
        30% {
          transform: translate(-2px, -2px);
          filter: hue-rotate(270deg);
        }
        40% {
          transform: translate(2px, 2px);
          filter: hue-rotate(360deg);
        }
        50% {
          transform: translate(-1px, 1px);
          filter: hue-rotate(180deg);
        }
        60% {
          transform: translate(1px, -1px);
          filter: hue-rotate(90deg);
        }
        70% {
          transform: translate(-1px, -1px);
          filter: hue-rotate(270deg);
        }
        80% {
          transform: translate(1px, 1px);
          filter: hue-rotate(0deg);
        }
        90% {
          transform: translate(0, 0);
          filter: hue-rotate(180deg);
        }
        100% {
          transform: translate(0);
          filter: hue-rotate(0deg);
        }
      }
      
      .dm-chat-input-container {
        display: flex;
        gap: 10px;
        padding: 10px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 0 0 15px 15px;
        align-items: center;
        flex-wrap: nowrap;
        position: relative;
      }
      
      .dm-chat-input {
        flex: 1;
        min-width: 150px;
        order: 2;
      }
      
      .dm-media-btn {
        order: 1;
      }
      
      .dm-input-options {
        order: 2;
        display: flex;
        align-items: center;
      }
      
      .dm-send-btn {
        order: 4;
      }
      
      .dm-self-destruct-toggle {
        display: flex;
        align-items: center;
        cursor: pointer;
        padding: 8px;
        border-radius: 8px;
        transition: all 0.3s ease;
      }
      
      .dm-self-destruct-toggle:hover {
        background: rgba(255, 47, 179, 0.2);
      }
      
      .dm-self-destruct-toggle input[type="checkbox"] {
        display: none;
      }
      
      .dm-self-destruct-toggle span {
        font-size: 1.3rem;
        filter: grayscale(100%);
        opacity: 0.5;
        transition: all 0.3s ease;
      }
      
      .dm-self-destruct-toggle input[type="checkbox"]:checked + span {
        filter: grayscale(0%);
        opacity: 1;
        animation: pulse 1s infinite;
      }
      
      .dm-chat-input {
        flex: 1;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        outline: none;
      }
      
      .dm-chat-input:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
      }
      
      .dm-send-btn {
        padding: 12px 24px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        border: none;
        border-radius: 10px;
        color: #fff;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.4);
        transition: all 0.3s ease;
      }
      
      .dm-send-btn:hover {
        box-shadow: 0 0 30px rgba(255, 47, 179, 0.6);
        transform: translateY(-2px);
      }
      
      .dm-chat-messages::-webkit-scrollbar,
      .dm-conversations-list::-webkit-scrollbar {
        width: 6px;
      }
      
      .dm-chat-messages::-webkit-scrollbar-track,
      .dm-conversations-list::-webkit-scrollbar-track {
        background: rgba(255, 255, 255, 0.05);
        border-radius: 10px;
      }
      
      .dm-chat-messages::-webkit-scrollbar-thumb,
      .dm-conversations-list::-webkit-scrollbar-thumb {
        background: rgba(255, 47, 179, 0.5);
        border-radius: 10px;
      }
      
      /* Groups Styles */
      .dm-header-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
        width: 100%;
        gap: 15px;
      }
      
      .dm-header-actions .section-title {
        margin-bottom: 0;
        flex: 1;
      }
      
      .create-group-btn {
        padding: 10px 20px;
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        border: none;
        border-radius: 10px;
        color: #fff;
        font-weight: bold;
        cursor: pointer;
        font-size: 0.9rem;
        transition: all 0.3s ease;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
        white-space: nowrap;
        flex-shrink: 0;
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
        position: relative;
        z-index: 10;
      }
      
      .create-group-btn:hover {
        box-shadow: 0 0 25px rgba(255, 47, 179, 0.5);
        transform: translateY(-2px);
      }
      
      #createGroupBtn {
        display: block !important;
        visibility: visible !important;
      }
      
      .dm-conversation-item.group {
        border-left: 3px solid #00e6d1;
      }
      
      .group-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 8px;
        font-size: 0.7rem;
        font-weight: 600;
        margin-left: 8px;
      }
      
      .group-badge.public {
        background: rgba(0, 230, 209, 0.2);
        border: 1px solid #00e6d1;
        color: #00e6d1;
      }
      
      .group-badge.private {
        background: rgba(255, 47, 179, 0.2);
        border: 1px solid #ff2fb3;
        color: #ff2fb3;
      }
      
      .group-members-count {
        color: rgba(255, 255, 255, 0.5);
        font-size: 0.75rem;
        margin-left: 8px;
      }
      
      /* Create Group Modal */
      .create-group-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        backdrop-filter: blur(10px);
        z-index: 10001;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: fadeIn 0.3s ease;
      }
      
      .create-group-modal-content {
        background: linear-gradient(135deg, rgba(20, 20, 40, 0.95), rgba(10, 10, 30, 0.95));
        border: 2px solid rgba(255, 47, 179, 0.5);
        border-radius: 20px;
        padding: 30px;
        max-width: 600px;
        width: 100%;
        max-height: 90vh;
        overflow-y: auto;
        position: relative;
        box-shadow: 0 0 50px rgba(255, 47, 179, 0.3);
      }
      
      .create-group-modal-close {
        position: absolute;
        top: 15px;
        right: 15px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        width: 35px;
        height: 35px;
        color: #fff;
        font-size: 1.5rem;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
      }
      
      .create-group-modal-close:hover {
        background: rgba(255, 47, 179, 0.3);
        border-color: #ff2fb3;
        transform: rotate(90deg);
      }
      
      .create-group-modal-title {
        color: #ff2fb3;
        font-size: 1.8rem;
        margin-bottom: 25px;
        text-align: center;
        text-shadow: 0 0 15px rgba(255, 47, 179, 0.5);
      }
      
      .create-group-field {
        margin-bottom: 20px;
      }
      
      .create-group-field label {
        display: block;
        color: #fff;
        margin-bottom: 8px;
        font-size: 0.95rem;
        font-weight: 600;
      }
      
      .create-group-field label .required {
        color: #ff2f6d;
      }
      
      .create-group-field input[type="text"],
      .create-group-field textarea {
        width: 100%;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 10px;
        color: #fff;
        font-size: 0.95rem;
        outline: none;
        transition: all 0.3s ease;
      }
      
      .create-group-field input:focus,
      .create-group-field textarea:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
      }
      
      .create-group-field textarea {
        min-height: 80px;
        resize: vertical;
      }
      
      .create-group-type-select {
        display: flex;
        gap: 15px;
        margin-top: 10px;
      }
      
      .create-group-type-option {
        flex: 1;
        padding: 15px;
        background: rgba(255, 255, 255, 0.05);
        border: 2px solid rgba(255, 255, 255, 0.2);
        border-radius: 12px;
        cursor: pointer;
        transition: all 0.3s ease;
        text-align: center;
      }
      
      .create-group-type-option:hover {
        background: rgba(255, 47, 179, 0.1);
        border-color: rgba(255, 47, 179, 0.4);
      }
      
      .create-group-type-option.selected {
        background: linear-gradient(135deg, rgba(255, 47, 179, 0.3), rgba(0, 230, 209, 0.2));
        border-color: #ff2fb3;
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.4);
      }
      
      .create-group-type-option input[type="radio"] {
        display: none;
      }
      
      .create-group-type-icon {
        font-size: 2rem;
        margin-bottom: 8px;
      }
      
      .create-group-type-name {
        color: #fff;
        font-weight: 600;
        font-size: 0.9rem;
      }
      
      .create-group-type-desc {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.75rem;
        margin-top: 5px;
      }
      
      .create-group-photo-preview {
        width: 100px;
        height: 100px;
        border-radius: 50%;
        object-fit: cover;
        margin-top: 10px;
        border: 2px solid rgba(255, 47, 179, 0.3);
      }
      
      .create-group-members-list {
        max-height: 200px;
        overflow-y: auto;
        margin-top: 10px;
        padding: 10px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .create-group-member-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px;
        margin-bottom: 5px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .create-group-member-item:hover {
        background: rgba(255, 47, 179, 0.1);
      }
      
      .create-group-member-item.selected {
        background: rgba(0, 230, 209, 0.2);
        border: 1px solid #00e6d1;
      }
      
      .create-group-member-item input[type="checkbox"] {
        width: auto;
      }
      
      .create-group-actions {
        display: flex;
        gap: 15px;
        margin-top: 25px;
        padding-top: 20px;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .create-group-btn-primary,
      .create-group-btn-secondary {
        flex: 1;
        padding: 12px 24px;
        border: none;
        border-radius: 10px;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 1rem;
      }
      
      .create-group-btn-primary {
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        color: #fff;
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.4);
      }
      
      .create-group-btn-primary:hover {
        box-shadow: 0 0 30px rgba(255, 47, 179, 0.6);
        transform: translateY(-2px);
      }
      
      .create-group-btn-secondary {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #fff;
      }
      
      .create-group-btn-secondary:hover {
        background: rgba(255, 255, 255, 0.2);
      }
      
      /* Group Info Modal */
      .group-info-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        backdrop-filter: blur(10px);
        z-index: 10002;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: fadeIn 0.3s ease;
      }
      
      .group-info-modal-content {
        background: linear-gradient(135deg, rgba(20, 20, 40, 0.95), rgba(10, 10, 30, 0.95));
        border: 2px solid rgba(255, 47, 179, 0.5);
        border-radius: 20px;
        padding: 30px;
        max-width: 600px;
        width: 100%;
        max-height: 90vh;
        overflow-y: auto;
        position: relative;
        box-shadow: 0 0 50px rgba(255, 47, 179, 0.3);
      }
      
      .group-info-header {
        text-align: center;
        margin-bottom: 25px;
      }
      
      .group-info-avatar {
        width: 100px;
        height: 100px;
        border-radius: 50%;
        margin: 0 auto 15px;
        border: 3px solid rgba(255, 47, 179, 0.3);
        object-fit: cover;
      }
      
      .group-info-name {
        color: #ff2fb3;
        font-size: 1.5rem;
        margin-bottom: 8px;
      }
      
      .group-info-username {
        color: rgba(0, 230, 209, 0.8);
        font-size: 0.9rem;
        margin-bottom: 15px;
      }
      
      .group-info-section {
        margin-bottom: 20px;
        padding: 15px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .group-info-section-title {
        color: #00e6d1;
        font-size: 1.1rem;
        margin-bottom: 12px;
        font-weight: 600;
      }
      
      .group-info-members-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      
      .group-info-member-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 8px;
      }
      
      .group-info-member-role {
        margin-left: auto;
        padding: 4px 10px;
        border-radius: 8px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      
      .group-info-member-role.owner {
        background: rgba(255, 215, 0, 0.2);
        border: 1px solid #ffd700;
        color: #ffd700;
      }
      
      .group-info-member-role.admin {
        background: rgba(0, 230, 209, 0.2);
        border: 1px solid #00e6d1;
        color: #00e6d1;
      }
      
      .group-info-member-role.member {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: rgba(255, 255, 255, 0.7);
      }
      
      .group-info-actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 20px;
      }
      
      .group-info-action-btn {
        padding: 12px;
        border: none;
        border-radius: 10px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .group-info-action-btn.primary {
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        color: #fff;
      }
      
      .group-info-action-btn.secondary {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #fff;
      }
      
      .group-info-action-btn.danger {
        background: rgba(255, 47, 109, 0.2);
        border: 1px solid rgba(255, 47, 109, 0.5);
        color: #ff2f6d;
      }
      
      .group-info-action-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 5px 15px rgba(255, 47, 179, 0.3);
      }
      
      /* DM Settings Modal */
      .dm-settings-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        backdrop-filter: blur(10px);
        z-index: 1001;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: fadeIn 0.3s ease;
      }
      
      .dm-settings-modal-content {
        background: rgba(255, 255, 255, 0.05);
        backdrop-filter: blur(20px);
        border: 1px solid rgba(255, 47, 179, 0.3);
        border-radius: 20px;
        padding: 30px;
        max-width: 400px;
        width: 100%;
        position: relative;
        animation: slideUp 0.3s ease;
      }
      
      .dm-settings-close {
        position: absolute;
        top: 15px;
        right: 15px;
        background: rgba(255, 47, 109, 0.2);
        border: 1px solid rgba(255, 47, 109, 0.5);
        border-radius: 50%;
        width: 35px;
        height: 35px;
        color: #ff2f6d;
        font-size: 1.2rem;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
      }
      
      .dm-settings-close:hover {
        background: rgba(255, 47, 109, 0.3);
        transform: scale(1.1);
      }
      
      .dm-settings-title {
        color: #ff2fb3;
        font-size: 1.5rem;
        margin-bottom: 20px;
        text-shadow: 0 0 10px #ff2fb3;
      }
      
      .dm-settings-option {
        margin-bottom: 20px;
        padding: 15px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
      }
      
      .dm-settings-option-label {
        display: flex;
        justify-content: space-between;
        align-items: center;
        color: #fff;
        margin-bottom: 10px;
        font-weight: bold;
      }
      
      .dm-settings-toggle {
        position: relative;
        width: 50px;
        height: 26px;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 13px;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .dm-settings-toggle.active {
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
      }
      
      .dm-settings-toggle::after {
        content: '';
        position: absolute;
        top: 3px;
        left: 3px;
        width: 20px;
        height: 20px;
        background: #fff;
        border-radius: 50%;
        transition: all 0.3s ease;
      }
      
      .dm-settings-toggle.active::after {
        left: 27px;
      }
      
      .dm-settings-input {
        width: 100%;
        padding: 10px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        color: #fff;
        outline: none;
        margin-top: 10px;
      }
      
      .dm-settings-input:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.3);
      }
      
      .dm-settings-hint {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.85rem;
        margin-top: 5px;
      }
      
      /* Grade Progress Modal */
      .grade-progress-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        backdrop-filter: blur(10px);
        z-index: 2000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: fadeIn 0.3s ease;
      }
      
      .grade-progress-modal-content {
        background: linear-gradient(135deg, rgba(24, 0, 51, 0.95), rgba(7, 1, 10, 0.95));
        border: 2px solid rgba(172, 107, 255, 0.3);
        border-radius: 20px;
        padding: 30px;
        max-width: 500px;
        width: 100%;
        position: relative;
        box-shadow: 0 0 50px rgba(172, 107, 255, 0.3);
      }
      
      .grade-progress-modal-close {
        position: absolute;
        top: 15px;
        right: 15px;
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: #fff;
        font-size: 1.5rem;
        width: 35px;
        height: 35px;
        border-radius: 50%;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .grade-progress-modal-close:hover {
        background: rgba(255, 47, 109, 0.5);
        transform: rotate(90deg);
      }
      
      .grade-progress-modal-title {
        color: #fff;
        font-size: 1.5rem;
        margin-bottom: 25px;
        text-align: center;
        text-shadow: 0 0 15px rgba(172, 107, 255, 0.5);
      }
      
      .grade-progress-modal-info {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      
      .grade-progress-modal-current {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .grade-progress-modal-label {
        color: rgba(255, 255, 255, 0.7);
        font-size: 0.9rem;
      }
      
      .grade-progress-modal-value {
        color: #ac6bff;
        font-size: 1.2rem;
        font-weight: bold;
        text-shadow: 0 0 10px rgba(172, 107, 255, 0.5);
      }
      
      .grade-progress-modal-container {
        margin-top: 10px;
      }
      
      .grade-progress-modal-bar {
        width: 100%;
        height: 30px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        overflow: hidden;
        margin-bottom: 10px;
        position: relative;
      }
      
      .grade-progress-modal-fill {
        height: 100%;
        background: linear-gradient(90deg, #ac6bff, #3ad7ff);
        border-radius: 15px;
        transition: width 0.5s ease;
        box-shadow: 0 0 20px rgba(172, 107, 255, 0.6);
      }
      
      .grade-progress-modal-text {
        display: flex;
        justify-content: space-between;
        color: rgba(255, 255, 255, 0.8);
        font-size: 0.9rem;
      }
      
      .grade-progress-modal-next {
        color: rgba(172, 107, 255, 0.8);
      }
      
      /* Modal Scala Gradi */
      .grade-ladder-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.85);
        backdrop-filter: blur(10px);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
        animation: fadeInSmooth 0.3s ease;
      }
      
      .grade-ladder-modal-content {
        background: linear-gradient(135deg, rgba(20, 20, 40, 0.95), rgba(10, 10, 30, 0.95));
        border: 2px solid rgba(255, 47, 179, 0.5);
        border-radius: 20px;
        padding: 30px;
        max-width: 600px;
        width: 90%;
        max-height: 80vh;
        overflow-y: auto;
        position: relative;
        box-shadow: 0 0 40px rgba(255, 47, 179, 0.3), inset 0 0 20px rgba(0, 230, 209, 0.1);
        animation: modalPop 0.3s ease;
      }
      
      .grade-ladder-modal-close {
        position: absolute;
        top: 15px;
        right: 15px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        width: 35px;
        height: 35px;
        color: #fff;
        font-size: 24px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
      }
      
      .grade-ladder-modal-close:hover {
        background: rgba(255, 47, 179, 0.3);
        border-color: #ff2fb3;
        transform: rotate(90deg);
      }
      
      .grade-ladder-modal-title {
        color: #ff2fb3;
        text-align: center;
        margin-bottom: 20px;
        font-size: 1.8rem;
        text-shadow: 0 0 15px rgba(255, 47, 179, 0.5);
      }
      
      .grade-ladder-modal-info {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        padding: 15px;
        margin-bottom: 20px;
        text-align: center;
      }
      
      .grade-ladder-modal-current,
      .grade-ladder-modal-progress {
        color: #fff;
        margin: 8px 0;
        font-size: 1rem;
      }
      
      .grade-ladder-modal-current span,
      .grade-ladder-modal-progress span {
        color: #00e6d1;
        font-weight: bold;
        text-shadow: 0 0 10px rgba(0, 230, 209, 0.5);
      }
      
      #gradeLadderModalList {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      
      /* POST WIZARD MODAL */
      .post-wizard-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        backdrop-filter: blur(10px);
        z-index: 10000;
        display: flex;
        justify-content: center;
        align-items: center;
        animation: fadeInSmooth 0.3s ease;
      }
      
      .post-wizard-content {
        background: linear-gradient(135deg, rgba(20, 20, 40, 0.95), rgba(10, 10, 30, 0.95));
        border: 2px solid rgba(255, 47, 179, 0.5);
        border-radius: 20px;
        padding: 30px;
        max-width: 700px;
        width: 90%;
        max-height: 90vh;
        overflow-y: auto;
        position: relative;
        box-shadow: 0 0 40px rgba(255, 47, 179, 0.3);
        animation: modalPop 0.3s ease;
      }
      
      .post-wizard-close {
        position: absolute;
        top: 15px;
        right: 15px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        width: 35px;
        height: 35px;
        color: #fff;
        font-size: 24px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
      }
      
      .post-wizard-close:hover {
        background: rgba(255, 47, 179, 0.3);
        border-color: #ff2fb3;
        transform: rotate(90deg);
      }
      
      .post-wizard-header {
        margin-bottom: 25px;
      }
      
      .post-wizard-title {
        color: #ff2fb3;
        text-align: center;
        margin-bottom: 20px;
        font-size: 1.8rem;
        text-shadow: 0 0 15px rgba(255, 47, 179, 0.5);
      }
      
      .post-wizard-steps {
        display: flex;
        justify-content: center;
        gap: 15px;
        margin-bottom: 20px;
      }
      
      .post-wizard-step {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.1);
        border: 2px solid rgba(255, 255, 255, 0.3);
        color: rgba(255, 255, 255, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 1.1rem;
        transition: all 0.3s ease;
      }
      
      .post-wizard-step.active {
        background: linear-gradient(135deg, #ff2fb3, #00e6d1);
        border-color: #ff2fb3;
        color: #fff;
        box-shadow: 0 0 15px rgba(255, 47, 179, 0.5);
      }
      
      .post-wizard-step-content {
        min-height: 400px;
      }
      
      .post-wizard-step-title {
        color: #fff;
        font-size: 1.3rem;
        margin-bottom: 20px;
        text-align: center;
      }
      
      .post-type-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 15px;
      }
      
      .post-type-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 2px solid rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        cursor: pointer;
        transition: all 0.3s ease;
        color: #fff;
      }
      
      .post-type-btn:hover {
        background: rgba(255, 47, 179, 0.1);
        border-color: rgba(255, 47, 179, 0.5);
        transform: translateY(-3px);
        box-shadow: 0 5px 20px rgba(255, 47, 179, 0.3);
      }
      
      .post-type-btn.selected {
        background: rgba(255, 47, 179, 0.2);
        border-color: #ff2fb3;
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.4);
      }
      
      .post-type-icon {
        font-size: 2.5rem;
      }
      
      .post-type-name {
        font-size: 0.95rem;
        font-weight: 600;
        text-align: center;
      }
      
      .wizard-field {
        margin-bottom: 15px;
      }
      
      .wizard-field label {
        display: block;
        color: rgba(255, 255, 255, 0.8);
        margin-bottom: 8px;
        font-size: 0.9rem;
        font-weight: 600;
      }
      
      .wizard-field label .required {
        color: #ff2f6d;
        margin-left: 3px;
      }
      
      .wizard-field input[type="text"],
      .wizard-field input[type="number"],
      .wizard-field textarea,
      .wizard-field select {
        width: 100%;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #fff;
        font-size: 0.9rem;
        outline: none;
        font-family: inherit;
      }
      
      .wizard-field input:focus,
      .wizard-field textarea:focus,
      .wizard-field select:focus {
        border-color: #ff2fb3;
        box-shadow: 0 0 10px rgba(255, 47, 179, 0.3);
      }
      
      .wizard-field textarea {
        resize: vertical;
        min-height: 100px;
      }
      
      .wizard-field input[type="file"] {
        display: none;
      }
      
      .wizard-file-label {
        display: inline-block;
        padding: 10px 20px;
        background: rgba(255, 47, 179, 0.2);
        border: 1px solid rgba(255, 47, 179, 0.4);
        border-radius: 10px;
        color: #ff2fb3;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 0.9rem;
      }
      
      .wizard-file-label:hover {
        background: rgba(255, 47, 179, 0.3);
        border-color: #ff2fb3;
      }
      
      .wizard-file-preview {
        margin-top: 10px;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      
      .wizard-file-preview img,
      .wizard-file-preview video {
        max-width: 100px;
        max-height: 100px;
        border-radius: 8px;
        object-fit: cover;
      }
      
      .wizard-file-preview video {
        object-fit: contain;
      }
      
      .wizard-radio-group {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      
      .wizard-radio-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        cursor: pointer;
        transition: all 0.3s ease;
      }
      
      .wizard-radio-item:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 47, 179, 0.3);
      }
      
      .wizard-radio-item input[type="radio"] {
        width: auto;
        margin: 0;
      }
      
      .wizard-checkbox-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      
      .wizard-checkbox-item {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .wizard-checkbox-item input[type="checkbox"] {
        width: auto;
      }
      
      .wizard-preview {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 15px;
        padding: 20px;
        margin-bottom: 20px;
      }
      
      .wizard-preview-badge {
        display: inline-block;
        padding: 6px 12px;
        border-radius: 20px;
        font-size: 0.8rem;
        font-weight: bold;
        margin-bottom: 15px;
      }
      
      .wizard-preview-badge.material {
        background: rgba(0, 230, 209, 0.2);
        border: 1px solid #00e6d1;
        color: #00e6d1;
      }
      
      .wizard-preview-badge.scam {
        background: rgba(255, 47, 109, 0.3);
        border: 1px solid #ff2f6d;
        color: #ff2f6d;
      }
      
      .wizard-preview-badge.guide {
        background: rgba(172, 107, 255, 0.2);
        border: 1px solid #ac6bff;
        color: #ac6bff;
      }
      
      .wizard-preview-badge.support {
        background: rgba(58, 215, 255, 0.2);
        border: 1px solid #3ad7ff;
        color: #3ad7ff;
      }
      
      .wizard-preview-badge.discussion {
        background: rgba(255, 47, 179, 0.2);
        border: 1px solid #ff2fb3;
        color: #ff2fb3;
      }
      
      .wizard-preview-content {
        color: #fff;
        line-height: 1.6;
      }
      
      .wizard-preview-field {
        margin-bottom: 12px;
      }
      
      .wizard-preview-label {
        color: rgba(255, 255, 255, 0.6);
        font-size: 0.85rem;
        margin-bottom: 4px;
      }
      
      .wizard-preview-value {
        color: #fff;
        font-size: 0.95rem;
      }
      
      .wizard-preview-images {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 10px;
      }
      
      .wizard-preview-images img,
      .wizard-preview-images video {
        max-width: 150px;
        max-height: 150px;
        border-radius: 8px;
        object-fit: cover;
      }
      
      .wizard-preview-images video {
        object-fit: contain;
      }
      
      .wizard-guidelines {
        margin-top: 20px;
        padding: 15px;
        background: rgba(255, 47, 179, 0.1);
        border: 1px solid rgba(255, 47, 179, 0.3);
        border-radius: 10px;
      }
      
      .wizard-guidelines-checkbox {
        display: flex;
        align-items: center;
        gap: 10px;
        color: #fff;
        cursor: pointer;
      }
      
      .wizard-guidelines-checkbox input[type="checkbox"] {
        width: auto;
      }
      
      .post-wizard-actions {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        margin-top: 25px;
        padding-top: 20px;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .post-wizard-btn {
        padding: 12px 24px;
        border: none;
        border-radius: 10px;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 1rem;
      }
      
      .post-wizard-btn-primary {
        background: linear-gradient(90deg, #ff2fb3, #00e6d1);
        color: #fff;
        box-shadow: 0 0 20px rgba(255, 47, 179, 0.4);
      }
      
      .post-wizard-btn-primary:hover:not(:disabled) {
        box-shadow: 0 0 30px rgba(255, 47, 179, 0.6);
        transform: translateY(-2px);
      }
      
      .post-wizard-btn-primary:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      
      .post-wizard-btn-secondary {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #fff;
      }
      
      .post-wizard-btn-secondary:hover {
        background: rgba(255, 255, 255, 0.2);
      }
      
      @media (max-width: 768px) {
        .post-type-grid {
          grid-template-columns: 1fr;
        }
        
        .post-wizard-content {
          width: 95%;
          padding: 20px;
        }
      }
    `;
    document.head.appendChild(appStyle);
    
    // Ricrea tiles per lo sfondo app
    const appTilesContainer = document.querySelector('.tiles-container');
    if (appTilesContainer) {
      const appCols = Math.floor(window.innerWidth / 25);
      const appRows = Math.floor(window.innerHeight / 25);
      
      for (let r = 0; r < appRows; r++) {
        for (let c = 0; c < appCols; c++) {
          const tile = document.createElement('div');
          tile.classList.add('tile');
          appTilesContainer.appendChild(tile);
        }
      }
      
      // Continua l'effetto glitch
      setInterval(() => {
        const tiles = appTilesContainer.querySelectorAll('.tile');
        if (tiles.length > 0) {
          const tile = tiles[Math.floor(Math.random() * tiles.length)];
          const color = colors[Math.floor(Math.random() * colors.length)];
          tile.style.background = color;
          setTimeout(() => tile.style.background = 'transparent', 200 + Math.random() * 300);
        }
      }, 50);
    }
    
    // Navigation
    const navBtns = document.querySelectorAll('.nav-btn');
    navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        
        // Update nav buttons
        navBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
          content.classList.remove('active');
        });
        document.getElementById(`tab-${tab}`).classList.add('active');
        
        // Aggiorna statistiche home quando si passa alla tab home
        if (tab === 'home') {
          setTimeout(() => {
            // Carica sempre i dati più recenti
            const currentUser = getCurrentUser();
            if (currentUser) {
              updateHomeStats(currentUser);
            } else {
              // Se non c'è currentUser, prova a recuperarlo da localStorage
              updateHomeStats(null);
            }
          }, 150);
        }
        
        // Carica gruppi e conversazioni DM quando si passa alla tab DM
        if (tab === 'dm') {
          setTimeout(() => {
            const currentUser = getCurrentUser();
            if (currentUser) {
              loadDMConversations(currentUser.username);
              loadGroups(currentUser.username);
            }
          }, 150);
        }
        
        // Carica vendor quando si passa alla tab vendor
        if (tab === 'vendor') {
          setTimeout(() => {
            loadVendors();
          }, 150);
        }
      });
    });
    
    // Funzione per aggiornare il banner dello stato utente nella community
    function updateCommunityUserStatus(user) {
      if (!user) {
        user = getCurrentUser();
        if (!user) return;
      }
      
      // Carica sempre i dati più recenti da localStorage
      let currentUserData = null;
      if (user.username === 'admin') {
        currentUserData = AppUtils.getStorage('admin_profile');
        if (currentUserData) {
          if (!currentUserData.username) {
            currentUserData.username = 'admin';
          }
        }
      } else {
        const users = AppUtils.getStorage('users', []);
        currentUserData = users.find(u => u.username === user.username);
      }
      
      // Usa i dati più recenti se disponibili, altrimenti usa quelli passati
      const userData = currentUserData || user;
      
      const communityUserGrade = document.getElementById('communityUserGrade');
      const communityUserStaffRole = document.getElementById('communityUserStaffRole');
      
      if (communityUserGrade) {
        communityUserGrade.textContent = formatGrade(userData.grade || 1);
      }
      
      if (communityUserStaffRole) {
        communityUserStaffRole.textContent = formatStaffRole(userData.staffRole || 0);
      }
    }
    
    // Funzione per formattare il testo del post (markdown -> HTML)
    function formatPostText(text) {
      if (!text) return '';
      
      // Escape HTML per sicurezza
      let formatted = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      
      // Converti markdown bold **testo** in <strong>
      formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      
      // Converti line breaks in <br>
      formatted = formatted.replace(/\n/g, '<br>');
      
      return formatted;
    }
    
    // Community functionality
    async function loadCommunityFeed() {
      const feed = document.getElementById('communityFeed');
      if (!feed) return;
      
      let messages = [];
      let localMessages = AppUtils.getStorage('messages', []);
      
      // Prova a caricare da API se disponibile
      if (window.API && window.API.isEnabled && window.API.isEnabled()) {
        try {
          const apiMessages = await window.API.getMessages(100, 0);
          if (apiMessages && apiMessages.length > 0) {
            // Converti formato API a formato frontend
            const apiMessagesFormatted = apiMessages.map(msg => ({
              id: msg.id,
              user: msg.author,
              text: msg.text,
              time: msg.timestamp,
              media: msg.media || [],
              isPost: msg.isPost || false,
              postType: msg.postType || null,
              postData: msg.postData || null,
              reactions: msg.reactions || [],
              comments: msg.comments || []
            }));
            
            // Unisci messaggi API e localStorage (priorità ad API)
            const messageMap = new Map();
            
            // Aggiungi prima i messaggi locali
            localMessages.forEach(msg => {
              const msgId = msg.id || `${msg.time}_${msg.user}`;
              messageMap.set(msgId, msg);
            });
            
            // Sovrascrivi con messaggi API (hanno priorità)
            apiMessagesFormatted.forEach(msg => {
              const msgId = msg.id || `${msg.time}_${msg.user}`;
              messageMap.set(msgId, msg);
            });
            
            messages = Array.from(messageMap.values());
          } else {
            // Se API non ha messaggi, usa localStorage
            messages = localMessages;
          }
        } catch (error) {
          AppUtils.error('Errore caricamento messaggi da API', error);
          // Fallback a localStorage
          messages = localMessages;
        }
      } else {
        // Fallback a localStorage
        messages = localMessages;
      }
      
      // Rimuovi duplicati basati sull'ID (mantieni solo l'ultimo)
      const uniqueMessages = [];
      const seenIds = new Set();
      for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        const msgId = msg.id || `${msg.time}_${msg.user}`;
        if (!seenIds.has(msgId)) {
          seenIds.add(msgId);
          uniqueMessages.unshift(msg);
        }
      }
      
      // Salva messaggi senza duplicati (solo se non da API)
      if (!window.API || !window.API.isEnabled || !window.API.isEnabled()) {
        if (uniqueMessages.length !== messages.length) {
          AppUtils.setStorage('messages', uniqueMessages);
        }
      }
      
      // Mostra gli ultimi 50 messaggi, dal più recente al più vecchio
      const recentMessages = uniqueMessages.slice(-50).reverse();
      
      feed.innerHTML = '';
      if (recentMessages.length === 0) {
        feed.innerHTML = '<p class="search-placeholder">Nessun messaggio nella community. Inizia a chattare!</p>';
        return;
      }
      
      recentMessages.forEach(msg => {
        const feedItem = document.createElement('div');
        // Aggiungi classe "post" se è un post
        feedItem.className = msg.isPost ? 'feed-item post' : 'feed-item';
        const userAvatar = getUserAvatarForMessage(msg.user);
        const displayName = getDisplayNameFromUsername(msg.user);
        const staffRoleId = getStaffRoleFromUsername(msg.user);
        const staffRoleName = formatStaffRole(staffRoleId);
        const grade = getGradeFromUsername(msg.user);
        const gradeName = formatGrade(grade);
        const staffRoleBadge = staffRoleId > 0 ? `<span class="feed-staff-role-badge" data-staff-role="${staffRoleId}">${staffRoleName}</span>` : '';
        const gradeBadge = `<span class="feed-grade-badge" data-grade="${grade}" data-username="${msg.user}" title="Clicca per vedere il progresso">${gradeName}</span>`;
        
        // Assicurati che il messaggio abbia un ID (per messaggi vecchi)
        if (!msg.id) {
          msg.id = `msg_${msg.time || Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
        
        // Carica reactions per questo messaggio
        let messageReactions = {};
        let reactionCount = 0;
        const currentUser = getCurrentUser();
        let hasReacted = false;
        
        // Se il messaggio ha reactions dall'API, usale
        if (msg.reactions && Array.isArray(msg.reactions)) {
          messageReactions = {};
          msg.reactions.forEach(r => {
            if (!messageReactions[r.emoji]) messageReactions[r.emoji] = [];
            messageReactions[r.emoji].push(r.user);
            if (currentUser && r.user === currentUser.username) hasReacted = true;
          });
          reactionCount = msg.reactions.length;
        } else {
          // Fallback a localStorage
          const reactions = AppUtils.getStorage('message_reactions', {});
          messageReactions = reactions[msg.id] || {};
          reactionCount = Object.keys(messageReactions).length;
          hasReacted = currentUser && messageReactions[currentUser.username];
        }
        
        // HTML per media (immagini e video) se presenti
        let mediaHtml = '';
        if (msg.media && Array.isArray(msg.media) && msg.media.length > 0) {
          // Usa array media strutturato
          mediaHtml = '<div class="feed-media-container">';
          msg.media.forEach((media, index) => {
            if (media && media.data) {
              if (media.type === 'image') {
                mediaHtml += `<div class="feed-image"><img src="${media.data}" alt="Immagine post ${index + 1}" onclick="window.open('${media.data}', '_blank')"></div>`;
              } else if (media.type === 'video') {
                mediaHtml += `<div class="feed-video"><video src="${media.data}" controls style="max-width: 100%; max-height: 300px; border-radius: 8px;"></video></div>`;
              }
            }
          });
          mediaHtml += '</div>';
        } else if (msg.image) {
          // Retrocompatibilità: solo immagine singola
          mediaHtml = `<div class="feed-image"><img src="${msg.image}" alt="Immagine post" onclick="window.open('${msg.image}', '_blank')"></div>`;
        }
        
        // Badge tipo post
        const postTypeBadges = {
          'material': { text: 'NEW MATERIAL / REVIEW', class: 'feed-post-type-badge material' },
          'scam': { text: 'SCAM ALERT 🚨', class: 'feed-post-type-badge scam' },
          'guide': { text: 'GUIDA / TUTORIAL', class: 'feed-post-type-badge guide' },
          'support': { text: 'RICHIESTA SUPPORTO', class: 'feed-post-type-badge support' },
          'discussion': { text: 'DISCUSSIONE', class: 'feed-post-type-badge discussion' }
        };
        const postTypeBadge = msg.postType && postTypeBadges[msg.postType] 
          ? `<span class="${postTypeBadges[msg.postType].class}">${postTypeBadges[msg.postType].text}</span>` 
          : '';
        
        // Pulsante elimina solo per i propri messaggi/post
        const isOwnMessage = currentUser && msg.user === currentUser.username;
        const deleteTitle = msg.isPost ? 'Elimina post' : 'Elimina messaggio';
        const deleteBtnHtml = isOwnMessage ? `<button class="feed-delete-btn" data-message-id="${msg.id}" title="${deleteTitle}">🗑️</button>` : '';
        
        feedItem.innerHTML = `
          <div class="feed-avatar" style="cursor: pointer;" data-username="${msg.user}">${userAvatar}</div>
          <div class="feed-content">
            <div class="feed-author-container">
              <span class="feed-author" style="cursor: pointer;" data-username="${msg.user}">${displayName}</span>
              ${gradeBadge}
              ${staffRoleBadge}
              ${postTypeBadge}
            </div>
            ${msg.text ? `<div class="feed-text">${formatPostText(msg.text)}</div>` : ''}
            ${mediaHtml}
            <div class="feed-actions">
              <button class="feed-reaction-btn" data-message-id="${msg.id}" ${hasReacted ? 'data-reacted="true"' : ''}>
                ${hasReacted ? '❤️' : '🤍'} ${reactionCount > 0 ? reactionCount : ''}
              </button>
              ${deleteBtnHtml}
            </div>
            <div class="feed-comments-section" data-message-id="${msg.id}">
              ${getCommentsHTML(msg.id, msg)}
            </div>
            <div class="feed-comment-input-container" data-message-id="${msg.id}">
              <input type="text" class="feed-comment-input" placeholder="Scrivi un commento..." data-message-id="${msg.id}">
              <button class="feed-comment-btn" data-message-id="${msg.id}">Invia</button>
            </div>
            <div class="feed-time">${formatTime(msg.time || Date.now())}</div>
          </div>
        `;
        feed.appendChild(feedItem);
      });
      
      // Aggiungi event listener per aprire profili dal feed
      setTimeout(() => {
        const feedAuthors = feed.querySelectorAll('.feed-author[data-username], .feed-avatar[data-username]');
        feedAuthors.forEach(author => {
          author.addEventListener('click', () => {
            const username = author.getAttribute('data-username');
            if (username) {
              showUserProfile(username);
            }
          });
        });
        
        // Aggiungi event listener per i badge del grado
        const gradeBadges = feed.querySelectorAll('.feed-grade-badge[data-username]');
        gradeBadges.forEach(badge => {
          badge.addEventListener('click', (e) => {
            e.stopPropagation(); // Evita che si apra il profilo
            const username = badge.getAttribute('data-username');
            if (username) {
              showGradeProgress(username);
            }
          });
        });
        
        // Aggiungi event listener per i bottoni di reaction
        const reactionBtns = feed.querySelectorAll('.feed-reaction-btn');
        reactionBtns.forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation(); // Evita che si apra il profilo
            const messageId = btn.getAttribute('data-message-id');
            if (messageId) {
              handleReaction(messageId, btn);
            }
          });
        });
        
        // Aggiungi event listener per i bottoni di eliminazione
        const deleteBtns = feed.querySelectorAll('.feed-delete-btn');
        deleteBtns.forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation(); // Evita che si apra il profilo
            const messageId = btn.getAttribute('data-message-id');
            if (messageId) {
              deleteCommunityMessage(messageId);
            }
          });
        });
        
        // Aggiungi event listener per i bottoni di commento
        const commentBtns = feed.querySelectorAll('.feed-comment-btn');
        commentBtns.forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const messageId = btn.getAttribute('data-message-id');
            const input = feed.querySelector(`.feed-comment-input[data-message-id="${messageId}"]`);
            if (messageId && input) {
              handleComment(messageId, input);
            }
          });
        });
        
        // Aggiungi event listener per Enter nei campi commento
        const commentInputs = feed.querySelectorAll('.feed-comment-input');
        commentInputs.forEach(input => {
          input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
              e.stopPropagation();
              const messageId = input.getAttribute('data-message-id');
              if (messageId) {
                handleComment(messageId, input);
              }
            }
          });
        });
        
        // Aggiungi event listener per aprire profili dagli autori dei commenti
        const commentAuthors = feed.querySelectorAll('.feed-comment-author[data-username]');
        commentAuthors.forEach(author => {
          author.addEventListener('click', () => {
            const username = author.getAttribute('data-username');
            if (username) {
              showUserProfile(username);
            }
          });
        });
      }, 100);
      
      // Scroll automatico all'ultimo messaggio
      feed.scrollTop = 0;
    }
    
    // Funzione per ottenere l'HTML dei commenti di un messaggio
    function getCommentsHTML(messageId, messageData = null) {
      let messageComments = [];
      
      // Se il messaggio ha commenti dall'API, usali
      if (messageData && messageData.comments && Array.isArray(messageData.comments)) {
        messageComments = messageData.comments.map(c => ({
          id: c.id,
          user: c.author,
          text: c.text,
          time: c.timestamp
        }));
      } else {
        // Fallback a localStorage
        const comments = AppUtils.getStorage('message_comments', {});
        messageComments = comments[messageId] || [];
      }
      
      if (messageComments.length === 0) {
        return '';
      }
      
      let html = '<div class="feed-comments-list">';
      messageComments.forEach(comment => {
        const commentDisplayName = getDisplayNameFromUsername(comment.user);
        html += `
          <div class="feed-comment-item">
            <span class="feed-comment-author" data-username="${comment.user}" style="cursor: pointer;">${commentDisplayName}:</span>
            <span class="feed-comment-text">${comment.text}</span>
            <span class="feed-comment-time">${formatTime(comment.time)}</span>
          </div>
        `;
      });
      html += '</div>';
      
      return html;
    }
    
    // Funzione per gestire i commenti ai messaggi
    async function handleComment(messageId, input) {
      const currentUser = getCurrentUser();
      if (!currentUser) return;
      
      const text = input.value.trim();
      
      // Anti-spam: lunghezza minima 3 caratteri
      if (text.length < 3) {
        alert('Il commento deve contenere almeno 3 caratteri!');
        return;
      }
      
      // Anti-spam: lunghezza massima 500 caratteri
      if (text.length > 500) {
        alert('Il commento non può superare i 500 caratteri!');
        return;
      }
      
      // Prova a salvare tramite API se disponibile
      if (window.API && window.API.isEnabled && window.API.isEnabled()) {
        try {
          const result = await window.API.addComment(messageId, text);
          if (result && !result.useFallback) {
            // Commento salvato con successo tramite API
            // Pulisci l'input
            input.value = '';
            
            // Verifica se la quest "comment_post" può essere completata
            if (!currentUser.completedQuests || !currentUser.completedQuests.includes('comment_post')) {
              if (canCompleteQuest('comment_post', currentUser)) {
                completeQuest('comment_post', currentUser);
              }
            }
            
            // Ricarica il feed per mostrare il nuovo commento
            await loadCommunityFeed();
            return;
          }
        } catch (error) {
          AppUtils.error('Errore aggiunta commento tramite API', error);
          // Continua con fallback localStorage
        }
      }
      
      // Fallback a localStorage
      // Anti-spam: controlla se l'utente ha commentato troppo di recente (ultimi 5 secondi)
      const comments = AppUtils.getStorage('message_comments', {});
      const userComments = Object.values(comments).flat().filter(c => c.user === currentUser.username);
      if (userComments.length > 0) {
        const lastComment = userComments[userComments.length - 1];
        const timeSinceLastComment = Date.now() - lastComment.time;
        if (timeSinceLastComment < 5000) { // 5 secondi
          alert('Aspetta un momento prima di commentare di nuovo!');
          return;
        }
      }
      
      // Crea il commento
      const comment = {
        id: `comment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        user: currentUser.username,
        text: text,
        time: Date.now(),
        messageId: messageId
      };
      
      // Salva il commento
      if (!comments[messageId]) {
        comments[messageId] = [];
      }
      comments[messageId].push(comment);
      AppUtils.setStorage('message_comments', comments);
      
      // Pulisci l'input
      input.value = '';
      
      // Verifica se la quest "comment_post" può essere completata
      if (!currentUser.completedQuests || !currentUser.completedQuests.includes('comment_post')) {
        if (canCompleteQuest('comment_post', currentUser)) {
          completeQuest('comment_post', currentUser);
        }
      }
      
      // Ricarica il feed per mostrare il nuovo commento
      loadCommunityFeed();
    }
    
    // Funzione per gestire le reactions ai messaggi
    async function handleReaction(messageId, button) {
      const currentUser = getCurrentUser();
      if (!currentUser) return;
      
      // Prova a salvare tramite API se disponibile
      if (window.API && window.API.isEnabled && window.API.isEnabled()) {
        try {
          // Per semplicità, aggiungiamo sempre una reaction (emoji cuore)
          // Il backend gestirà il toggle
          const result = await window.API.addReaction(messageId, '❤️');
          if (result && !result.useFallback) {
            // Verifica se la quest "add_reaction" può essere completata
            if (!currentUser.completedQuests || !currentUser.completedQuests.includes('add_reaction')) {
              if (canCompleteQuest('add_reaction', currentUser)) {
                completeQuest('add_reaction', currentUser);
              }
            }
            
            // Ricarica il feed per aggiornare tutte le reactions
            await loadCommunityFeed();
            return;
          }
        } catch (error) {
          AppUtils.error('Errore aggiunta reaction tramite API', error);
          // Continua con fallback localStorage
        }
      }
      
      // Fallback a localStorage
      const reactions = AppUtils.getStorage('message_reactions', {});
      if (!reactions[messageId]) {
        reactions[messageId] = {};
      }
      
      const messageReactions = reactions[messageId];
      const hasReacted = messageReactions[currentUser.username];
      
      if (hasReacted) {
        // Rimuovi reaction
        delete messageReactions[currentUser.username];
        button.setAttribute('data-reacted', 'false');
        button.innerHTML = `🤍 ${Object.keys(messageReactions).length > 0 ? Object.keys(messageReactions).length : ''}`;
      } else {
        // Aggiungi reaction
        messageReactions[currentUser.username] = Date.now();
        button.setAttribute('data-reacted', 'true');
        button.innerHTML = `❤️ ${Object.keys(messageReactions).length}`;
        
        // Verifica se la quest "add_reaction" può essere completata
        if (!currentUser.completedQuests || !currentUser.completedQuests.includes('add_reaction')) {
          if (canCompleteQuest('add_reaction', currentUser)) {
            completeQuest('add_reaction', currentUser);
          }
        }
      }
      
      // Salva reactions
      AppUtils.setStorage('message_reactions', reactions);
      
      // Ricarica il feed per aggiornare tutte le reactions
      loadCommunityFeed();
    }
    
    // Funzione per eliminare un messaggio dalla community
    async function deleteCommunityMessage(messageId) {
      const currentUser = getCurrentUser();
      if (!currentUser) return;
      
      // Prova a eliminare tramite API se disponibile
      if (window.API && window.API.isEnabled && window.API.isEnabled()) {
        try {
          // Conferma eliminazione
          if (!confirm('Sei sicuro di voler eliminare questo messaggio?')) {
            return;
          }
          
          const result = await window.API.deleteMessage(messageId);
          if (result && !result.useFallback) {
            // Messaggio eliminato con successo tramite API
            // Ricarica il feed
            await loadCommunityFeed();
            
            // Aggiorna le statistiche
            updateHomeStats(currentUser);
            updateProfileStats(currentUser);
            return;
          }
        } catch (error) {
          AppUtils.error('Errore eliminazione messaggio tramite API', error);
          // Continua con fallback localStorage
        }
      }
      
      // Fallback a localStorage
      // Carica i messaggi
      const messages = AppUtils.getStorage('messages', []);
      const message = messages.find(m => (m.id || `${m.time}_${m.user}`) === messageId);
      
      // Verifica che il messaggio esista e appartenga all'utente corrente
      if (!message) {
        alert('Messaggio non trovato!');
        return;
      }
      
      if (message.user !== currentUser.username) {
        const itemType = message.isPost ? 'post' : 'messaggio';
        alert(`Puoi eliminare solo i tuoi ${itemType}!`);
        return;
      }
      
      // Conferma eliminazione
      const itemType = message.isPost ? 'post' : 'messaggio';
      const confirmMessage = message.isPost 
        ? 'Sei sicuro di voler eliminare questo post? Verranno eliminati anche tutti i commenti e le reactions associate.'
        : 'Sei sicuro di voler eliminare questo messaggio?';
      
      if (!confirm(confirmMessage)) {
        return;
      }
      
      // Rimuovi il messaggio dall'array
      const updatedMessages = messages.filter(m => (m.id || `${m.time}_${m.user}`) !== messageId);
      AppUtils.setStorage('messages', updatedMessages);
      
      // Rimuovi anche reactions e commenti associati
      const reactions = AppUtils.getStorage('message_reactions', {});
      if (reactions[messageId]) {
        delete reactions[messageId];
        AppUtils.setStorage('message_reactions', reactions);
      }
      
      const comments = AppUtils.getStorage('message_comments', {});
      if (comments[messageId]) {
        delete comments[messageId];
        AppUtils.setStorage('message_comments', comments);
      }
      
      // Ricarica il feed
      loadCommunityFeed();
      
      // Aggiorna le statistiche
      updateHomeStats(currentUser);
      updateProfileStats(currentUser);
    }
    
    // Funzione per rimuovere tutti i post
    function deleteAllPosts() {
      const messages = AppUtils.getStorage('messages', []);
      const posts = messages.filter(msg => msg.isPost === true);
      
      if (posts.length === 0) {
        console.log('Nessun post da eliminare');
        return;
      }
      
      // Rimuovi tutti i post
      const updatedMessages = messages.filter(msg => !msg.isPost || msg.isPost === false);
      
      // Rimuovi anche reactions e commenti associati ai post
      const reactions = AppUtils.getStorage('message_reactions', {});
      const comments = AppUtils.getStorage('message_comments', {});
      
      posts.forEach(post => {
        const postId = post.id || `${post.time}_${post.user}`;
        if (reactions[postId]) {
          delete reactions[postId];
        }
        if (comments[postId]) {
          delete comments[postId];
        }
      });
      
      // Salva i dati aggiornati
      AppUtils.setStorage('messages', updatedMessages);
      AppUtils.setStorage('message_reactions', reactions);
      AppUtils.setStorage('message_comments', comments);
      
      console.log(`Rimossi ${posts.length} post`);
      
      // Ricarica il feed
      loadCommunityFeed();
      
      return posts.length;
    }
    
    // Rimuovi automaticamente tutti i post esistenti all'avvio
    setTimeout(() => {
      const deletedCount = deleteAllPosts();
      if (deletedCount > 0) {
        console.log(`Pulizia completata: rimossi ${deletedCount} post`);
      }
    }, 500);
    
    // Funzione helper per ottenere displayName da username
    function getDisplayNameFromUsername(username) {
      if (username === 'admin') {
        const adminData = localStorage.getItem('admin_profile');
        if (adminData) {
          const admin = JSON.parse(adminData);
          return admin.displayName || 'Admin';
        }
        return 'Admin';
      }
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const user = users.find(u => u.username === username);
      return user ? (user.displayName || user.username) : username;
    }
    
    // Funzione helper per ottenere il ruolo staff di un utente
    function getStaffRoleFromUsername(username) {
      if (username === 'admin') {
        const adminData = localStorage.getItem('admin_profile');
        if (adminData) {
          const admin = JSON.parse(adminData);
          return admin.staffRole || 0;
        }
        return 0;
      }
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const user = users.find(u => u.username === username);
      return user ? (user.staffRole || 0) : 0;
    }
    
    // Funzione helper per ottenere il grado di un utente
    function getGradeFromUsername(username) {
      if (username === 'admin') {
        const adminData = localStorage.getItem('admin_profile');
        if (adminData) {
          const admin = JSON.parse(adminData);
          return admin.grade || 1;
        }
        return 1;
      }
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const user = users.find(u => u.username === username);
      return user ? (user.grade || 1) : 1;
    }
    
    // Funzione helper per ottenere il progresso del grado di un utente
    function getGradeProgressFromUsername(username) {
      if (username === 'admin') {
        const adminData = localStorage.getItem('admin_profile');
        if (adminData) {
          const admin = JSON.parse(adminData);
          return admin.gradeProgress || 0;
        }
        return 0;
      }
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const user = users.find(u => u.username === username);
      return user ? (user.gradeProgress || 0) : 0;
    }
    
    // Funzione per mostrare il progresso del grado di un utente
    function showGradeProgress(username) {
      const grade = getGradeFromUsername(username);
      const gradeProgress = getGradeProgressFromUsername(username);
      const gradeName = formatGrade(grade);
      const nextGradeName = grade >= 6 ? 'Grado Massimo' : formatGrade(grade + 1);
      const displayName = getDisplayNameFromUsername(username);
      
      // Crea modal per mostrare il progresso
      const modal = document.createElement('div');
      modal.className = 'grade-progress-modal';
      modal.innerHTML = `
        <div class="grade-progress-modal-content">
          <button class="grade-progress-modal-close">✕</button>
          <h3 class="grade-progress-modal-title">Progresso Grado - ${displayName}</h3>
          <div class="grade-progress-modal-info">
            <div class="grade-progress-modal-current">
              <span class="grade-progress-modal-label">Grado Attuale:</span>
              <span class="grade-progress-modal-value">${gradeName}</span>
            </div>
            <div class="grade-progress-modal-container">
              <div class="grade-progress-modal-bar">
                <div class="grade-progress-modal-fill" style="width: ${gradeProgress}%"></div>
              </div>
              <div class="grade-progress-modal-text">
                <span>${gradeProgress}%</span>
                <span class="grade-progress-modal-next">→ ${nextGradeName}</span>
              </div>
            </div>
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      // Event listener per la chiusura
      const closeBtn = modal.querySelector('.grade-progress-modal-close');
      closeBtn.addEventListener('click', () => {
        modal.remove();
      });
      
      // Chiudi cliccando fuori
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.remove();
        }
      });
    }
    
    // Funzione helper per ottenere l'avatar nei messaggi
    function getUserAvatarForMessage(username) {
      const displayName = getDisplayNameFromUsername(username);
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const user = users.find(u => u.username === username);
      if (user && user.avatarUrl) {
        return `<img src="${user.avatarUrl}" alt="${displayName}" onerror="this.parentElement.innerHTML='${displayName[0].toUpperCase()}'" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
      }
      // Controlla anche per admin
      if (username === 'admin') {
        const adminData = localStorage.getItem('admin_profile');
        if (adminData) {
          const admin = JSON.parse(adminData);
          if (admin.avatarUrl) {
            return `<img src="${admin.avatarUrl}" alt="${displayName}" onerror="this.parentElement.innerHTML='${displayName[0].toUpperCase()}'" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
          }
        }
      }
      return displayName[0].toUpperCase();
    }
    
    // Funzionalità per inviare messaggi nella community
    function setupCommunityChat(user) {
      const communitySendBtn = document.getElementById('communitySendBtn');
      const communityMessageInput = document.getElementById('communityMessageInput');
      
      async function sendMessage() {
        if (!communityMessageInput) return;
        
        const text = communityMessageInput.value.trim();
        if (!text) return;
        
        // SOLO BACKEND - Nessun fallback
        if (!window.API || !window.API.isEnabled || !window.API.isEnabled()) {
          alert('Backend non disponibile. Configura il backend in backend-config.html');
          return;
        }
        
        try {
          const messageData = {
            text: text,
            media: [],
            isPost: false
          };
          
          const result = await window.API.createMessage(messageData);
          
          if (result && result.id) {
            // Messaggio salvato con successo tramite API
            // Completa automaticamente la quest "share_post" se può essere completata
            if (canCompleteQuest('share_post', user)) {
              completeQuest('share_post', user);
            }
            
            // Pulisci l'input
            communityMessageInput.value = '';
            
            // Ricarica il feed
            await loadCommunityFeed();
            
            // Aggiorna le statistiche
            updateHomeStats(user);
            updateProfileStats(user);
          }
        } catch (error) {
          AppUtils.error('Errore invio messaggio tramite API', error);
          alert('Errore nell\'invio del messaggio: ' + error.message);
        }
      }
      
      // Event listener per il bottone
      if (communitySendBtn) {
        communitySendBtn.addEventListener('click', sendMessage);
      }
      
      // Event listener per Enter nell'input
      if (communityMessageInput) {
        communityMessageInput.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
            sendMessage();
          }
        });
      }
      
      // Setup Post Wizard
      setupPostWizard();
    }
    
    // Setup Post Wizard
    function setupPostWizard() {
      const wizardModal = document.getElementById('postWizardModal');
      const openWizardBtn = document.getElementById('openPostWizardBtn');
      const wizardClose = document.getElementById('postWizardClose');
      const wizardNextBtn = document.getElementById('wizardNextBtn');
      const wizardPrevBtn = document.getElementById('wizardPrevBtn');
      const wizardPublishBtn = document.getElementById('wizardPublishBtn');
      const postTypeBtns = document.querySelectorAll('.post-type-btn');
      
      let currentStep = 1;
      let selectedPostType = null;
      let wizardData = {};
      let isPublishing = false;
      
      // Apri wizard
      if (openWizardBtn) {
        openWizardBtn.addEventListener('click', () => {
          if (wizardModal) {
            wizardModal.style.display = 'flex';
            currentStep = 1;
            selectedPostType = null;
            wizardData = {};
            isPublishing = false;
            postTypeBtns.forEach(btn => btn.classList.remove('selected'));
            const guidelinesCheck = document.getElementById('wizardGuidelinesCheck');
            if (guidelinesCheck) guidelinesCheck.checked = false;
            if (wizardPublishBtn) {
              wizardPublishBtn.disabled = false;
              wizardPublishBtn.textContent = 'Pubblica';
            }
            updateWizardStep();
          }
        });
      }
      
      // Chiudi wizard
      if (wizardClose) {
        wizardClose.addEventListener('click', () => {
          if (wizardModal) {
            wizardModal.style.display = 'none';
            isPublishing = false;
            if (wizardPublishBtn) {
              wizardPublishBtn.disabled = false;
              wizardPublishBtn.textContent = 'Pubblica';
            }
          }
        });
      }
      
      // Click fuori dal modal
      if (wizardModal) {
        wizardModal.addEventListener('click', (e) => {
          if (e.target === wizardModal) {
            wizardModal.style.display = 'none';
            isPublishing = false;
            if (wizardPublishBtn) {
              wizardPublishBtn.disabled = false;
              wizardPublishBtn.textContent = 'Pubblica';
            }
          }
        });
      }
      
      // Selezione tipo post
      postTypeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          postTypeBtns.forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          selectedPostType = btn.getAttribute('data-type');
        });
      });
      
      // Avanti (senza conferme tra step, solo validazione)
      if (wizardNextBtn) {
        wizardNextBtn.addEventListener('click', () => {
          if (currentStep === 1) {
            if (!selectedPostType) {
              alert('Seleziona un tipo di post!');
              return;
            }
            currentStep = 2;
            generateStep2Fields(selectedPostType);
            updateWizardStep();
          } else if (currentStep === 2) {
            if (!validateStep2()) return;
            currentStep = 3;
            generatePreview();
            updateWizardStep();
          }
        });
      }
      
      // Indietro
      if (wizardPrevBtn) {
        wizardPrevBtn.addEventListener('click', () => {
          if (currentStep > 1) {
            currentStep--;
            updateWizardStep();
          }
        });
      }
      
      // Pubblica (solo qui richiede conferma)
      if (wizardPublishBtn) {
        wizardPublishBtn.addEventListener('click', () => {
          if (isPublishing) return; // Previene doppi click
          
          const guidelinesCheck = document.getElementById('wizardGuidelinesCheck');
          if (!guidelinesCheck || !guidelinesCheck.checked) {
            alert('Devi confermare di aver letto le linee guida!');
            return;
          }
          publishWizardPost();
        });
      }
      
      function updateWizardStep() {
        document.querySelectorAll('.post-wizard-step').forEach((step, index) => {
          if (index + 1 === currentStep) {
            step.classList.add('active');
          } else if (index + 1 < currentStep) {
            step.classList.remove('active');
            step.style.background = 'rgba(0, 230, 209, 0.3)';
            step.style.borderColor = '#00e6d1';
          } else {
            step.classList.remove('active');
            step.style.background = '';
            step.style.borderColor = '';
          }
        });
        
        document.querySelectorAll('.post-wizard-step-content').forEach((content, index) => {
          content.style.display = index + 1 === currentStep ? 'block' : 'none';
        });
        
        if (wizardPrevBtn) wizardPrevBtn.style.display = currentStep > 1 ? 'block' : 'none';
        if (wizardNextBtn) wizardNextBtn.style.display = currentStep < 3 ? 'block' : 'none';
        if (wizardPublishBtn) wizardPublishBtn.style.display = currentStep === 3 ? 'block' : 'none';
      }
      
      function generateStep2Fields(type) {
        const fieldsContainer = document.getElementById('wizardStep2Fields');
        const step2Title = document.getElementById('wizardStep2Title');
        if (!fieldsContainer) return;
        
        wizardData.type = type;
        wizardData.media = [];
        let html = '';
        
        switch(type) {
          case 'material':
            step2Title.textContent = 'Nuovo Materiale / Review';
            html = `
              <div class="wizard-field">
                <label>Nome materiale / prodotto <span class="required">*</span></label>
                <input type="text" id="wizard_material_name" required>
              </div>
              <div class="wizard-field">
                <label>Foto / Video (min 1) <span class="required">*</span></label>
                <input type="file" id="wizard_material_photos" accept="image/*,video/*" multiple>
                <label for="wizard_material_photos" class="wizard-file-label">📷🎥 Seleziona foto o video</label>
                <div class="wizard-file-preview" id="wizard_material_preview"></div>
              </div>
              <div class="wizard-field">
                <label>Provenienza (opzionale)</label>
                <input type="text" id="wizard_material_source">
              </div>
              <div class="wizard-field">
                <label>Descrizione <span class="required">*</span></label>
                <textarea id="wizard_material_description" required></textarea>
              </div>
              <div class="wizard-field">
                <label>Valutazione ⭐ (1-5) <span class="required">*</span></label>
                <input type="number" id="wizard_material_rating" min="1" max="5" value="3" required>
              </div>
              <div class="wizard-field">
                <label>Categoria <span class="required">*</span></label>
                <select id="wizard_material_category" required>
                  <option value="">Seleziona...</option>
                  <option value="resine">Resine</option>
                  <option value="fiori">Fiori</option>
                  <option value="cartine">Cartine</option>
                  <option value="accessori">Accessori</option>
                  <option value="altro">Altro</option>
                </select>
              </div>
            `;
            break;
            
          case 'scam':
            step2Title.textContent = 'Segnalazione Scammer / Sospetto';
            html = `
              <div class="wizard-field">
                <label>Username / link del soggetto <span class="required">*</span></label>
                <input type="text" id="wizard_scam_username" required>
              </div>
              <div class="wizard-field">
                <label>Tipo di problema <span class="required">*</span></label>
                <div class="wizard-radio-group">
                  <label class="wizard-radio-item">
                    <input type="radio" name="wizard_scam_type" value="non_consegna" required>
                    <span>Non consegna</span>
                  </label>
                  <label class="wizard-radio-item">
                    <input type="radio" name="wizard_scam_type" value="sparito" required>
                    <span>Sparito</span>
                  </label>
                  <label class="wizard-radio-item">
                    <input type="radio" name="wizard_scam_type" value="blocca_dopo_pagamento" required>
                    <span>Blocca dopo pagamento</span>
                  </label>
                  <label class="wizard-radio-item">
                    <input type="radio" name="wizard_scam_type" value="comportamento_strano" required>
                    <span>Comportamento strano</span>
                  </label>
                </div>
              </div>
              <div class="wizard-field">
                <label>Prove (screenshot/video obbligatorio) <span class="required">*</span></label>
                <input type="file" id="wizard_scam_proof" accept="image/*,video/*" multiple>
                <label for="wizard_scam_proof" class="wizard-file-label">📷🎥 Carica screenshot o video</label>
                <div class="wizard-file-preview" id="wizard_scam_preview"></div>
              </div>
              <div class="wizard-field">
                <label>Descrizione accurata <span class="required">*</span></label>
                <textarea id="wizard_scam_description" required></textarea>
              </div>
              <div class="wizard-field">
                <label class="wizard-checkbox-item">
                  <input type="checkbox" id="wizard_scam_admin_review">
                  <span>Vuoi inviarlo agli Admin per revisione?</span>
                </label>
              </div>
            `;
            break;
            
          case 'guide':
            step2Title.textContent = 'Guida / Tutorial';
            html = `
              <div class="wizard-field">
                <label>Titolo guida <span class="required">*</span></label>
                <input type="text" id="wizard_guide_title" required>
              </div>
              <div class="wizard-field">
                <label>Tipo tutorial <span class="required">*</span></label>
                <select id="wizard_guide_type" required>
                  <option value="">Seleziona...</option>
                  <option value="base">Base</option>
                  <option value="avanzato">Avanzato</option>
                  <option value="sicurezza">Sicurezza</option>
                  <option value="altro">Altro</option>
                </select>
              </div>
              <div class="wizard-field">
                <label class="wizard-checkbox-item">
                  <input type="checkbox" id="wizard_guide_has_photos">
                  <span>Richiede foto/video?</span>
                </label>
              </div>
              <div class="wizard-field" id="wizard_guide_photos_field" style="display: none;">
                <label>Foto / Video</label>
                <input type="file" id="wizard_guide_photos" accept="image/*,video/*" multiple>
                <label for="wizard_guide_photos" class="wizard-file-label">📷🎥 Seleziona foto o video</label>
                <div class="wizard-file-preview" id="wizard_guide_preview"></div>
              </div>
              <div class="wizard-field">
                <label>Passaggi numerati <span class="required">*</span></label>
                <textarea id="wizard_guide_steps" placeholder="1. Primo passaggio...&#10;2. Secondo passaggio...&#10;3. Terzo passaggio..." required></textarea>
              </div>
              <div class="wizard-field">
                <label class="wizard-checkbox-item">
                  <input type="checkbox" id="wizard_guide_tested">
                  <span>Testato personalmente</span>
                </label>
              </div>
            `;
            break;
            
          case 'support':
            step2Title.textContent = 'Richiesta Info / Supporto';
            html = `
              <div class="wizard-field">
                <label>Argomento <span class="required">*</span></label>
                <input type="text" id="wizard_support_topic" required>
              </div>
              <div class="wizard-field">
                <label>Domanda dettagliata <span class="required">*</span></label>
                <textarea id="wizard_support_question" required></textarea>
              </div>
              <div class="wizard-field">
                <label>Tag <span class="required">*</span></label>
                <div class="wizard-checkbox-group">
                  <label class="wizard-checkbox-item">
                    <input type="checkbox" name="wizard_support_tags" value="materiali">
                    <span>Materiali</span>
                  </label>
                  <label class="wizard-checkbox-item">
                    <input type="checkbox" name="wizard_support_tags" value="sicurezza">
                    <span>Sicurezza</span>
                  </label>
                  <label class="wizard-checkbox-item">
                    <input type="checkbox" name="wizard_support_tags" value="vendor">
                    <span>Vendor</span>
                  </label>
                  <label class="wizard-checkbox-item">
                    <input type="checkbox" name="wizard_support_tags" value="regole">
                    <span>Regole</span>
                  </label>
                </div>
              </div>
            `;
            break;
            
          case 'discussion':
            step2Title.textContent = 'Discussione Generale';
            html = `
              <div class="wizard-field">
                <label>Titolo <span class="required">*</span></label>
                <input type="text" id="wizard_discussion_title" required>
              </div>
              <div class="wizard-field">
                <label>Testo <span class="required">*</span></label>
                <textarea id="wizard_discussion_text" required></textarea>
              </div>
              <div class="wizard-field">
                <label>Foto / Video o link (opzionale)</label>
                <input type="file" id="wizard_discussion_media" accept="image/*,video/*" multiple>
                <label for="wizard_discussion_media" class="wizard-file-label">📷🎥 Seleziona foto o video</label>
                <input type="text" id="wizard_discussion_link" placeholder="Oppure inserisci un link" style="margin-top: 10px;">
                <div class="wizard-file-preview" id="wizard_discussion_preview"></div>
              </div>
            `;
            break;
        }
        
        fieldsContainer.innerHTML = html;
        setupWizardFileInputs(type);
        
        if (type === 'guide') {
          const hasPhotosCheck = document.getElementById('wizard_guide_has_photos');
          const photosField = document.getElementById('wizard_guide_photos_field');
          if (hasPhotosCheck && photosField) {
            hasPhotosCheck.addEventListener('change', (e) => {
              photosField.style.display = e.target.checked ? 'block' : 'none';
            });
          }
        }
      }
      
      function setupWizardFileInputs(type) {
        const fileInputs = {
          'material': { input: 'wizard_material_photos', preview: 'wizard_material_preview' },
          'scam': { input: 'wizard_scam_proof', preview: 'wizard_scam_preview' },
          'guide': { input: 'wizard_guide_photos', preview: 'wizard_guide_preview' },
          'discussion': { input: 'wizard_discussion_media', preview: 'wizard_discussion_preview' }
        };
        
        const config = fileInputs[type];
        if (!config) return;
        
        const input = document.getElementById(config.input);
        const preview = document.getElementById(config.preview);
        
        if (input && preview) {
          input.addEventListener('change', (e) => {
            preview.innerHTML = '';
            wizardData.media = [];
            const files = Array.from(e.target.files);
            
            files.forEach(file => {
              const isImage = file.type.startsWith('image/');
              const isVideo = file.type.startsWith('video/');
              
              if (!isImage && !isVideo) {
                alert('Seleziona solo immagini o video!');
                return;
              }
              
              if (file.size > 50 * 1024 * 1024) {
                alert('Il file è troppo grande! Massimo 50MB.');
                return;
              }
              
              const reader = new FileReader();
              reader.onload = (event) => {
                const mediaData = {
                  type: isImage ? 'image' : 'video',
                  data: event.target.result,
                  mimeType: file.type
                };
                
                wizardData.media.push(mediaData);
                
                if (isImage) {
                  const img = document.createElement('img');
                  img.src = event.target.result;
                  img.style.maxWidth = '100px';
                  img.style.maxHeight = '100px';
                  img.style.borderRadius = '8px';
                  img.style.objectFit = 'cover';
                  preview.appendChild(img);
                } else {
                  const video = document.createElement('video');
                  video.src = event.target.result;
                  video.controls = true;
                  video.style.maxWidth = '150px';
                  video.style.maxHeight = '150px';
                  video.style.borderRadius = '8px';
                  preview.appendChild(video);
                }
              };
              reader.readAsDataURL(file);
            });
          });
        }
      }
      
      function validateStep2() {
        const type = selectedPostType;
        if (!type) return false;
        
        switch(type) {
          case 'material':
            const materialName = document.getElementById('wizard_material_name');
            const materialDesc = document.getElementById('wizard_material_description');
            const materialRating = document.getElementById('wizard_material_rating');
            const materialCategory = document.getElementById('wizard_material_category');
            
            if (!materialName || !materialName.value.trim()) {
              alert('Inserisci il nome del materiale!');
              return false;
            }
            if (!wizardData.media || wizardData.media.length === 0) {
              alert('Carica almeno una foto o un video!');
              return false;
            }
            if (!materialDesc || !materialDesc.value.trim()) {
              alert('Inserisci una descrizione!');
              return false;
            }
            if (!materialRating || !materialRating.value) {
              alert('Inserisci una valutazione!');
              return false;
            }
            if (!materialCategory || !materialCategory.value) {
              alert('Seleziona una categoria!');
              return false;
            }
            
            wizardData.materialName = materialName.value.trim();
            wizardData.description = materialDesc.value.trim();
            wizardData.rating = parseInt(materialRating.value);
            wizardData.category = materialCategory.value;
            const materialSource = document.getElementById('wizard_material_source');
            if (materialSource) wizardData.source = materialSource.value.trim();
            break;
            
          case 'scam':
            const scamUsername = document.getElementById('wizard_scam_username');
            const scamType = document.querySelector('input[name="wizard_scam_type"]:checked');
            const scamDesc = document.getElementById('wizard_scam_description');
            
            if (!scamUsername || !scamUsername.value.trim()) {
              alert('Inserisci username o link!');
              return false;
            }
            if (!scamType) {
              alert('Seleziona il tipo di problema!');
              return false;
            }
            if (!wizardData.media || wizardData.media.length === 0) {
              alert('Carica almeno uno screenshot o un video come prova!');
              return false;
            }
            if (!scamDesc || !scamDesc.value.trim()) {
              alert('Inserisci una descrizione accurata!');
              return false;
            }
            
            wizardData.scamUsername = scamUsername.value.trim();
            wizardData.scamType = scamType.value;
            wizardData.description = scamDesc.value.trim();
            const adminReview = document.getElementById('wizard_scam_admin_review');
            wizardData.adminReview = adminReview ? adminReview.checked : false;
            break;
            
          case 'guide':
            const guideTitle = document.getElementById('wizard_guide_title');
            const guideType = document.getElementById('wizard_guide_type');
            const guideSteps = document.getElementById('wizard_guide_steps');
            
            if (!guideTitle || !guideTitle.value.trim()) {
              alert('Inserisci il titolo della guida!');
              return false;
            }
            if (!guideType || !guideType.value) {
              alert('Seleziona il tipo di tutorial!');
              return false;
            }
            if (!guideSteps || !guideSteps.value.trim()) {
              alert('Inserisci i passaggi della guida!');
              return false;
            }
            
            wizardData.guideTitle = guideTitle.value.trim();
            wizardData.guideType = guideType.value;
            wizardData.steps = guideSteps.value.trim();
            const hasPhotos = document.getElementById('wizard_guide_has_photos');
            wizardData.hasPhotos = hasPhotos ? hasPhotos.checked : false;
            const tested = document.getElementById('wizard_guide_tested');
            wizardData.tested = tested ? tested.checked : false;
            break;
            
          case 'support':
            const supportTopic = document.getElementById('wizard_support_topic');
            const supportQuestion = document.getElementById('wizard_support_question');
            const supportTags = document.querySelectorAll('input[name="wizard_support_tags"]:checked');
            
            if (!supportTopic || !supportTopic.value.trim()) {
              alert('Inserisci l\'argomento!');
              return false;
            }
            if (!supportQuestion || !supportQuestion.value.trim()) {
              alert('Inserisci la domanda!');
              return false;
            }
            if (supportTags.length === 0) {
              alert('Seleziona almeno un tag!');
              return false;
            }
            
            wizardData.supportTopic = supportTopic.value.trim();
            wizardData.question = supportQuestion.value.trim();
            wizardData.tags = Array.from(supportTags).map(tag => tag.value);
            break;
            
          case 'discussion':
            const discussionTitle = document.getElementById('wizard_discussion_title');
            const discussionText = document.getElementById('wizard_discussion_text');
            
            if (!discussionTitle || !discussionTitle.value.trim()) {
              alert('Inserisci il titolo!');
              return false;
            }
            if (!discussionText || !discussionText.value.trim()) {
              alert('Inserisci il testo!');
              return false;
            }
            
            wizardData.discussionTitle = discussionTitle.value.trim();
            wizardData.text = discussionText.value.trim();
            const discussionLink = document.getElementById('wizard_discussion_link');
            if (discussionLink && discussionLink.value.trim()) {
              wizardData.link = discussionLink.value.trim();
            }
            break;
        }
        
        return true;
      }
      
      function generatePreview() {
        const previewContainer = document.getElementById('wizardPreview');
        if (!previewContainer) return;
        
        const type = selectedPostType;
        const badges = {
          'material': { text: 'NEW MATERIAL / REVIEW', class: 'material' },
          'scam': { text: 'SCAM ALERT 🚨', class: 'scam' },
          'guide': { text: 'GUIDA / TUTORIAL', class: 'guide' },
          'support': { text: 'RICHIESTA SUPPORTO', class: 'support' },
          'discussion': { text: 'DISCUSSIONE', class: 'discussion' }
        };
        
        const badge = badges[type];
        let html = `<div class="wizard-preview-badge ${badge.class}">${badge.text}</div>`;
        html += '<div class="wizard-preview-content">';
        
        switch(type) {
          case 'material':
            html += `
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Nome Materiale:</div>
                <div class="wizard-preview-value">${wizardData.materialName}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Categoria:</div>
                <div class="wizard-preview-value">${wizardData.category}</div>
              </div>
              ${wizardData.source ? `<div class="wizard-preview-field"><div class="wizard-preview-label">Provenienza:</div><div class="wizard-preview-value">${wizardData.source}</div></div>` : ''}
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Valutazione:</div>
                <div class="wizard-preview-value">${'⭐'.repeat(wizardData.rating)}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Descrizione:</div>
                <div class="wizard-preview-value">${wizardData.description}</div>
              </div>
            `;
            break;
            
          case 'scam':
            html += `
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Soggetto:</div>
                <div class="wizard-preview-value">${wizardData.scamUsername}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Tipo Problema:</div>
                <div class="wizard-preview-value">${wizardData.scamType.replace(/_/g, ' ')}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Descrizione:</div>
                <div class="wizard-preview-value">${wizardData.description}</div>
              </div>
              ${wizardData.adminReview ? '<div class="wizard-preview-field"><div class="wizard-preview-value">📧 Inviato agli Admin per revisione</div></div>' : ''}
            `;
            break;
            
          case 'guide':
            html += `
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Titolo:</div>
                <div class="wizard-preview-value">${wizardData.guideTitle}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Tipo:</div>
                <div class="wizard-preview-value">${wizardData.guideType}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Passaggi:</div>
                <div class="wizard-preview-value">${wizardData.steps.replace(/\n/g, '<br>')}</div>
              </div>
              ${wizardData.tested ? '<div class="wizard-preview-field"><div class="wizard-preview-value">✓ Testato personalmente</div></div>' : ''}
            `;
            break;
            
          case 'support':
            html += `
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Argomento:</div>
                <div class="wizard-preview-value">${wizardData.supportTopic}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Domanda:</div>
                <div class="wizard-preview-value">${wizardData.question}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Tag:</div>
                <div class="wizard-preview-value">${wizardData.tags.join(', ')}</div>
              </div>
            `;
            break;
            
          case 'discussion':
            html += `
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Titolo:</div>
                <div class="wizard-preview-value">${wizardData.discussionTitle}</div>
              </div>
              <div class="wizard-preview-field">
                <div class="wizard-preview-label">Testo:</div>
                <div class="wizard-preview-value">${wizardData.text}</div>
              </div>
              ${wizardData.link ? `<div class="wizard-preview-field"><div class="wizard-preview-label">Link:</div><div class="wizard-preview-value">${wizardData.link}</div></div>` : ''}
            `;
            break;
        }
        
        if (wizardData.media && wizardData.media.length > 0) {
          html += '<div class="wizard-preview-images">';
          wizardData.media.forEach(media => {
            if (media.type === 'image') {
              html += `<img src="${media.data}" alt="Preview">`;
            } else {
              html += `<video src="${media.data}" controls style="max-width: 150px; max-height: 150px; border-radius: 8px;"></video>`;
            }
          });
          html += '</div>';
        }
        
        html += '</div>';
        previewContainer.innerHTML = html;
      }
      
      function publishWizardPost() {
        if (isPublishing) return; // Previene pubblicazioni multiple
        
        const user = getCurrentUser();
        if (!user) return;
        
        isPublishing = true;
        if (wizardPublishBtn) {
          wizardPublishBtn.disabled = true;
          wizardPublishBtn.textContent = 'Pubblicazione...';
        }
        
        let postText = '';
        const type = selectedPostType;
        
        switch(type) {
          case 'material':
            postText = `📦 **${wizardData.materialName}**\n\n`;
            postText += `⭐ Valutazione: ${'⭐'.repeat(wizardData.rating)}\n`;
            postText += `📂 Categoria: ${wizardData.category}\n`;
            if (wizardData.source) postText += `📍 Provenienza: ${wizardData.source}\n`;
            postText += `\n${wizardData.description}`;
            break;
            
          case 'scam':
            postText = `⚠️ **SCAM ALERT** 🚨\n\n`;
            postText += `👤 Soggetto: ${wizardData.scamUsername}\n`;
            postText += `🔴 Tipo: ${wizardData.scamType.replace(/_/g, ' ')}\n\n`;
            postText += `${wizardData.description}`;
            if (wizardData.adminReview) postText += `\n\n📧 Inviato agli Admin per revisione`;
            break;
            
          case 'guide':
            postText = `📝 **${wizardData.guideTitle}**\n\n`;
            postText += `📚 Tipo: ${wizardData.guideType}\n\n`;
            postText += `${wizardData.steps}`;
            if (wizardData.tested) postText += `\n\n✓ Testato personalmente`;
            break;
            
          case 'support':
            postText = `🌐 **${wizardData.supportTopic}**\n\n`;
            postText += `${wizardData.question}\n\n`;
            postText += `🏷️ Tag: ${wizardData.tags.join(', ')}`;
            break;
            
          case 'discussion':
            postText = `💬 **${wizardData.discussionTitle}**\n\n`;
            postText += `${wizardData.text}`;
            if (wizardData.link) postText += `\n\n🔗 ${wizardData.link}`;
            break;
        }
        
        const timestamp = Date.now();
        const performanceTime = performance.now();
        const randomStr = Math.random().toString(36).substr(2, 9);
        const userId = user.username.replace(/[^a-zA-Z0-9]/g, '');
        const post = {
          id: `post_${timestamp}_${Math.floor(performanceTime * 1000)}_${userId}_${randomStr}`,
          user: user.username,
          text: postText,
          time: timestamp,
          isPost: true,
          postType: type,
          postData: wizardData
        };
        
        if (wizardData.media && Array.isArray(wizardData.media) && wizardData.media.length > 0) {
          post.media = wizardData.media.map(m => ({
            type: m.type,
            data: m.data,
            mimeType: m.mimeType || ''
          }));
          post.image = wizardData.media[0].data;
          post.images = wizardData.media.map(m => m.data);
        }
        
        if (wizardModal) wizardModal.style.display = 'none';
        
        const loader = document.getElementById('postPublishingLoader');
        const progressBar = document.getElementById('postPublishingProgress');
        const progressPercent = document.getElementById('postPublishingPercent');
        const communityContainer = document.querySelector('.community-container');
        
        if (loader && progressBar && progressPercent && communityContainer) {
          if (getComputedStyle(communityContainer).position === 'static') {
            communityContainer.style.position = 'relative';
          }
          
          loader.style.display = 'flex';
          progressBar.style.width = '0%';
          progressPercent.textContent = '0%';
          
          let progress = 0;
          const interval = setInterval(() => {
            progress += 2;
            if (progress > 100) progress = 100;
            
            progressBar.style.width = progress + '%';
            progressPercent.textContent = Math.round(progress) + '%';
            
            if (progress >= 100) {
              clearInterval(interval);
              
              setTimeout(async () => {
                // Prova a salvare tramite API se disponibile
                if (window.API && window.API.isEnabled && window.API.isEnabled()) {
                  try {
                    const postData = {
                      text: postText,
                      media: post.media || [],
                      postType: type,
                      postData: wizardData
                    };
                    const result = await window.API.createPost(postData);
                    if (result && result.id && !result.useFallback) {
                      // Post salvato con successo tramite API
                      if (canCompleteQuest('share_post', user)) {
                        completeQuest('share_post', user);
                      }
                      
                      loader.style.display = 'none';
                      await loadCommunityFeed();
                      
                      setTimeout(() => {
                        const feed = document.getElementById('communityFeed');
                        if (feed) feed.scrollTop = 0;
                      }, 100);
                      
                      updateHomeStats(user);
                      updateProfileStats(user);
                      
                      // Reimposta flag e pulsante
                      isPublishing = false;
                      if (wizardPublishBtn) {
                        wizardPublishBtn.disabled = false;
                        wizardPublishBtn.textContent = 'Pubblica';
                      }
                      return;
                    }
                  } catch (error) {
                    AppUtils.error('Errore pubblicazione post tramite API', error);
                    // Continua con fallback localStorage
                  }
                }
                
                // Fallback a localStorage
                const messages = AppUtils.getStorage('messages', []);
                const existingPost = messages.find(m => m.id === post.id);
                if (!existingPost) {
                  messages.push(post);
                  localStorage.setItem('messages', JSON.stringify(messages));
                }
                
                if (canCompleteQuest('share_post', user)) {
                  completeQuest('share_post', user);
                }
                
                loader.style.display = 'none';
                loadCommunityFeed();
                
                setTimeout(() => {
                  const feed = document.getElementById('communityFeed');
                  if (feed) feed.scrollTop = 0;
                }, 100);
                
                updateHomeStats(user);
                updateProfileStats(user);
                
                // Reimposta flag e pulsante
                isPublishing = false;
                if (wizardPublishBtn) {
                  wizardPublishBtn.disabled = false;
                  wizardPublishBtn.textContent = 'Pubblica';
                }
              }, 300);
            }
          }, 50);
        } else {
          // Prova a salvare tramite API se disponibile
          (async () => {
            if (window.API && window.API.isEnabled && window.API.isEnabled()) {
              try {
                const postData = {
                  text: postText,
                  media: post.media || [],
                  postType: type,
                  postData: wizardData
                };
                const result = await window.API.createPost(postData);
                if (result && result.id && !result.useFallback) {
                  // Post salvato con successo tramite API
                  if (canCompleteQuest('share_post', user)) {
                    completeQuest('share_post', user);
                  }
                  
                  await loadCommunityFeed();
                  updateHomeStats(user);
                  updateProfileStats(user);
                  
                  // Reimposta flag e pulsante
                  isPublishing = false;
                  if (wizardPublishBtn) {
                    wizardPublishBtn.disabled = false;
                    wizardPublishBtn.textContent = 'Pubblica';
                  }
                  return;
                }
              } catch (error) {
                AppUtils.error('Errore pubblicazione post tramite API', error);
                // Continua con fallback localStorage
              }
            }
            
            // Fallback a localStorage
            const messages = AppUtils.getStorage('messages', []);
            const existingPost = messages.find(m => m.id === post.id);
            if (!existingPost) {
              messages.push(post);
              localStorage.setItem('messages', JSON.stringify(messages));
            }
            
            if (canCompleteQuest('share_post', user)) {
              completeQuest('share_post', user);
            }
            
            loadCommunityFeed();
            updateHomeStats(user);
            updateProfileStats(user);
            
            // Reimposta flag e pulsante
            isPublishing = false;
            if (wizardPublishBtn) {
              wizardPublishBtn.disabled = false;
              wizardPublishBtn.textContent = 'Pubblica';
            }
          })();
        }
      }
    }
    
    // Funzione per mostrare il profilo di un altro utente
    // Funzione per gestire il follow/unfollow di un utente
    function handleFollow(targetUsername, button) {
      const currentUser = getCurrentUser();
      if (!currentUser) return;
      
      if (currentUser.username === targetUsername) {
        alert('Non puoi seguire te stesso!');
        return;
      }
      
      // Carica follows
      const follows = JSON.parse(localStorage.getItem('user_follows') || '{}');
      if (!follows[currentUser.username]) {
        follows[currentUser.username] = [];
      }
      
      const userFollows = follows[currentUser.username];
      const isFollowing = userFollows.includes(targetUsername);
      
      if (isFollowing) {
        // Unfollow
        const index = userFollows.indexOf(targetUsername);
        if (index > -1) {
          userFollows.splice(index, 1);
        }
        button.textContent = '➕ Segui';
        button.setAttribute('data-following', 'false');
      } else {
        // Follow
        userFollows.push(targetUsername);
        button.textContent = '✓ Seguito';
        button.setAttribute('data-following', 'true');
        
        // Verifica se la quest "follow_user" può essere completata
        if (!currentUser.completedQuests || !currentUser.completedQuests.includes('follow_user')) {
          // Controlla se può completare la quest
          if (canCompleteQuest('follow_user', currentUser)) {
            // Completa automaticamente la quest
            completeQuest('follow_user', currentUser);
          }
        }
      }
      
      // Salva follows
      localStorage.setItem('user_follows', JSON.stringify(follows));
    }
    
    function showUserProfile(targetUsername) {
      // Carica dati utente
      let targetUser = null;
      
      if (targetUsername === 'admin') {
        const adminData = localStorage.getItem('admin_profile');
        if (adminData) {
          targetUser = JSON.parse(adminData);
          targetUser.role = 'admin';
        } else {
          targetUser = { username: 'admin', displayName: 'Admin', role: 'admin' };
        }
      } else {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        targetUser = users.find(u => u.username === targetUsername);
        if (!targetUser) {
          alert('Utente non trovato');
          return;
        }
      }
      
      // Calcola statistiche
      const messages = AppUtils.getStorage('messages', []);
      const userMessages = messages.filter(m => m.user === targetUsername);
      const messageCount = userMessages.length;
      const level = Math.floor(messageCount / 10) + 1;
      
      // Verifica se l'utente corrente segue già l'utente target
      const currentUser = getCurrentUser();
      const follows = JSON.parse(localStorage.getItem('user_follows') || '{}');
      const userFollows = follows[currentUser?.username] || [];
      const isFollowing = currentUser && currentUser.username !== targetUsername && userFollows.includes(targetUsername);
      
      // Crea modal profilo
      const profileModal = document.createElement('div');
      profileModal.className = 'profile-modal';
      profileModal.innerHTML = `
        <div class="profile-modal-content">
          <button class="profile-modal-close">✕</button>
          <div class="profile-modal-header">
            <div class="profile-modal-avatar">
              ${getUserAvatarForProfile(targetUser)}
            </div>
            <div class="profile-modal-info">
              <h2 class="profile-modal-name">${targetUser.displayName || targetUser.username}</h2>
              <p class="profile-modal-username">@${targetUser.username}</p>
              ${targetUser.role === 'admin' ? '<span class="profile-modal-badge">👑 Admin</span>' : ''}
            </div>
          </div>
          <div class="profile-modal-stats">
            <div class="profile-modal-stat">
              <div class="profile-modal-stat-value">${messageCount}</div>
              <div class="profile-modal-stat-label">Messaggi</div>
            </div>
            <div class="profile-modal-stat">
              <div class="profile-modal-stat-value">${level}</div>
              <div class="profile-modal-stat-label">Livello</div>
            </div>
            <div class="profile-modal-stat">
              <div class="profile-modal-stat-value">${targetUser.role || 'Member'}</div>
              <div class="profile-modal-stat-label">Ruolo</div>
            </div>
          </div>
          <div class="profile-modal-actions">
            ${currentUser && currentUser.username !== targetUsername ? `
              <button class="profile-modal-follow-btn" data-target-username="${targetUsername}" data-following="${isFollowing}">
                ${isFollowing ? '✓ Seguito' : '➕ Segui'}
              </button>
            ` : ''}
            <button class="profile-modal-dm-btn" data-target-username="${targetUsername}">💬 Invia Messaggio</button>
          </div>
          <div class="profile-modal-messages">
            <h3 class="profile-modal-section-title">Ultimi Messaggi</h3>
            <div class="profile-modal-messages-list">
              ${userMessages.slice(-5).reverse().map(msg => `
                <div class="profile-modal-message">
                  <div class="profile-modal-message-text">${msg.text}</div>
                  <div class="profile-modal-message-time">${formatTime(msg.time || Date.now())}</div>
                </div>
              `).join('') || '<p style="color: rgba(255,255,255,0.5); text-align: center; padding: 20px;">Nessun messaggio</p>'}
            </div>
          </div>
        </div>
      `;
      
      // Aggiungi stili se non esistono
      if (!document.getElementById('profileModalStyles')) {
        const style = document.createElement('style');
        style.id = 'profileModalStyles';
        style.textContent = `
          .profile-modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            backdrop-filter: blur(10px);
            z-index: 1000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            animation: fadeIn 0.3s ease;
          }
          
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          
          .profile-modal-content {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 47, 179, 0.3);
            border-radius: 20px;
            padding: 30px;
            max-width: 500px;
            width: 100%;
            max-height: 90vh;
            overflow-y: auto;
            position: relative;
            animation: slideUp 0.3s ease;
          }
          
          @keyframes slideUp {
            from { transform: translateY(50px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          
          .profile-modal-close {
            position: absolute;
            top: 15px;
            right: 15px;
            background: rgba(255, 47, 109, 0.2);
            border: 1px solid rgba(255, 47, 109, 0.5);
            border-radius: 50%;
            width: 35px;
            height: 35px;
            color: #ff2f6d;
            font-size: 1.2rem;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s ease;
          }
          
          .profile-modal-close:hover {
            background: rgba(255, 47, 109, 0.3);
            transform: scale(1.1);
          }
          
          .profile-modal-header {
            display: flex;
            align-items: center;
            gap: 20px;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          }
          
          .profile-modal-avatar {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: linear-gradient(135deg, #ff2fb3, #00e6d1);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 2.5rem;
            font-weight: bold;
            color: #000;
            flex-shrink: 0;
            overflow: hidden;
          }
          
          .profile-modal-avatar img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 50%;
          }
          
          .profile-modal-info {
            flex: 1;
          }
          
          .profile-modal-name {
            color: #ff2fb3;
            font-size: 1.5rem;
            margin: 0 0 5px 0;
            text-shadow: 0 0 10px #ff2fb3;
          }
          
          .profile-modal-username {
            color: rgba(0, 230, 209, 0.8);
            font-size: 1rem;
            margin: 0 0 10px 0;
          }
          
          .profile-modal-badge {
            display: inline-block;
            background: rgba(255, 47, 179, 0.2);
            border: 1px solid rgba(255, 47, 179, 0.5);
            border-radius: 15px;
            padding: 5px 12px;
            font-size: 0.85rem;
            color: #ff2fb3;
          }
          
          .profile-modal-stats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
            margin-bottom: 30px;
          }
          
          .profile-modal-stat {
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            padding: 15px;
            text-align: center;
          }
          
          .profile-modal-stat-value {
            font-size: 1.8rem;
            font-weight: bold;
            color: #00e6d1;
            margin-bottom: 5px;
            text-shadow: 0 0 10px #00e6d1;
          }
          
          .profile-modal-stat-label {
            color: rgba(255, 255, 255, 0.6);
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          
          .profile-modal-messages {
            margin-top: 20px;
          }
          
          .profile-modal-section-title {
            color: #ff2fb3;
            font-size: 1.2rem;
            margin-bottom: 15px;
            text-shadow: 0 0 10px #ff2fb3;
          }
          
          .profile-modal-messages-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
            max-height: 300px;
            overflow-y: auto;
          }
          
          .profile-modal-message {
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 10px;
            padding: 12px;
          }
          
          .profile-modal-message-text {
            color: #fff;
            margin-bottom: 5px;
            line-height: 1.5;
          }
          
          .profile-modal-message-time {
            color: rgba(255, 255, 255, 0.5);
            font-size: 0.75rem;
          }
          
          .profile-modal-content::-webkit-scrollbar {
            width: 6px;
          }
          
          .profile-modal-content::-webkit-scrollbar-track {
            background: rgba(255, 255, 255, 0.05);
            border-radius: 10px;
          }
          
          .profile-modal-content::-webkit-scrollbar-thumb {
            background: rgba(255, 47, 179, 0.5);
            border-radius: 10px;
          }
          
          .profile-modal-dm-btn {
            flex: 1;
            min-width: 120px;
            padding: 12px;
            background: linear-gradient(90deg, #ff2fb3, #00e6d1);
            border: none;
            border-radius: 10px;
            color: #fff;
            font-weight: bold;
            font-size: 1rem;
            cursor: pointer;
            transition: all 0.3s ease;
            box-shadow: 0 0 20px rgba(255, 47, 179, 0.4);
          }
          
          .profile-modal-dm-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 0 30px rgba(255, 47, 179, 0.6);
          }
          
          .profile-modal-actions {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            margin: 20px 0;
          }
          
          .profile-modal-follow-btn {
            flex: 1;
            min-width: 120px;
            padding: 12px;
            background: rgba(0, 230, 209, 0.2);
            border: 1px solid rgba(0, 230, 209, 0.4);
            border-radius: 10px;
            color: #00e6d1;
            font-weight: bold;
            font-size: 1rem;
            cursor: pointer;
            transition: all 0.3s ease;
          }
          
          .profile-modal-follow-btn:hover {
            background: rgba(0, 230, 209, 0.3);
            border-color: rgba(0, 230, 209, 0.6);
            transform: translateY(-2px);
            box-shadow: 0 0 20px rgba(0, 230, 209, 0.4);
          }
          
          .profile-modal-follow-btn[data-following="true"] {
            background: rgba(0, 230, 209, 0.3);
            border-color: rgba(0, 230, 209, 0.6);
            color: #00e6d1;
          }
        `;
        document.head.appendChild(style);
      }
      
      // Event listener per chiudere
      const closeBtn = profileModal.querySelector('.profile-modal-close');
      closeBtn.addEventListener('click', () => {
        profileModal.remove();
      });
      
      // Event listener per Follow
      const followBtn = profileModal.querySelector('.profile-modal-follow-btn');
      if (followBtn) {
        followBtn.addEventListener('click', () => {
          const targetUsername = followBtn.getAttribute('data-target-username');
          handleFollow(targetUsername, followBtn);
        });
      }
      
      // Event listener per DM
      const dmBtn = profileModal.querySelector('.profile-modal-dm-btn');
      if (dmBtn) {
        dmBtn.addEventListener('click', () => {
          const targetUsername = dmBtn.getAttribute('data-target-username');
          profileModal.remove();
          // Vai alla tab DM e apri conversazione
          openDMConversation(targetUsername);
        });
      }
      
      // Chiudi cliccando fuori
      profileModal.addEventListener('click', (e) => {
        if (e.target === profileModal) {
          profileModal.remove();
        }
      });
      
      // Aggiungi al body
      document.body.appendChild(profileModal);
    }
    
    // Funzione helper per ottenere avatar nel profilo
    function getUserAvatarForProfile(user) {
      if (user.avatarUrl) {
        return `<img src="${user.avatarUrl}" alt="${user.displayName || user.username}" onerror="this.parentElement.innerHTML='${(user.displayName || user.username)[0].toUpperCase()}'">`;
      }
      return (user.displayName || user.username)[0].toUpperCase();
    }
    
    // Funzione helper per formattare data
    function formatDate(timestamp) {
      if (!timestamp || timestamp === 0) return 'Sempre';
      const date = new Date(timestamp);
      const now = new Date();
      const diff = now - date;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      
      if (days < 1) return 'Oggi';
      if (days < 30) return `${days} giorno/i fa`;
      if (days < 365) return `${Math.floor(days / 30)} mese/i fa`;
      return date.toLocaleDateString('it-IT');
    }
    
    // Funzione per aprire conversazione DM
    function openDMConversation(targetUsername) {
      // Vai alla tab DM
      const dmTabBtn = document.querySelector('[data-tab="dm"]');
      if (dmTabBtn) {
        dmTabBtn.click();
      }
      
      // Aspetta che la tab sia attiva
      setTimeout(() => {
        const currentUser = getCurrentUser();
        if (!currentUser) return;
        
        // Mostra chat e nascondi lista conversazioni
        const conversationsList = document.getElementById('dmConversationsList');
        const chatContainer = document.getElementById('dmChatContainer');
        
        if (conversationsList) conversationsList.style.display = 'none';
        if (chatContainer) chatContainer.style.display = 'flex';
        
        // Carica conversazione
        loadDMConversation(currentUser.username, targetUsername);
      }, 200);
    }
    
    // Funzione per caricare conversazione DM
    async function loadDMConversation(currentUsername, targetUsername) {
      const dmChatMessages = document.getElementById('dmChatMessages');
      const dmChatUsername = document.getElementById('dmChatUsername');
      const dmChatAvatar = document.getElementById('dmChatAvatar');
      
      if (!dmChatMessages) return;
      
      // Carica dati utente target dal backend
      let targetUser = null;
      try {
        if (window.API && window.API.isEnabled && window.API.isEnabled()) {
          const userData = await window.API.getUser(targetUsername);
          if (userData) {
            targetUser = {
              username: userData.username,
              displayName: userData.displayName || userData.username
            };
          }
        }
      } catch (error) {
        console.error('Errore caricamento utente:', error);
      }
      
      // Fallback se non trovato
      if (!targetUser) {
        targetUser = { username: targetUsername, displayName: targetUsername };
      }
      
      // Aggiorna header chat
      const staffRoleId = getStaffRoleFromUsername(targetUsername);
      const staffRoleName = formatStaffRole(staffRoleId);
      const grade = getGradeFromUsername(targetUsername);
      const gradeName = formatGrade(grade);
      const staffRoleBadge = staffRoleId > 0 ? `<span class="dm-chat-badge feed-staff-role-badge" data-staff-role="${staffRoleId}">${staffRoleName}</span>` : '';
      const gradeBadge = `<span class="dm-chat-badge feed-grade-badge" data-grade="${grade}" data-username="${targetUsername}" title="Clicca per vedere il progresso">${gradeName}</span>`;
      
      if (dmChatUsername) {
        const usernameContainer = document.createElement('div');
        usernameContainer.className = 'dm-chat-username-container';
        usernameContainer.innerHTML = `
          <div class="dm-chat-username-text">${targetUser.displayName || targetUser.username}</div>
          <div class="dm-chat-badges">
            ${gradeBadge}
            ${staffRoleBadge}
          </div>
        `;
        dmChatUsername.innerHTML = '';
        dmChatUsername.appendChild(usernameContainer);
      }
      
      if (dmChatAvatar) {
        dmChatAvatar.innerHTML = getUserAvatarForProfile(targetUser);
      }
      
      // Aggiungi event listener per i badge del grado nell'header
      setTimeout(() => {
        const gradeBadgeEl = document.querySelector('#dmChatUsername .feed-grade-badge[data-username]');
        if (gradeBadgeEl) {
          gradeBadgeEl.addEventListener('click', (e) => {
            e.stopPropagation(); // Evita che si apra il profilo
            const username = gradeBadgeEl.getAttribute('data-username');
            if (username) {
              showGradeProgress(username);
            }
          });
        }
      }, 10);
      
      // Carica messaggi DM dal backend
      let conversationDMs = [];
      
      if (window.API && window.API.isEnabled && window.API.isEnabled()) {
        try {
          const dmData = await window.API.getDM(targetUsername);
          if (dmData && dmData.messages && Array.isArray(dmData.messages)) {
            // Converti formato backend a formato frontend
            conversationDMs = dmData.messages.map(msg => ({
              id: msg.id,
              from: msg.sender,
              to: msg.sender === currentUsername ? targetUsername : currentUsername,
              text: msg.text || '',
              time: msg.timestamp,
              media: msg.media || null,
              selfDestruct: msg.selfDestruct || { enabled: false },
              selfDestructTime: msg.selfDestruct && msg.selfDestruct.expiresAt ? msg.selfDestruct.expiresAt : null,
              read: msg.read || false
            })).sort((a, b) => (a.time || 0) - (b.time || 0));
            
            // Segna messaggi come letti
            try {
              await window.API.markDMRead(targetUsername);
            } catch (error) {
              console.error('Errore segnatura messaggi come letti:', error);
            }
          }
        } catch (error) {
          console.error('Errore caricamento DM:', error);
          dmChatMessages.innerHTML = '<p style="color: rgba(255,255,255,0.5); text-align: center; padding: 40px;">Errore nel caricamento dei messaggi. Verifica la connessione al backend.</p>';
          return;
        }
      } else {
        dmChatMessages.innerHTML = '<p style="color: rgba(255,193,7,0.8); text-align: center; padding: 40px;">Backend non disponibile. Configura il backend in backend-config.html</p>';
        return;
      }
      
      // Mostra messaggi
      dmChatMessages.innerHTML = '';
      if (conversationDMs.length === 0) {
        dmChatMessages.innerHTML = '<p style="color: rgba(255,255,255,0.5); text-align: center; padding: 40px;">Nessun messaggio. Inizia la conversazione!</p>';
      } else {
        conversationDMs.forEach(dm => {
          const isSent = dm.from === currentUsername || dm.from === currentUsername.toLowerCase();
          
          // Controlla se il messaggio è scaduto (autodistruttivo)
          if (dm.selfDestruct && dm.selfDestructTime) {
            const now = Date.now();
            if (now > dm.selfDestructTime) {
              // Messaggio scaduto, salta
              return;
            }
          }
          
          const senderUsername = isSent ? currentUsername : targetUsername;
          const senderUser = isSent ? getCurrentUser() : targetUser;
          const displayName = senderUser ? (senderUser.displayName || senderUser.username) : senderUsername;
          const avatar = getUserAvatarForProfile(senderUser || { username: senderUsername });
          
          const messageDiv = document.createElement('div');
          const messageId = dm.id || `${dm.time}_${dm.from}_${dm.to}`;
          messageDiv.className = `dm-message ${isSent ? 'sent' : ''} ${dm.selfDestruct ? 'self-destruct' : ''} ${dm.edited ? 'edited' : ''}`;
          messageDiv.setAttribute('data-dm-id', messageId);
          
          let timerHtml = '';
          if (dm.selfDestruct) {
            if (dm.selfDestructTime) {
              // Timer attivo (messaggio letto o inviato)
              const remaining = Math.max(0, Math.ceil((dm.selfDestructTime - Date.now()) / 1000));
              timerHtml = `<div class="dm-message-timer">💣 ${remaining}s</div>`;
            } else if (!isSent) {
              // Messaggio ricevuto non ancora letto (non dovrebbe succedere, ma per sicurezza)
              timerHtml = `<div class="dm-message-timer">💣 In attesa...</div>`;
            } else {
              // Messaggio inviato non ancora letto
              timerHtml = `<div class="dm-message-timer">💣 Non letto</div>`;
            }
          }
          
          // Pulsanti azione solo per messaggi inviati e non autodistruttivi
          let actionsHtml = '';
          if (isSent && !dm.selfDestruct) {
            actionsHtml = `
              <div class="dm-message-actions">
                <button class="dm-message-action-btn edit-btn" data-message-id="${messageId}">Modifica</button>
                <button class="dm-message-action-btn delete delete-btn" data-message-id="${messageId}">Elimina</button>
              </div>
            `;
          }
          
          const editedLabel = dm.edited ? ' <span style="color: rgba(255,255,255,0.5); font-size: 0.7rem; font-style: italic;">(modificato)</span>' : '';
          
          // HTML per media (foto/video/audio)
          let mediaHtml = '';
          if (dm.media) {
            if (dm.media.type === 'image') {
              mediaHtml = `<div class="dm-message-media"><img src="${dm.media.data}" alt="Immagine" onclick="window.open('${dm.media.data}', '_blank')"></div>`;
            } else if (dm.media.type === 'video') {
              mediaHtml = `<div class="dm-message-media"><video src="${dm.media.data}" controls></video></div>`;
            } else if (dm.media.type === 'audio') {
              mediaHtml = `<div class="dm-message-media"><audio src="${dm.media.data}" controls></audio></div>`;
            }
          }
          
          messageDiv.innerHTML = `
            <div class="dm-message-avatar">${avatar}</div>
            <div class="dm-message-content">
              ${mediaHtml}
              ${dm.text ? `<div class="dm-message-text">${dm.text}${editedLabel}</div>` : ''}
              ${timerHtml}
              ${actionsHtml}
              <div class="dm-message-time">${formatTime(dm.time || Date.now())}</div>
            </div>
          `;
          dmChatMessages.appendChild(messageDiv);
          
          // Se è autodistruttivo, avvia il timer
          if (dm.selfDestruct && dm.selfDestructTime) {
            startSelfDestructTimer(messageDiv, dm);
          }
          
          // Event listener per modifica e cancellazione (solo per messaggi inviati e non autodistruttivi)
          if (isSent && !dm.selfDestruct) {
            const editBtn = messageDiv.querySelector('.edit-btn');
            const deleteBtn = messageDiv.querySelector('.delete-btn');
            
            if (editBtn) {
              editBtn.addEventListener('click', () => editDMMessage(messageId, currentUsername, targetUsername));
            }
            
            if (deleteBtn) {
              deleteBtn.addEventListener('click', () => deleteDMMessage(messageId, currentUsername, targetUsername));
            }
          }
        });
        
        // Scroll in basso
        dmChatMessages.scrollTop = dmChatMessages.scrollHeight;
      }
      
      // Messaggi già segnati come letti tramite API
      
      // Aggiorna badge nella navigazione
      updateDMNavBadge(currentUsername);
      
      // Aggiorna ultima attività dell'utente corrente
      updateUserActivity(currentUsername);
      
      // Salva conversazione corrente
      localStorage.setItem('currentDMConversation', targetUsername);
      
      // Pulisci eventuali intervalli precedenti
      if (window.dmStatusInterval) {
        clearInterval(window.dmStatusInterval);
        window.dmStatusInterval = null;
      }
      
      // Event listener per aprire profilo cliccando sull'header
      const dmChatUserInfo = document.getElementById('dmChatUserInfo');
      if (dmChatUserInfo) {
        // Salva username come attributo data per riferimento
        dmChatUserInfo.setAttribute('data-target-username', targetUsername);
        
        // Rimuovi event listener precedenti clonando l'elemento
        const newDmChatUserInfo = dmChatUserInfo.cloneNode(true);
        dmChatUserInfo.parentNode.replaceChild(newDmChatUserInfo, dmChatUserInfo);
        
        // Riassegna l'ID principale
        newDmChatUserInfo.id = 'dmChatUserInfo';
        
        // Riassegna gli ID agli elementi interni e ripristina il contenuto
        const newAvatar = newDmChatUserInfo.querySelector('#dmChatAvatar');
        const newUsername = newDmChatUserInfo.querySelector('#dmChatUsername');
        const newStatus = newDmChatUserInfo.querySelector('#dmChatStatus');
        if (newAvatar) {
          newAvatar.id = 'dmChatAvatar';
          newAvatar.innerHTML = getUserAvatarForProfile(targetUser);
        }
        if (newUsername) {
          newUsername.id = 'dmChatUsername';
          newUsername.innerHTML = `${targetUser.displayName || targetUser.username}`;
        }
        if (newStatus) {
          newStatus.id = 'dmChatStatus';
        }
        
        // Aggiorna lo stato immediatamente e dopo il clone
        updateDMUserStatus(targetUsername);
        setTimeout(() => {
          updateDMUserStatus(targetUsername);
          startStatusUpdateInterval(targetUsername);
        }, 200);
        
        // Aggiungi nuovo event listener
        newDmChatUserInfo.setAttribute('data-target-username', targetUsername);
        newDmChatUserInfo.addEventListener('click', function() {
          const username = this.getAttribute('data-target-username');
          if (username) {
            showUserProfile(username);
          }
        });
      } else {
        // Se l'elemento non esiste, aggiorna comunque lo stato e crea l'intervallo
        updateDMUserStatus(targetUsername);
        startStatusUpdateInterval(targetUsername);
      }
      
      // Setup invio messaggi
      setupDMSend(currentUsername, targetUsername);
      
      // Setup pulsante impostazioni
      const dmSettingsBtn = document.getElementById('dmSettingsBtn');
      if (dmSettingsBtn) {
        dmSettingsBtn.onclick = showDMSettings;
      }
    }
    
    // Funzione per setup invio DM
    function setupDMSend(currentUsername, targetUsername) {
      const dmSendBtn = document.getElementById('dmSendBtn');
      const dmMessageInput = document.getElementById('dmMessageInput');
      const dmMediaInput = document.getElementById('dmMediaInput');
      
      // Variabile per memorizzare il file selezionato
      let selectedMedia = null;
      let mediaPreview = null;
      
      // Funzione per gestire la selezione di file
      if (dmMediaInput) {
        // Rimuovi eventuali event listener precedenti clonando l'elemento
        const newMediaInput = dmMediaInput.cloneNode(true);
        dmMediaInput.parentNode.replaceChild(newMediaInput, dmMediaInput);
        const currentMediaInput = document.getElementById('dmMediaInput');
        
        currentMediaInput.addEventListener('change', function(e) {
          const file = e.target.files[0];
          if (!file) {
            // Se non c'è file, pulisci tutto
            selectedMedia = null;
            if (mediaPreview) {
              mediaPreview.remove();
              mediaPreview = null;
            }
            return;
          }
          
          // Verifica tipo file
          const isImage = file.type.startsWith('image/');
          const isVideo = file.type.startsWith('video/');
          const isAudio = file.type.startsWith('audio/');
          
          if (!isImage && !isVideo && !isAudio) {
            alert('Seleziona solo foto, video o audio!');
            currentMediaInput.value = '';
            selectedMedia = null;
            if (mediaPreview) {
              mediaPreview.remove();
              mediaPreview = null;
            }
            return;
          }
          
          // Verifica dimensione (max 10MB)
          if (file.size > 10 * 1024 * 1024) {
            alert('Il file è troppo grande! Massimo 10MB.');
            currentMediaInput.value = '';
            selectedMedia = null;
            if (mediaPreview) {
              mediaPreview.remove();
              mediaPreview = null;
            }
            return;
          }
          
          // Pulisci anteprima precedente prima di caricare il nuovo file
          if (mediaPreview) {
            mediaPreview.remove();
            mediaPreview = null;
          }
          selectedMedia = null;
          
          // Leggi file come base64
          const reader = new FileReader();
          reader.onload = function(e) {
            selectedMedia = {
              type: isImage ? 'image' : (isVideo ? 'video' : 'audio'),
              data: e.target.result,
              mimeType: file.type,
              name: file.name
            };
            
            console.log('Media selezionato:', selectedMedia.type, selectedMedia.name);
            
            // Mostra anteprima
            showMediaPreview(selectedMedia);
          };
          reader.onerror = function() {
            alert('Errore nel caricamento del file!');
            currentMediaInput.value = '';
            selectedMedia = null;
            if (mediaPreview) {
              mediaPreview.remove();
              mediaPreview = null;
            }
          };
          reader.readAsDataURL(file);
        });
      }
      
      // Funzione per mostrare anteprima media
      function showMediaPreview(media) {
        console.log('showMediaPreview chiamata per:', media.type);
        
        // Rimuovi tutte le anteprime esistenti (sia dalla variabile che dal DOM)
        if (mediaPreview) {
          mediaPreview.remove();
          mediaPreview = null;
        }
        
        // Rimuovi anche eventuali anteprime rimaste nel DOM
        const existingPreviews = document.querySelectorAll('.dm-media-preview');
        existingPreviews.forEach(preview => {
          if (preview.parentElement) {
            preview.remove();
          }
        });
        
        // Crea nuova anteprima
        mediaPreview = document.createElement('div');
        mediaPreview.className = 'dm-media-preview';
        let mediaElement = '';
        if (media.type === 'image') {
          mediaElement = `<img src="${media.data}" alt="Anteprima">`;
        } else if (media.type === 'video') {
          mediaElement = `<video src="${media.data}" controls></video>`;
        } else if (media.type === 'audio') {
          mediaElement = `<div class="audio-icon">🎵</div><audio src="${media.data}" controls></audio>`;
        }
        mediaPreview.innerHTML = `
          ${mediaElement}
          <button class="dm-media-preview-remove">✕</button>
        `;
        
        console.log('Anteprima creata:', mediaPreview);
        
        // Aggiungi event listener per rimuovere
        const removeBtn = mediaPreview.querySelector('.dm-media-preview-remove');
        if (removeBtn) {
          removeBtn.addEventListener('click', function() {
            if (mediaPreview && mediaPreview.parentElement) {
              mediaPreview.remove();
            }
            selectedMedia = null;
            mediaPreview = null;
            const currentMediaInput = document.getElementById('dmMediaInput');
            if (currentMediaInput) currentMediaInput.value = '';
            
            // Rimuovi anche eventuali anteprime rimaste nel DOM
            const existingPreviews = document.querySelectorAll('.dm-media-preview');
            existingPreviews.forEach(preview => {
              if (preview.parentElement) {
                preview.remove();
              }
            });
          });
        }
        
        // Inserisci dentro l'input container, a destra dell'input text
        const inputContainer = document.querySelector('.dm-chat-input-container');
        if (inputContainer) {
          // Rimuovi eventuali anteprime esistenti nel container
          const existingPreview = inputContainer.querySelector('.dm-media-preview');
          if (existingPreview) {
            existingPreview.remove();
          }
          
          // Inserisci l'anteprima prima del bottone invio (se esiste), altrimenti alla fine
          const dmSendBtn = inputContainer.querySelector('#dmSendBtn');
          if (dmSendBtn) {
            inputContainer.insertBefore(mediaPreview, dmSendBtn);
          } else {
            // Se non c'è il bottone, inserisci dopo l'input options o alla fine
            const dmInputOptions = inputContainer.querySelector('.dm-input-options');
            if (dmInputOptions) {
              inputContainer.insertBefore(mediaPreview, dmInputOptions.nextSibling);
            } else {
              inputContainer.appendChild(mediaPreview);
            }
          }
          
          // Forza il rendering
          mediaPreview.style.display = 'flex';
          console.log('Anteprima inserita nel container:', mediaPreview);
          console.log('Container:', inputContainer);
        } else {
          console.error('Container di input non trovato!');
        }
      }
      
      async function sendDM() {
        if (!dmMessageInput) return;
        
        const text = dmMessageInput.value.trim();
        const hasMedia = selectedMedia !== null;
        
        // Deve esserci almeno testo o media
        if (!text && !hasMedia) return;
        
        // Controlla se è un messaggio autodistruttivo
        const selfDestructToggle = document.getElementById('dmSelfDestructToggle');
        const isSelfDestruct = selfDestructToggle && selfDestructToggle.checked;
        
        // Carica impostazioni
        const settings = JSON.parse(localStorage.getItem('dm_settings') || '{}');
        const selfDestructDuration = settings.selfDestructDuration || 60; // default 60 secondi
        
        // Prepara dati messaggio per API
        const messageData = {
          text: text || '',
          media: hasMedia ? selectedMedia : [],
          selfDestruct: isSelfDestruct ? {
            enabled: true,
            duration: selfDestructDuration
          } : { enabled: false }
        };
        
        // Invia tramite API (SOLO BACKEND)
        if (!window.API || !window.API.isEnabled || !window.API.isEnabled()) {
          alert('Backend non disponibile. Configura il backend in backend-config.html');
          return;
        }
        
        try {
          await window.API.sendDMMessage(targetUsername, messageData);
          
          // Pulisci input, toggle e media
          dmMessageInput.value = '';
          if (selfDestructToggle) selfDestructToggle.checked = false;
          const currentMediaInput = document.getElementById('dmMediaInput');
          if (currentMediaInput) currentMediaInput.value = '';
          selectedMedia = null;
          if (mediaPreview) {
            mediaPreview.remove();
            mediaPreview = null;
          }
          
          // Rimuovi anche eventuali anteprime rimaste nel DOM
          const existingPreviews = document.querySelectorAll('.dm-media-preview');
          existingPreviews.forEach(preview => {
            if (preview.parentElement) {
              preview.remove();
            }
          });
          
          // Aggiorna attività
          updateUserActivity(currentUsername);
          
          // Ricarica conversazione
          await loadDMConversation(currentUsername, targetUsername);
        } catch (error) {
          console.error('Errore invio DM:', error);
          alert('Errore nell\'invio del messaggio: ' + error.message);
        }
      }
      
      // Event listener per il bottone
      if (dmSendBtn) {
        dmSendBtn.onclick = sendDM;
      }
      
      // Event listener per Enter
      if (dmMessageInput) {
        dmMessageInput.onkeypress = (e) => {
          if (e.key === 'Enter') {
            sendDM();
          }
        };
      }
    }
    
    // Funzione per avviare il timer di autodistruzione
    function startSelfDestructTimer(messageDiv, dm) {
      if (!dm.selfDestruct || !dm.selfDestructTime) return;
      
      let glitchApplied = false;
      
      const timerInterval = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(0, Math.ceil((dm.selfDestructTime - now) / 1000));
        const timerEl = messageDiv.querySelector('.dm-message-timer');
        
        if (timerEl) {
          if (remaining > 0) {
            timerEl.textContent = `💣 ${remaining}s`;
          } else {
            timerEl.textContent = '💣 Eliminando...';
            
            // Applica effetto glitch quando scade
            if (!glitchApplied) {
              glitchApplied = true;
              messageDiv.classList.add('glitch-effect');
              
              // Dopo l'effetto glitch, rimuovi il messaggio
              setTimeout(() => {
                clearInterval(timerInterval);
                
                // Rimuovi dal DOM con animazione
                messageDiv.style.opacity = '0';
                messageDiv.style.transform = 'scale(0.8)';
                setTimeout(() => {
                  messageDiv.remove();
                }, 300);
                
                // Rimuovi dal localStorage
                const dms = JSON.parse(localStorage.getItem('dms') || '[]');
                const updatedDms = dms.filter(m => m.id !== dm.id);
                localStorage.setItem('dms', JSON.stringify(updatedDms));
              }, 500); // Durata dell'effetto glitch
            }
          }
        }
        
        // Se scaduto e glitch non ancora applicato (fallback)
        if (now >= dm.selfDestructTime && !glitchApplied) {
          glitchApplied = true;
          messageDiv.classList.add('glitch-effect');
          
          setTimeout(() => {
            clearInterval(timerInterval);
            
            // Rimuovi dal DOM
            messageDiv.style.opacity = '0';
            messageDiv.style.transform = 'scale(0.8)';
            setTimeout(() => {
              messageDiv.remove();
            }, 300);
            
            // Rimuovi dal localStorage
            const dms = JSON.parse(localStorage.getItem('dms') || '[]');
            const updatedDms = dms.filter(m => m.id !== dm.id);
            localStorage.setItem('dms', JSON.stringify(updatedDms));
          }, 500);
        }
      }, 1000);
    }
    
    // Funzione per modificare un messaggio DM
    function editDMMessage(messageId, currentUsername, targetUsername) {
      const messageDiv = document.querySelector(`[data-dm-id="${messageId}"]`);
      if (!messageDiv) return;
      
      const dms = JSON.parse(localStorage.getItem('dms') || '[]');
      const dm = dms.find(m => (m.id || `${m.time}_${m.from}_${m.to}`) === messageId);
      if (!dm || dm.from !== currentUsername || dm.selfDestruct) return;
      
      const messageContent = messageDiv.querySelector('.dm-message-content');
      const messageTextEl = messageDiv.querySelector('.dm-message-text');
      const messageMediaEl = messageDiv.querySelector('.dm-message-media');
      const originalText = dm.text || '';
      const originalMedia = dm.media ? {...dm.media} : null;
      
      // Salva elementi originali per il ripristino
      const oldText = messageTextEl;
      const oldMedia = messageMediaEl;
      const oldActions = messageDiv.querySelector('.dm-message-actions');
      
      // Crea input per il testo
      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.className = 'dm-message-edit-input';
      editInput.value = originalText;
      editInput.placeholder = 'Testo del messaggio...';
      
      // Crea input per il media
      let editMediaInput = null;
      let editMediaPreview = null;
      let newMedia = null;
      let mediaRemoved = false;
      
      if (oldMedia) {
        editMediaInput = document.createElement('input');
        editMediaInput.type = 'file';
        editMediaInput.accept = 'image/*,video/*,audio/*';
        editMediaInput.style.display = 'none';
        editMediaInput.className = 'dm-message-edit-media-input';
        
        // Anteprima media esistente con opzione per rimuoverlo o sostituirlo
        editMediaPreview = document.createElement('div');
        editMediaPreview.className = 'dm-media-preview';
        let mediaElement = '';
        if (originalMedia.type === 'image') {
          mediaElement = `<img src="${originalMedia.data}" alt="Media">`;
        } else if (originalMedia.type === 'video') {
          mediaElement = `<video src="${originalMedia.data}" controls></video>`;
        } else if (originalMedia.type === 'audio') {
          mediaElement = `<div class="audio-icon">🎵</div><audio src="${originalMedia.data}" controls></audio>`;
        }
        editMediaInput.id = `editMediaInput_${messageId}`;
        editMediaPreview.innerHTML = `
          ${mediaElement}
          <button class="dm-media-preview-remove" id="removeMedia_${messageId}">✕ Rimuovi</button>
          <label for="editMediaInput_${messageId}" class="dm-media-btn" style="margin-left: 5px;">Sostituisci</label>
        `;
        
        // Event listener per rimuovere il media
        const removeMediaBtn = editMediaPreview.querySelector(`#removeMedia_${messageId}`);
        if (removeMediaBtn) {
          removeMediaBtn.addEventListener('click', () => {
            mediaRemoved = true;
            newMedia = null; // Segna che il media deve essere rimosso
            editMediaPreview.style.opacity = '0.5';
            editMediaPreview.style.textDecoration = 'line-through';
          });
        }
        
        // Event listener per sostituire il media
        editMediaInput.addEventListener('change', function(e) {
          const file = e.target.files[0];
          if (!file) return;
          
          const isImage = file.type.startsWith('image/');
          const isVideo = file.type.startsWith('video/');
          const isAudio = file.type.startsWith('audio/');
          
          if (!isImage && !isVideo && !isAudio) {
            alert('Seleziona solo foto, video o audio!');
            editMediaInput.value = '';
            return;
          }
          
          if (file.size > 10 * 1024 * 1024) {
            alert('Il file è troppo grande! Massimo 10MB.');
            editMediaInput.value = '';
            return;
          }
          
          const reader = new FileReader();
          reader.onload = function(e) {
            mediaRemoved = false; // Reset flag quando viene selezionato un nuovo file
            newMedia = {
              type: isImage ? 'image' : (isVideo ? 'video' : 'audio'),
              data: e.target.result,
              mimeType: file.type,
              name: file.name
            };
            
            // Aggiorna anteprima e rimuovi stili di rimozione
            editMediaPreview.style.opacity = '1';
            editMediaPreview.style.textDecoration = 'none';
            
            // Aggiorna o sostituisci l'elemento media nell'anteprima
            if (newMedia.type === 'audio') {
              // Per audio, sostituisci tutto il contenuto
              const audioIcon = editMediaPreview.querySelector('.audio-icon');
              const oldMedia = editMediaPreview.querySelector('img, video, audio');
              if (oldMedia) oldMedia.remove();
              if (audioIcon) audioIcon.remove();
              
              const audioIconEl = document.createElement('div');
              audioIconEl.className = 'audio-icon';
              audioIconEl.textContent = '🎵';
              const audioEl = document.createElement('audio');
              audioEl.src = newMedia.data;
              audioEl.controls = true;
              
              const removeBtn = editMediaPreview.querySelector('.dm-media-preview-remove');
              const replaceLabel = editMediaPreview.querySelector('label');
              editMediaPreview.insertBefore(audioIconEl, removeBtn);
              editMediaPreview.insertBefore(audioEl, removeBtn);
            } else {
              const previewMedia = editMediaPreview.querySelector('img, video');
              if (previewMedia) {
                if (newMedia.type === 'image') {
                  previewMedia.src = newMedia.data;
                  previewMedia.alt = 'Media';
                } else {
                  previewMedia.src = newMedia.data;
                }
              }
            }
          };
          reader.readAsDataURL(file);
        });
      } else {
        // Se non c'è media, aggiungi opzione per aggiungerne uno
        editMediaInput = document.createElement('input');
        editMediaInput.type = 'file';
        editMediaInput.accept = 'image/*,video/*,audio/*';
        editMediaInput.style.display = 'none';
        editMediaInput.className = 'dm-message-edit-media-input';
        editMediaInput.id = `editMediaInput_${messageId}`;
        
        const addMediaLabel = document.createElement('label');
        addMediaLabel.setAttribute('for', `editMediaInput_${messageId}`);
        addMediaLabel.className = 'dm-media-btn';
        addMediaLabel.textContent = '📎 Aggiungi media';
        addMediaLabel.style.marginBottom = '8px';
        addMediaLabel.style.display = 'inline-block';
        
        editMediaInput.addEventListener('change', function(e) {
          const file = e.target.files[0];
          if (!file) return;
          
          const isImage = file.type.startsWith('image/');
          const isVideo = file.type.startsWith('video/');
          const isAudio = file.type.startsWith('audio/');
          
          if (!isImage && !isVideo && !isAudio) {
            alert('Seleziona solo foto, video o audio!');
            editMediaInput.value = '';
            return;
          }
          
          if (file.size > 10 * 1024 * 1024) {
            alert('Il file è troppo grande! Massimo 10MB.');
            editMediaInput.value = '';
            return;
          }
          
          const reader = new FileReader();
          reader.onload = function(e) {
            newMedia = {
              type: isImage ? 'image' : (isVideo ? 'video' : 'audio'),
              data: e.target.result,
              mimeType: file.type,
              name: file.name
            };
            
            // Crea anteprima
            if (!editMediaPreview) {
              editMediaPreview = document.createElement('div');
              editMediaPreview.className = 'dm-media-preview';
              let mediaElement = '';
              if (newMedia.type === 'image') {
                mediaElement = `<img src="${newMedia.data}" alt="Media">`;
              } else if (newMedia.type === 'video') {
                mediaElement = `<video src="${newMedia.data}" controls></video>`;
              } else if (newMedia.type === 'audio') {
                mediaElement = `<div class="audio-icon">🎵</div><audio src="${newMedia.data}" controls></audio>`;
              }
              editMediaPreview.innerHTML = `
                ${mediaElement}
                <button class="dm-media-preview-remove">✕</button>
              `;
              
              const removeBtn = editMediaPreview.querySelector('.dm-media-preview-remove');
              if (removeBtn) {
                removeBtn.addEventListener('click', () => {
                  editMediaPreview.remove();
                  newMedia = null;
                  editMediaInput.value = '';
                });
              }
              
              addMediaLabel.parentElement.insertBefore(editMediaPreview, addMediaLabel);
            }
          };
          reader.readAsDataURL(file);
        });
      }
      
      const editActions = document.createElement('div');
      editActions.className = 'dm-message-edit-actions';
      editActions.innerHTML = `
        <button class="dm-message-edit-btn save">Salva</button>
        <button class="dm-message-edit-btn cancel">Annulla</button>
      `;
      
      // Sostituisci il contenuto
      if (oldMedia) {
        oldMedia.replaceWith(editMediaPreview);
        messageContent.insertBefore(editMediaInput, editMediaPreview);
      } else if (editMediaInput) {
        const addMediaLabel = document.createElement('label');
        addMediaLabel.setAttribute('for', `editMediaInput_${messageId}`);
        addMediaLabel.className = 'dm-media-btn';
        addMediaLabel.textContent = '📎 Aggiungi media';
        addMediaLabel.style.marginBottom = '8px';
        addMediaLabel.style.display = 'inline-block';
        messageContent.insertBefore(editMediaInput, oldText);
        messageContent.insertBefore(addMediaLabel, oldText);
      }
      
      if (oldText) {
        oldText.replaceWith(editInput);
      } else {
        messageContent.insertBefore(editInput, editActions);
      }
      
      if (oldActions) oldActions.replaceWith(editActions);
      
      // Focus sull'input
      editInput.focus();
      editInput.select();
      
      // Event listener per salvare
      const saveBtn = editActions.querySelector('.save');
      saveBtn.addEventListener('click', () => {
        const newText = editInput.value.trim();
        const hasChanges = (newText !== originalText) || (newMedia !== null) || mediaRemoved;
        
        if (hasChanges) {
          // Aggiorna il messaggio
          if (newText !== originalText) {
            dm.text = newText;
          }
          
          // Gestisci media
          if (newMedia) {
            // Nuovo media selezionato
            dm.media = newMedia;
          } else if (mediaRemoved) {
            // Media rimosso
            delete dm.media;
          }
          // Se newMedia è null e non è stato rimosso, mantieni il media originale
          
          // Se non c'è né testo né media, non salvare
          if (!dm.text && !dm.media) {
            alert('Il messaggio deve contenere almeno testo o media!');
            return;
          }
          
          // Modifica non supportata dal backend - disabilitata
          alert('La modifica dei messaggi DM non è ancora supportata. Questa funzionalità sarà disponibile a breve.');
          return;
          
          // Ricarica la conversazione
          // await loadDMConversation(currentUsername, targetUsername);
        } else {
          // Annulla se non ci sono cambiamenti
          if (oldText) editInput.replaceWith(oldText);
          if (oldMedia) {
            if (editMediaPreview) editMediaPreview.replaceWith(oldMedia);
          } else if (editMediaPreview) {
            editMediaPreview.remove();
          }
          if (editMediaInput) editMediaInput.remove();
          const addMediaLabel = messageContent.querySelector('label[for^="editMediaInput"]');
          if (addMediaLabel) addMediaLabel.remove();
          editActions.replaceWith(oldActions || document.createElement('div'));
        }
      });
      
      // Event listener per annullare
      const cancelBtn = editActions.querySelector('.cancel');
      cancelBtn.addEventListener('click', () => {
        if (oldText) editInput.replaceWith(oldText);
        if (oldMedia) {
          if (editMediaPreview) editMediaPreview.replaceWith(oldMedia);
        } else if (editMediaPreview) {
          editMediaPreview.remove();
        }
        if (editMediaInput) editMediaInput.remove();
        const addMediaLabel = messageContent.querySelector('label[for^="editMediaInput"]');
        if (addMediaLabel) addMediaLabel.remove();
        editActions.replaceWith(oldActions || document.createElement('div'));
      });
      
      // Salva con Enter, annulla con Escape
      editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          saveBtn.click();
        } else if (e.key === 'Escape') {
          cancelBtn.click();
        }
      });
    }
    
    // Funzione per cancellare un messaggio DM
    async function deleteDMMessage(messageId, currentUsername, targetUsername) {
      if (!confirm('Sei sicuro di voler eliminare questo messaggio?')) return;
      
      // Eliminazione non supportata dal backend - disabilitata
      alert('L\'eliminazione dei messaggi DM non è ancora supportata. Questa funzionalità sarà disponibile a breve.');
      return;
    }
    
    // Funzione per aggiornare l'ultima attività dell'utente
    function updateUserActivity(username) {
      const userActivity = JSON.parse(localStorage.getItem('user_activity') || '{}');
      userActivity[username] = Date.now();
      localStorage.setItem('user_activity', JSON.stringify(userActivity));
    }
    
    // Funzione per verificare se un utente è online
    function isUserOnline(username) {
      const userActivity = JSON.parse(localStorage.getItem('user_activity') || '{}');
      const lastActivity = userActivity[username];
      
      // Se non c'è attività registrata, non è online
      if (!lastActivity || lastActivity === 0) {
        return false;
      }
      
      const now = Date.now();
      const fiveMinutes = 5 * 60 * 1000; // 5 minuti
      return (now - lastActivity) < fiveMinutes;
    }
    
    // Funzione per ottenere l'ultimo accesso formattato
    function getLastSeen(username) {
      const userActivity = JSON.parse(localStorage.getItem('user_activity') || '{}');
      const lastActivity = userActivity[username] || 0;
      if (!lastActivity) return 'Mai online';
      
      const now = Date.now();
      const diff = now - lastActivity;
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);
      
      if (minutes < 1) return 'Appena ora';
      if (minutes < 60) return `${minutes} minuti fa`;
      if (hours < 24) return `${hours} ${hours === 1 ? 'ora' : 'ore'} fa`;
      if (days < 7) return `${days} ${days === 1 ? 'giorno' : 'giorni'} fa`;
      
      // Se più di 7 giorni, mostra la data
      const date = new Date(lastActivity);
      return `Ultimo accesso: ${date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
    }
    
    // Funzione per avviare l'aggiornamento periodico dello stato
    function startStatusUpdateInterval(targetUsername) {
      // Pulisci eventuali intervalli precedenti
      if (window.dmStatusInterval) {
        clearInterval(window.dmStatusInterval);
        window.dmStatusInterval = null;
      }
      
      // Aggiorna lo stato ogni 5 secondi
      window.dmStatusInterval = setInterval(() => {
        const currentConv = localStorage.getItem('currentDMConversation');
        
        // Se la conversazione è ancora aperta, aggiorna
        if (currentConv === targetUsername) {
          updateDMUserStatus(targetUsername);
        } else {
          // Se la conversazione è cambiata, ferma l'intervallo
          clearInterval(window.dmStatusInterval);
          window.dmStatusInterval = null;
        }
      }, 5000); // Aggiorna ogni 5 secondi
    }
    
    // Funzione per aggiornare lo stato nella chat DM
    function updateDMUserStatus(targetUsername) {
      // Cerca l'elemento in vari modi
      let dmChatStatus = document.getElementById('dmChatStatus');
      
      // Se non trova per ID, cerca per classe dentro dmChatUserInfo
      if (!dmChatStatus) {
        const chatUserInfo = document.getElementById('dmChatUserInfo');
        if (chatUserInfo) {
          dmChatStatus = chatUserInfo.querySelector('.dm-chat-status');
          if (dmChatStatus && !dmChatStatus.id) {
            dmChatStatus.id = 'dmChatStatus';
          }
        }
      }
      
      // Se ancora non trova, cerca direttamente nel container della chat
      if (!dmChatStatus) {
        const chatContainer = document.getElementById('dmChatContainer');
        if (chatContainer) {
          dmChatStatus = chatContainer.querySelector('.dm-chat-status');
          if (dmChatStatus && !dmChatStatus.id) {
            dmChatStatus.id = 'dmChatStatus';
          }
        }
      }
      
      if (!dmChatStatus) return;
      
      if (isUserOnline(targetUsername)) {
        dmChatStatus.textContent = 'Online';
        dmChatStatus.style.color = 'rgba(0, 230, 209, 1)';
      } else {
        const lastSeen = getLastSeen(targetUsername);
        dmChatStatus.textContent = lastSeen;
        dmChatStatus.style.color = 'rgba(255, 255, 255, 0.5)';
      }
    }
    
    // Funzione per mostrare le impostazioni DM
    function showDMSettings() {
      const settings = JSON.parse(localStorage.getItem('dm_settings') || '{}');
      
      const modal = document.createElement('div');
      modal.className = 'dm-settings-modal';
      modal.innerHTML = `
        <div class="dm-settings-modal-content">
          <button class="dm-settings-close">✕</button>
          <h2 class="dm-settings-title">Impostazioni Chat</h2>
          
          <div class="dm-settings-option">
            <div class="dm-settings-option-label">
              <span>Pulizia automatica chat vecchie</span>
              <div class="dm-settings-toggle ${settings.autoCleanupChats ? 'active' : ''}" id="autoCleanupToggle"></div>
            </div>
            <input type="number" id="autoCleanupDays" class="dm-settings-input" 
                   value="${settings.autoCleanupDays || 30}" 
                   placeholder="Giorni" min="1" max="365" style="${settings.autoCleanupChats ? '' : 'opacity: 0.5; pointer-events: none;'}">
            <div class="dm-settings-hint">Elimina automaticamente le chat più vecchie del numero di giorni specificato</div>
          </div>
          
          <div class="dm-settings-option">
            <div class="dm-settings-option-label">
              <span>Durata messaggi autodistruttivi</span>
            </div>
            <select id="selfDestructDuration" class="dm-settings-input">
              <option value="30" ${settings.selfDestructDuration === 30 ? 'selected' : ''}>30 secondi</option>
              <option value="60" ${settings.selfDestructDuration === 60 || !settings.selfDestructDuration ? 'selected' : ''}>1 minuto</option>
              <option value="300" ${settings.selfDestructDuration === 300 ? 'selected' : ''}>5 minuti</option>
              <option value="900" ${settings.selfDestructDuration === 900 ? 'selected' : ''}>15 minuti</option>
              <option value="1800" ${settings.selfDestructDuration === 1800 ? 'selected' : ''}>30 minuti</option>
              <option value="3600" ${settings.selfDestructDuration === 3600 ? 'selected' : ''}>1 ora</option>
            </select>
            <div class="dm-settings-hint">Tempo prima che i messaggi autodistruttivi vengano eliminati</div>
          </div>
          
          <button class="dm-send-btn" id="saveDMSettings" style="width: 100%; margin-top: 20px;">Salva Impostazioni</button>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      // Event listener per toggle pulizia automatica
      const autoCleanupToggle = modal.querySelector('#autoCleanupToggle');
      const autoCleanupDaysInput = modal.querySelector('#autoCleanupDays');
      
      autoCleanupToggle.addEventListener('click', () => {
        autoCleanupToggle.classList.toggle('active');
        const isEnabled = autoCleanupToggle.classList.contains('active');
        if (isEnabled) {
          autoCleanupDaysInput.style.opacity = '1';
          autoCleanupDaysInput.style.pointerEvents = 'auto';
        } else {
          autoCleanupDaysInput.style.opacity = '0.5';
          autoCleanupDaysInput.style.pointerEvents = 'none';
        }
      });
      
      // Event listener per salvare
      const saveBtn = modal.querySelector('#saveDMSettings');
      saveBtn.addEventListener('click', () => {
        const autoCleanup = autoCleanupToggle.classList.contains('active');
        const autoCleanupDays = parseInt(autoCleanupDaysInput.value) || 30;
        const selfDestructDuration = parseInt(modal.querySelector('#selfDestructDuration').value) || 60;
        
        const newSettings = {
          autoCleanupChats: autoCleanup,
          autoCleanupDays: Math.max(1, Math.min(365, autoCleanupDays)),
          selfDestructDuration: parseInt(selfDestructDuration) || 60
        };
        
        localStorage.setItem('dm_settings', JSON.stringify(newSettings));
        modal.remove();
        
        // Avvia pulizia se abilitata
        if (autoCleanup) {
          cleanupOldChats();
        }
      });
      
      // Event listener per chiudere
      const closeBtn = modal.querySelector('.dm-settings-close');
      closeBtn.addEventListener('click', () => modal.remove());
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
      });
    }
    
    // Funzione per pulire i messaggi scaduti
    function cleanupExpiredMessages() {
      const dms = JSON.parse(localStorage.getItem('dms') || '[]');
      const now = Date.now();
      const updatedDms = dms.filter(dm => {
        if (dm.selfDestruct && dm.selfDestructTime) {
          return now < dm.selfDestructTime;
        }
        return true;
      });
      
      if (updatedDms.length !== dms.length) {
        localStorage.setItem('dms', JSON.stringify(updatedDms));
      }
    }
    
    // Funzione per pulire le chat vecchie
    function cleanupOldChats() {
      const settings = JSON.parse(localStorage.getItem('dm_settings') || '{}');
      if (!settings.autoCleanupChats) return;
      
      const days = settings.autoCleanupDays || 30;
      const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000);
      
      const dms = JSON.parse(localStorage.getItem('dms') || '[]');
      const updatedDms = dms.filter(dm => {
        return (dm.time || 0) > cutoffTime;
      });
      
      if (updatedDms.length !== dms.length) {
        localStorage.setItem('dms', JSON.stringify(updatedDms));
        // Ricarica conversazioni se siamo nella tab DM
        const currentUser = getCurrentUser();
        if (currentUser) {
          const dmTab = document.querySelector('[data-tab="dm"]');
          if (dmTab && dmTab.classList.contains('active')) {
            loadDMConversations(currentUser.username);
          }
        }
      }
    }
    
    // Funzione per caricare lista conversazioni DM
    function loadDMConversations(currentUsername) {
      const dmConversations = document.getElementById('dmConversations');
      if (!dmConversations) return;
      
      const dms = JSON.parse(localStorage.getItem('dms') || '[]');
      const now = Date.now();
      
      // Filtra messaggi scaduti
      const validDms = dms.filter(dm => {
        if (dm.selfDestruct && dm.selfDestructTime) {
          return now < dm.selfDestructTime;
        }
        return true;
      });
      
      // Raggruppa per conversazione
      const conversations = {};
      validDms.forEach(dm => {
        const otherUser = dm.from === currentUsername ? dm.to : dm.from;
        if (!conversations[otherUser]) {
          conversations[otherUser] = [];
        }
        conversations[otherUser].push(dm);
      });
      
      // Ordina per ultimo messaggio
      const sortedConversations = Object.keys(conversations).sort((a, b) => {
        const lastMsgA = conversations[a][conversations[a].length - 1];
        const lastMsgB = conversations[b][conversations[b].length - 1];
        return (lastMsgB.time || 0) - (lastMsgA.time || 0);
      });
      
      dmConversations.innerHTML = '';
      if (sortedConversations.length === 0) {
        dmConversations.innerHTML = '<p class="search-placeholder">Nessuna conversazione. Cerca un utente e invia un messaggio!</p>';
        return;
      }
      
      sortedConversations.forEach(otherUsername => {
        const conversationDMs = conversations[otherUsername];
        const lastDM = conversationDMs[conversationDMs.length - 1];
        
        // Calcola messaggi non letti
        const readStatus = JSON.parse(localStorage.getItem('dm_read_status') || '{}');
        const lastReadTime = readStatus[`${currentUsername}_${otherUsername}`] || 0;
        const unreadCount = conversationDMs.filter(dm => {
          // Conta solo i messaggi ricevuti (non inviati) dopo l'ultimo messaggio letto
          return dm.to === currentUsername && (dm.time || 0) > lastReadTime;
        }).length;
        
        // Carica dati utente
        let otherUser = null;
        if (otherUsername === 'admin') {
          const adminData = localStorage.getItem('admin_profile');
          if (adminData) {
            otherUser = JSON.parse(adminData);
          } else {
            otherUser = { username: 'admin', displayName: 'Admin' };
          }
        } else {
          const users = JSON.parse(localStorage.getItem('users') || '[]');
          otherUser = users.find(u => u.username === otherUsername);
          if (!otherUser) {
            otherUser = { username: otherUsername, displayName: otherUsername };
          }
        }
        
        const displayName = otherUser.displayName || otherUser.username;
        const avatar = getUserAvatarForProfile(otherUser);
        const staffRoleId = getStaffRoleFromUsername(otherUsername);
        const staffRoleName = formatStaffRole(staffRoleId);
        const grade = getGradeFromUsername(otherUsername);
        const gradeName = formatGrade(grade);
        const staffRoleBadge = staffRoleId > 0 ? `<span class="dm-grade-badge feed-staff-role-badge" data-staff-role="${staffRoleId}">${staffRoleName}</span>` : '';
        const gradeBadge = `<span class="dm-grade-badge feed-grade-badge" data-grade="${grade}" data-username="${otherUsername}" title="Clicca per vedere il progresso">${gradeName}</span>`;
        
        const conversationItem = document.createElement('div');
        conversationItem.className = 'dm-conversation-item';
        conversationItem.setAttribute('data-username', otherUsername);
        conversationItem.innerHTML = `
          <div class="dm-conversation-avatar">${avatar}</div>
          <div class="dm-conversation-info">
            <div class="dm-conversation-name-container">
              <div class="dm-conversation-name">
                ${displayName}
                ${unreadCount > 0 ? `<span class="dm-unread-badge">${unreadCount}</span>` : ''}
              </div>
              <div class="dm-conversation-badges">
                ${gradeBadge}
                ${staffRoleBadge}
              </div>
            </div>
            <div class="dm-conversation-preview">${lastDM.text}</div>
          </div>
          <div class="dm-conversation-time">${formatTime(lastDM.time || Date.now())}</div>
        `;
        
        conversationItem.addEventListener('click', () => {
          openDMConversation(otherUsername);
        });
        
        // Aggiungi event listener per i badge del grado
        setTimeout(() => {
          const gradeBadge = conversationItem.querySelector('.feed-grade-badge[data-username]');
          if (gradeBadge) {
            gradeBadge.addEventListener('click', (e) => {
              e.stopPropagation(); // Evita che si apra la conversazione
              const username = gradeBadge.getAttribute('data-username');
              if (username) {
                showGradeProgress(username);
              }
            });
          }
        }, 10);
        
        dmConversations.appendChild(conversationItem);
      });
      
      // Aggiorna badge nella navigazione
      updateDMNavBadge(currentUsername);
    }
    
    // Funzione per aggiornare il badge nella navigazione DM
    function updateDMNavBadge(currentUsername) {
      const dmNavBadge = document.getElementById('dmNavBadge');
      if (!dmNavBadge) return;
      
      const dms = JSON.parse(localStorage.getItem('dms') || '[]');
      const readStatus = JSON.parse(localStorage.getItem('dm_read_status') || '{}');
      
      // Raggruppa per conversazione
      const conversations = {};
      dms.forEach(dm => {
        const otherUser = dm.from === currentUsername ? dm.to : dm.from;
        if (!conversations[otherUser]) {
          conversations[otherUser] = [];
        }
        conversations[otherUser].push(dm);
      });
      
      // Calcola totale messaggi non letti
      let totalUnread = 0;
      Object.keys(conversations).forEach(otherUsername => {
        const conversationDMs = conversations[otherUsername];
        const lastReadTime = readStatus[`${currentUsername}_${otherUsername}`] || 0;
        const unreadCount = conversationDMs.filter(dm => {
          return dm.to === currentUsername && (dm.time || 0) > lastReadTime;
        }).length;
        totalUnread += unreadCount;
      });
      
      // Aggiorna badge
      if (totalUnread > 0) {
        dmNavBadge.textContent = totalUnread > 99 ? '99+' : totalUnread;
        dmNavBadge.style.display = 'block';
      } else {
        dmNavBadge.style.display = 'none';
      }
    }
    
    // Setup DM functionality
    function setupDM(user) {
      // Carica conversazioni
      loadDMConversations(user.username);
      // Carica anche i gruppi
      loadGroups(user.username);
      
      // Setup ricerca utenti
      const dmSearchInput = document.getElementById('dmSearchInput');
      const dmSearchBtn = document.querySelector('.dm-search-btn');
      const dmSearchResults = document.getElementById('dmSearchResults');
      
      function searchUsers() {
        if (!dmSearchInput || !dmSearchResults) return;
        
        const query = dmSearchInput.value.trim();
        if (!query) {
          dmSearchResults.style.display = 'none';
          return;
        }
        
        const searchQuery = query.replace(/^@/, '').toLowerCase();
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const results = [];
        
        // Cerca utenti
        users.forEach(usr => {
          const usernameMatch = usr.username.toLowerCase().includes(searchQuery);
          const displayNameMatch = (usr.displayName || usr.username).toLowerCase().includes(searchQuery);
          
          if ((usernameMatch || displayNameMatch) && usr.username !== user.username) {
            results.push(usr);
          }
        });
        
        // Cerca anche admin se la query corrisponde
        if (searchQuery.includes('admin') || 'admin'.includes(searchQuery)) {
          if (user.username !== 'admin') {
            const adminData = localStorage.getItem('admin_profile');
            if (adminData) {
              const admin = JSON.parse(adminData);
              results.push({ username: 'admin', displayName: admin.displayName || 'Admin', role: 'admin' });
            } else {
              results.push({ username: 'admin', displayName: 'Admin', role: 'admin' });
            }
          }
        }
        
        // Mostra risultati
        if (results.length === 0) {
          dmSearchResults.innerHTML = '<p class="search-placeholder" style="padding: 20px; text-align: center;">Nessun utente trovato</p>';
          dmSearchResults.style.display = 'block';
        } else {
          dmSearchResults.innerHTML = results.map(usr => {
            const displayName = usr.displayName || usr.username;
            const avatar = getUserAvatarForProfile(usr);
            const staffRoleId = getStaffRoleFromUsername(usr.username);
            const staffRoleName = formatStaffRole(staffRoleId);
            const grade = getGradeFromUsername(usr.username);
            const gradeName = formatGrade(grade);
            const staffRoleBadge = staffRoleId > 0 ? `<span class="dm-grade-badge feed-staff-role-badge" data-staff-role="${staffRoleId}">${staffRoleName}</span>` : '';
            const gradeBadge = `<span class="dm-grade-badge feed-grade-badge" data-grade="${grade}" data-username="${usr.username}" title="Clicca per vedere il progresso">${gradeName}</span>`;
            return `
              <div class="dm-search-result-item" data-username="${usr.username}">
                <div class="dm-search-result-avatar">${avatar}</div>
                <div class="dm-search-result-info">
                  <div class="dm-search-result-name-container">
                    <div class="dm-search-result-name">${displayName}</div>
                    <div class="dm-search-result-badges">
                      ${gradeBadge}
                      ${staffRoleBadge}
                    </div>
                  </div>
                  <div class="dm-search-result-username">@${usr.username}</div>
                </div>
              </div>
            `;
          }).join('');
          
          // Event listener per aprire profilo
          setTimeout(() => {
            const resultItems = dmSearchResults.querySelectorAll('.dm-search-result-item');
            resultItems.forEach(item => {
              item.addEventListener('click', () => {
                const targetUsername = item.getAttribute('data-username');
                if (targetUsername) {
                  dmSearchInput.value = '';
                  dmSearchResults.style.display = 'none';
                  showUserProfile(targetUsername);
                }
              });
              
              // Aggiungi event listener per i badge del grado
              const gradeBadge = item.querySelector('.feed-grade-badge[data-username]');
              if (gradeBadge) {
                gradeBadge.addEventListener('click', (e) => {
                  e.stopPropagation(); // Evita che si apra il profilo
                  const username = gradeBadge.getAttribute('data-username');
                  if (username) {
                    showGradeProgress(username);
                  }
                });
              }
            });
          }, 100);
          
          dmSearchResults.style.display = 'block';
        }
      }
      
      if (dmSearchInput) {
        // Debounce per migliorare performance
        const debouncedSearch = AppUtils.debounce(searchUsers, 300);
        dmSearchInput.addEventListener('input', debouncedSearch);
        dmSearchInput.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
            searchUsers();
          }
        });
      }
      
      if (dmSearchBtn) {
        dmSearchBtn.addEventListener('click', searchUsers);
      }
      
      // Back button
      const backBtn = document.querySelector('.dm-back-btn');
      if (backBtn) {
        backBtn.addEventListener('click', () => {
          // Pulisci intervallo stato
          if (window.dmStatusInterval) {
            clearInterval(window.dmStatusInterval);
            window.dmStatusInterval = null;
          }
          
          const conversationsList = document.getElementById('dmConversationsList');
          const chatContainer = document.getElementById('dmChatContainer');
          
          if (conversationsList) conversationsList.style.display = 'block';
          if (chatContainer) chatContainer.style.display = 'none';
          
          localStorage.removeItem('currentDMConversation');
          
          // Nascondi risultati ricerca
          if (dmSearchResults) dmSearchResults.style.display = 'none';
          if (dmSearchInput) dmSearchInput.value = '';
          
          // Ricarica conversazioni
          loadDMConversations(user.username);
          // Ricarica anche i gruppi
          loadGroups(user.username);
          // Aggiorna badge nella navigazione
          updateDMNavBadge(user.username);
        });
      }
    }
    
    // ==================== GROUPS FUNCTIONALITY ====================
    
    // Funzione per inizializzare i gruppi
    function setupGroups(user) {
      // Event listener per creare gruppo - con retry per assicurarsi che l'elemento esista
      function attachCreateGroupBtn() {
        const createGroupBtn = document.getElementById('createGroupBtn');
        if (createGroupBtn) {
          // Rimuovi eventuali listener precedenti
          const newBtn = createGroupBtn.cloneNode(true);
          createGroupBtn.parentNode.replaceChild(newBtn, createGroupBtn);
          
          newBtn.addEventListener('click', () => {
            showCreateGroupModal(user);
          });
          
          // Assicurati che sia visibile
          newBtn.style.display = 'block';
          newBtn.style.visibility = 'visible';
        } else {
          // Retry dopo un breve delay se l'elemento non esiste ancora
          setTimeout(attachCreateGroupBtn, 100);
        }
      }
      
      attachCreateGroupBtn();
      
      // Carica gruppi nella lista
      loadGroups(user.username);
      
      // Aggiorna ricerca per includere gruppi
      const dmSearchInput = document.getElementById('dmSearchInput');
      if (dmSearchInput) {
        const originalSearch = dmSearchInput.oninput;
        dmSearchInput.addEventListener('input', (e) => {
          const query = e.target.value.trim();
          if (query && query.startsWith('@')) {
            searchGroups(query, user);
          }
        });
      }
    }
    
    // Funzione per mostrare modal creazione gruppo
    function showCreateGroupModal(user) {
      const modal = document.createElement('div');
      modal.className = 'create-group-modal';
      modal.innerHTML = `
        <div class="create-group-modal-content">
          <button class="create-group-modal-close">×</button>
          <h2 class="create-group-modal-title">Crea Nuovo Gruppo</h2>
          <form id="createGroupForm">
            <div class="create-group-field">
              <label>Nome Gruppo <span class="required">*</span></label>
              <input type="text" id="groupName" required maxlength="50">
            </div>
            <div class="create-group-field">
              <label>Foto Gruppo (opzionale)</label>
              <input type="file" id="groupPhoto" accept="image/*">
              <img id="groupPhotoPreview" class="create-group-photo-preview" style="display: none;">
            </div>
            <div class="create-group-field">
              <label>Tipo Gruppo <span class="required">*</span></label>
              <div class="create-group-type-select">
                <label class="create-group-type-option" data-type="public">
                  <input type="radio" name="groupType" value="public" checked>
                  <div class="create-group-type-icon">🌐</div>
                  <div class="create-group-type-name">Pubblico</div>
                  <div class="create-group-type-desc">Chiunque può trovarlo</div>
                </label>
                <label class="create-group-type-option" data-type="private">
                  <input type="radio" name="groupType" value="private">
                  <div class="create-group-type-icon">🔒</div>
                  <div class="create-group-type-name">Privato</div>
                  <div class="create-group-type-desc">Solo con invito</div>
                </label>
              </div>
            </div>
            <div class="create-group-field" id="publicUsernameField">
              <label>Username Pubblico <span class="required">*</span></label>
              <input type="text" id="groupUsername" placeholder="@esempio123" maxlength="30" pattern="[a-zA-Z0-9_]+" required>
              <small style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">Solo lettere, numeri e _</small>
            </div>
            <div class="create-group-field">
              <label>Descrizione (opzionale)</label>
              <textarea id="groupDescription" maxlength="200"></textarea>
            </div>
            <div class="create-group-field">
              <label>Aggiungi Membri</label>
              <div class="create-group-members-list" id="groupMembersList">
                ${generateMembersList(user)}
              </div>
            </div>
            <div class="create-group-actions">
              <button type="button" class="create-group-btn-secondary" id="cancelCreateGroup">Annulla</button>
              <button type="submit" class="create-group-btn-primary">Crea Gruppo</button>
            </div>
          </form>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      // Event listeners
      const closeBtn = modal.querySelector('.create-group-modal-close');
      const cancelBtn = modal.querySelector('#cancelCreateGroup');
      const form = modal.querySelector('#createGroupForm');
      const groupTypeRadios = modal.querySelectorAll('input[name="groupType"]');
      const publicUsernameField = modal.querySelector('#publicUsernameField');
      const groupPhotoInput = modal.querySelector('#groupPhoto');
      const groupPhotoPreview = modal.querySelector('#groupPhotoPreview');
      
      // Toggle tipo gruppo
      groupTypeRadios.forEach(radio => {
        radio.addEventListener('change', () => {
          const option = modal.querySelector(`[data-type="${radio.value}"]`);
          modal.querySelectorAll('.create-group-type-option').forEach(opt => opt.classList.remove('selected'));
          option.classList.add('selected');
          const usernameInput = document.getElementById('groupUsername');
          if (radio.value === 'public') {
            publicUsernameField.style.display = 'block';
            if (usernameInput) usernameInput.required = true;
          } else {
            publicUsernameField.style.display = 'none';
            if (usernameInput) {
              usernameInput.required = false;
              usernameInput.value = '';
            }
          }
        });
      });
      
      // Inizializza tipo pubblico
      modal.querySelector('[data-type="public"]').classList.add('selected');
      publicUsernameField.style.display = 'block';
      
      // Preview foto
      if (groupPhotoInput) {
        groupPhotoInput.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
              groupPhotoPreview.src = e.target.result;
              groupPhotoPreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
          }
        });
      }
      
      // Chiudi modal
      const closeModal = () => modal.remove();
      if (closeBtn) closeBtn.addEventListener('click', closeModal);
      if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
      
      // Submit form
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          createGroup(user, modal);
        });
      }
    }
    
    // Funzione per generare lista membri
    function generateMembersList(currentUser) {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const adminData = localStorage.getItem('admin_profile');
      let allUsers = [...users];
      
      if (adminData && currentUser.username !== 'admin') {
        const admin = JSON.parse(adminData);
        allUsers.push({ username: 'admin', displayName: admin.displayName || 'Admin' });
      }
      
      return allUsers
        .filter(u => u.username !== currentUser.username)
        .map(u => {
          const displayName = u.displayName || u.username;
          const avatar = getUserAvatarForProfile(u);
          return `
            <div class="create-group-member-item">
              <input type="checkbox" name="members" value="${u.username}" id="member_${u.username}">
              <label for="member_${u.username}" style="display: flex; align-items: center; gap: 10px; cursor: pointer; flex: 1;">
                <div style="width: 30px; height: 30px; border-radius: 50%; overflow: hidden; flex-shrink: 0;">${avatar}</div>
                <span>${displayName}</span>
              </label>
            </div>
          `;
        }).join('');
    }
    
    // Funzione per creare gruppo
    function createGroup(user, modal) {
      const groupName = document.getElementById('groupName').value.trim();
      const groupType = document.querySelector('input[name="groupType"]:checked').value;
      const groupUsername = document.getElementById('groupUsername').value.trim().replace(/^@/, '');
      const groupDescription = document.getElementById('groupDescription').value.trim();
      const groupPhotoInput = document.getElementById('groupPhoto');
      const selectedMembers = Array.from(modal.querySelectorAll('input[name="members"]:checked')).map(cb => cb.value);
      
      // Validazione
      if (!groupName) {
        alert('Inserisci un nome per il gruppo');
        return;
      }
      
      if (groupType === 'public' && !groupUsername) {
        alert('I gruppi pubblici devono avere un username');
        return;
      }
      
      if (groupType === 'public') {
        // Verifica username univoco
        const groups = JSON.parse(localStorage.getItem('groups') || '[]');
        if (groups.some(g => g.username === groupUsername)) {
          alert('Questo username è già in uso');
          return;
        }
      }
      
      // Leggi foto se presente
      let groupPhoto = null;
      if (groupPhotoInput && groupPhotoInput.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
          groupPhoto = e.target.result;
          finishGroupCreation();
        };
        reader.readAsDataURL(groupPhotoInput.files[0]);
      } else {
        finishGroupCreation();
      }
      
      function finishGroupCreation() {
        // Genera ID univoco
        const groupId = `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Genera link invito per gruppi privati
        const inviteLink = groupType === 'private' 
          ? `invite_${Math.random().toString(36).substr(2, 16)}`
          : null;
        
        // Crea oggetto gruppo
        const group = {
          id: groupId,
          name: groupName,
          photo: groupPhoto,
          type: groupType,
          username: groupType === 'public' ? groupUsername : null,
          description: groupDescription,
          owner: user.username,
          members: [
            { username: user.username, role: 'owner' },
            ...selectedMembers.map(u => ({ username: u, role: 'member' }))
          ],
          inviteLink: inviteLink,
          messages: [],
          createdAt: Date.now()
        };
        
        // Salva gruppo
        const groups = JSON.parse(localStorage.getItem('groups') || '[]');
        groups.push(group);
        localStorage.setItem('groups', JSON.stringify(groups));
        
        // Chiudi modal
        modal.remove();
        
        // Ricarica lista gruppi
        loadGroups(user.username);
        
        // Mostra messaggio di successo
        alert(`Gruppo "${groupName}" creato con successo!`);
      }
    }
    
    // Funzione per caricare gruppi nella lista
    async function loadGroups(currentUsername) {
      const conversations = document.getElementById('dmConversations');
      if (!conversations) {
        // Se l'elemento non esiste ancora, riprova dopo un breve delay
        setTimeout(() => loadGroups(currentUsername), 100);
        return;
      }
      
      let userGroups = [];
      
      // Prova a caricare da API se disponibile
      if (window.API && window.API.isEnabled && window.API.isEnabled()) {
        try {
          const apiGroups = await window.API.getGroups();
          if (apiGroups && apiGroups.length > 0) {
            // Converti formato API a formato frontend
            userGroups = apiGroups.map(g => ({
              id: g.id,
              name: g.name,
              photo: g.photo || null,
              type: g.type,
              username: g.username || null,
              description: g.description || '',
              owner: g.owner || g.members?.find(m => m.role === 'owner')?.username,
              members: g.members || [],
              messages: g.messages || [],
              createdAt: g.createdAt || Date.now()
            }));
          }
        } catch (error) {
          AppUtils.error('Errore caricamento gruppi da API', error);
          // Fallback a localStorage
          const groups = JSON.parse(localStorage.getItem('groups') || '[]');
          userGroups = groups.filter(g => 
            g.members && g.members.some(m => (typeof m === 'string' ? m : m.username) === currentUsername)
          );
        }
      } else {
        // Fallback a localStorage
        const groups = JSON.parse(localStorage.getItem('groups') || '[]');
        userGroups = groups.filter(g => 
          g.members && g.members.some(m => (typeof m === 'string' ? m : m.username) === currentUsername)
        );
      }
      
      // Rimuovi vecchi gruppi dalla lista
      const existingGroups = conversations.querySelectorAll('.dm-conversation-item.group');
      existingGroups.forEach(item => item.remove());
      
      if (userGroups.length === 0) return;
      
      // Ordina per ultimo messaggio
      userGroups.sort((a, b) => {
        const aLastMsg = a.messages && a.messages.length > 0 
          ? Math.max(...a.messages.map(m => m.time || 0))
          : a.createdAt;
        const bLastMsg = b.messages && b.messages.length > 0
          ? Math.max(...b.messages.map(m => m.time || 0))
          : b.createdAt;
        return bLastMsg - aLastMsg;
      });
      
      // Crea elementi gruppo
      userGroups.forEach(group => {
        const lastMessage = group.messages && group.messages.length > 0
          ? group.messages[group.messages.length - 1]
          : null;
        const lastMessageText = lastMessage 
          ? (lastMessage.text || '📎 Media') 
          : 'Nessun messaggio';
        const lastMessageTime = lastMessage 
          ? formatTime(lastMessage.time || Date.now())
          : '';
        const groupAvatar = group.photo 
          ? `<img src="${group.photo}" alt="${group.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`
          : group.name[0].toUpperCase();
        const badgeClass = group.type === 'public' ? 'public' : 'private';
        const badgeText = group.type === 'public' ? 'Pubblico' : 'Privato';
        const membersCount = group.members.length;
        
        const groupItem = document.createElement('div');
        groupItem.className = 'dm-conversation-item group';
        groupItem.setAttribute('data-group-id', group.id);
        groupItem.innerHTML = `
          <div class="dm-conversation-avatar">${groupAvatar}</div>
          <div class="dm-conversation-info">
            <div class="dm-conversation-name">
              ${group.name}
              <span class="group-badge ${badgeClass}">${badgeText}</span>
              <span class="group-members-count">👥 ${membersCount}</span>
            </div>
            <div class="dm-conversation-preview">${lastMessageText}</div>
          </div>
          <div class="dm-conversation-time">${lastMessageTime}</div>
        `;
        
        groupItem.addEventListener('click', () => {
          openGroupChat(group.id, currentUsername);
        });
        
        // Inserisci all'inizio della lista (dopo eventuali conversazioni DM)
        // Se ci sono già conversazioni DM, inserisci dopo la prima, altrimenti all'inizio
        const firstDM = conversations.querySelector('.dm-conversation-item:not(.group)');
        if (firstDM) {
          conversations.insertBefore(groupItem, firstDM);
        } else {
          conversations.insertBefore(groupItem, conversations.firstChild);
        }
      });
    }
    
    // Funzione per aprire chat gruppo
    function openGroupChat(groupId, currentUsername) {
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group) return;
      
      // Verifica che l'utente sia membro
      if (!group.members.some(m => m.username === currentUsername)) {
        alert('Non sei membro di questo gruppo');
        return;
      }
      
      const conversationsList = document.getElementById('dmConversationsList');
      const chatContainer = document.getElementById('dmChatContainer');
      
      if (conversationsList) conversationsList.style.display = 'none';
      if (chatContainer) chatContainer.style.display = 'flex';
      
      // Aggiorna header chat
      const chatAvatar = document.getElementById('dmChatAvatar');
      const chatUsername = document.getElementById('dmChatUsername');
      const chatStatus = document.getElementById('dmChatStatus');
      
      if (chatAvatar) {
        if (group.photo) {
          chatAvatar.innerHTML = `<img src="${group.photo}" alt="${group.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
        } else {
          chatAvatar.innerHTML = group.name[0].toUpperCase();
        }
      }
      
      if (chatUsername) {
        chatUsername.innerHTML = `
          <div class="dm-chat-username-container">
            <div class="dm-chat-username-text">${group.name}</div>
            <div class="dm-chat-badges">
              <span class="group-badge ${group.type === 'public' ? 'public' : 'private'}">${group.type === 'public' ? 'Pubblico' : 'Privato'}</span>
              <span class="group-members-count">👥 ${group.members.length}</span>
            </div>
          </div>
        `;
      }
      
      if (chatStatus) {
        chatStatus.textContent = `${group.members.length} membri`;
      }
      
      // Carica messaggi gruppo
      loadGroupMessages(groupId, currentUsername);
      
      // Setup invio messaggi
      setupGroupSend(groupId, currentUsername);
      
      // Event listener per info gruppo
      const chatUserInfo = document.getElementById('dmChatUserInfo');
      if (chatUserInfo) {
        chatUserInfo.onclick = () => showGroupInfo(groupId, currentUsername);
      }
      
      // Salva gruppo corrente
      localStorage.setItem('currentGroupChat', groupId);
    }
    
    // Funzione per caricare messaggi gruppo
    function loadGroupMessages(groupId, currentUsername) {
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group) return;
      
      const chatMessages = document.getElementById('dmChatMessages');
      if (!chatMessages) return;
      
      chatMessages.innerHTML = '';
      
      if (!group.messages || group.messages.length === 0) {
        chatMessages.innerHTML = '<p style="color: rgba(255,255,255,0.5); text-align: center; padding: 40px;">Nessun messaggio. Inizia la conversazione!</p>';
        return;
      }
      
      // Ordina messaggi per tempo
      const sortedMessages = [...group.messages].sort((a, b) => (a.time || 0) - (b.time || 0));
      
      sortedMessages.forEach(msg => {
        const isSent = msg.from === currentUsername;
        const sender = group.members.find(m => m.username === msg.from);
        const senderName = sender ? (getDisplayNameFromUsername(msg.from) || msg.from) : msg.from;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `dm-message ${isSent ? 'sent' : ''}`;
        messageDiv.setAttribute('data-msg-id', msg.id || `${msg.time}_${msg.from}`);
        
        let mediaHTML = '';
        if (msg.media) {
          if (msg.media.type === 'image') {
            mediaHTML = `<div class="dm-message-media"><img src="${msg.media.url}" alt="Immagine"></div>`;
          } else if (msg.media.type === 'video') {
            mediaHTML = `<div class="dm-message-media"><video src="${msg.media.url}" controls></video></div>`;
          } else if (msg.media.type === 'audio') {
            mediaHTML = `<div class="dm-message-media"><audio src="${msg.media.url}" controls></audio></div>`;
          }
        }
        
        messageDiv.innerHTML = `
          <div class="dm-message-avatar">${getUserAvatarForMessage({ username: msg.from })}</div>
          <div class="dm-message-content">
            ${!isSent ? `<div style="color: #00e6d1; font-size: 0.8rem; margin-bottom: 4px; font-weight: 600;">${senderName}</div>` : ''}
            ${mediaHTML}
            ${msg.text ? `<div class="dm-message-text">${escapeHtml(msg.text)}</div>` : ''}
            <div class="dm-message-time">${formatTime(msg.time || Date.now())}</div>
            ${isSent ? `
              <div class="dm-message-actions">
                <button class="dm-message-action-btn delete" onclick="deleteGroupMessage('${groupId}', '${msg.id || `${msg.time}_${msg.from}`}', '${currentUsername}')">Elimina</button>
              </div>
            ` : ''}
          </div>
        `;
        
        chatMessages.appendChild(messageDiv);
      });
      
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    // Funzione per setup invio messaggi gruppo
    function setupGroupSend(groupId, currentUsername) {
      const sendBtn = document.getElementById('dmSendBtn');
      const messageInput = document.getElementById('dmMessageInput');
      const mediaInput = document.getElementById('dmMediaInput');
      let currentMedia = null;
      
      // Reset media
      if (mediaInput) {
        mediaInput.value = '';
        mediaInput.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
              const type = file.type.startsWith('image/') ? 'image' : 
                          file.type.startsWith('video/') ? 'video' : 'audio';
              currentMedia = { type, url: e.target.result, file: file };
            };
            reader.readAsDataURL(file);
          }
        });
      }
      
      const sendMessage = () => {
        const text = messageInput ? messageInput.value.trim() : '';
        if (!text && !currentMedia) return;
        
        const groups = JSON.parse(localStorage.getItem('groups') || '[]');
        const group = groups.find(g => g.id === groupId);
        if (!group) return;
        
        const message = {
          id: `msg_${Date.now()}_${currentUsername}`,
          from: currentUsername,
          text: text,
          media: currentMedia,
          time: Date.now()
        };
        
        if (!group.messages) group.messages = [];
        group.messages.push(message);
        
        // Salva
        const groupIndex = groups.findIndex(g => g.id === groupId);
        groups[groupIndex] = group;
        localStorage.setItem('groups', JSON.stringify(groups));
        
        // Reset input
        if (messageInput) messageInput.value = '';
        currentMedia = null;
        if (mediaInput) mediaInput.value = '';
        
        // Ricarica messaggi
        loadGroupMessages(groupId, currentUsername);
      };
      
      if (sendBtn) {
        sendBtn.onclick = sendMessage;
      }
      
      if (messageInput) {
        messageInput.onkeypress = (e) => {
          if (e.key === 'Enter') sendMessage();
        };
      }
    }
    
    // Funzione per eliminare messaggio gruppo
    window.deleteGroupMessage = function(groupId, messageId, currentUsername) {
      if (!confirm('Eliminare questo messaggio?')) return;
      
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group) return;
      
      const message = group.messages.find(m => (m.id || `${m.time}_${m.from}`) === messageId);
      if (!message || message.from !== currentUsername) return;
      
      group.messages = group.messages.filter(m => (m.id || `${m.time}_${m.from}`) !== messageId);
      
      const groupIndex = groups.findIndex(g => g.id === groupId);
      groups[groupIndex] = group;
      localStorage.setItem('groups', JSON.stringify(groups));
      
      loadGroupMessages(groupId, currentUsername);
    };
    
    // Funzione per mostrare info gruppo
    function showGroupInfo(groupId, currentUsername) {
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group) return;
      
      const userRole = group.members.find(m => m.username === currentUsername)?.role || 'member';
      const isOwner = userRole === 'owner';
      const isAdmin = userRole === 'admin' || isOwner;
      
      const modal = document.createElement('div');
      modal.className = 'group-info-modal';
      modal.innerHTML = `
        <div class="group-info-modal-content">
          <button class="create-group-modal-close" onclick="this.closest('.group-info-modal').remove()">×</button>
          <div class="group-info-header">
            ${group.photo ? `<img src="${group.photo}" class="group-info-avatar" alt="${group.name}">` : `<div class="group-info-avatar" style="background: linear-gradient(135deg, #ff2fb3, #00e6d1); display: flex; align-items: center; justify-content: center; font-size: 2.5rem; color: #000; font-weight: bold;">${group.name[0].toUpperCase()}</div>`}
            <div class="group-info-name">${group.name}</div>
            ${group.username ? `<div class="group-info-username">@${group.username}</div>` : ''}
            <span class="group-badge ${group.type === 'public' ? 'public' : 'private'}">${group.type === 'public' ? 'Pubblico' : 'Privato'}</span>
          </div>
          ${isOwner ? `
            <div class="group-info-section">
              <div class="group-info-section-title" style="display: flex; justify-content: space-between; align-items: center;">
                <span>Impostazioni Gruppo</span>
                <button onclick="editGroupSettings('${groupId}', '${currentUsername}')" class="group-info-action-btn secondary" style="padding: 6px 12px; font-size: 0.85rem;">✏️ Modifica</button>
              </div>
            </div>
          ` : ''}
          ${group.description ? `
            <div class="group-info-section">
              <div class="group-info-section-title">Descrizione</div>
              <div style="color: rgba(255,255,255,0.8);">${escapeHtml(group.description)}</div>
            </div>
          ` : ''}
          <div class="group-info-section">
            <div class="group-info-section-title">Membri (${group.members.length})</div>
            <div class="group-info-members-list">
              ${group.members.map(m => {
                const displayName = getDisplayNameFromUsername(m.username) || m.username;
                const roleClass = m.role === 'owner' ? 'owner' : m.role === 'admin' ? 'admin' : 'member';
                const roleText = m.role === 'owner' ? '👑 Proprietario' : m.role === 'admin' ? '🛡️ Admin' : '👤 Membro';
                return `
                  <div class="group-info-member-item">
                    <div style="width: 40px; height: 40px; border-radius: 50%; overflow: hidden; flex-shrink: 0;">${getUserAvatarForMessage({ username: m.username })}</div>
                    <div style="flex: 1;">
                      <div style="color: #fff; font-weight: 600;">${displayName}</div>
                      <div style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">@${m.username}</div>
                    </div>
                    <span class="group-info-member-role ${roleClass}">${roleText}</span>
                    ${isAdmin && m.username !== currentUsername && m.role !== 'owner' ? `
                      <div style="display: flex; gap: 5px; margin-left: 10px;">
                        ${m.role === 'admin' ? `
                          <button onclick="removeGroupAdmin('${groupId}', '${m.username}', '${currentUsername}')" class="group-info-action-btn secondary" style="padding: 4px 8px; font-size: 0.75rem;" title="Rimuovi admin">⬇️</button>
                        ` : `
                          <button onclick="promoteToAdmin('${groupId}', '${m.username}', '${currentUsername}')" class="group-info-action-btn secondary" style="padding: 4px 8px; font-size: 0.75rem;" title="Promuovi ad admin">⬆️</button>
                        `}
                        ${isOwner ? `
                          <button onclick="removeGroupMember('${groupId}', '${m.username}', '${currentUsername}')" class="group-info-action-btn danger" style="padding: 4px 8px; font-size: 0.75rem;" title="Rimuovi membro">🗑️</button>
                        ` : ''}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          ${group.type === 'private' && isOwner ? `
            <div class="group-info-section">
              <div class="group-info-section-title">Link Invito</div>
              <div style="display: flex; gap: 10px; align-items: center;">
                <input type="text" id="inviteLinkInput" value="${window.location.origin}?invite=${group.inviteLink}" readonly style="flex: 1; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; color: #fff; font-size: 0.85rem;">
                <button onclick="copyInviteLink('${group.inviteLink}')" class="group-info-action-btn secondary" style="padding: 8px 15px;">Copia</button>
                <button onclick="regenerateInviteLink('${groupId}', '${currentUsername}')" class="group-info-action-btn secondary" style="padding: 8px 15px;">Rigenera</button>
              </div>
            </div>
          ` : ''}
          <div class="group-info-actions">
            ${isAdmin ? `<button class="group-info-action-btn primary" onclick="addGroupMembers('${groupId}', '${currentUsername}')">➕ Aggiungi Membri</button>` : ''}
            ${isOwner ? `<button class="group-info-action-btn secondary" onclick="manageGroupPermissions('${groupId}', '${currentUsername}')">⚙️ Gestisci Permessi</button>` : ''}
            ${isOwner ? `<button class="group-info-action-btn danger" onclick="deleteGroup('${groupId}', '${currentUsername}')">🗑️ Elimina Gruppo</button>` : `<button class="group-info-action-btn danger" onclick="leaveGroup('${groupId}', '${currentUsername}')">👋 Lascia Gruppo</button>`}
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
      });
    }
    
    // Funzioni helper globali per i gruppi
    window.copyInviteLink = function(link) {
      const input = document.getElementById('inviteLinkInput');
      if (input) {
        input.select();
        document.execCommand('copy');
        alert('Link copiato!');
      }
    };
    
    window.regenerateInviteLink = function(groupId, currentUsername) {
      if (!confirm('Rigenerare il link di invito? Il vecchio link non funzionerà più.')) return;
      
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group || group.owner !== currentUsername) return;
      
      group.inviteLink = `invite_${Math.random().toString(36).substr(2, 16)}`;
      
      const groupIndex = groups.findIndex(g => g.id === groupId);
      groups[groupIndex] = group;
      localStorage.setItem('groups', JSON.stringify(groups));
      
      showGroupInfo(groupId, currentUsername);
    };
    
    // Funzione per modificare impostazioni gruppo
    window.editGroupSettings = function(groupId, currentUsername) {
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group || group.owner !== currentUsername) return;
      
      const modal = document.createElement('div');
      modal.className = 'create-group-modal';
      modal.innerHTML = `
        <div class="create-group-modal-content">
          <button class="create-group-modal-close" onclick="this.closest('.create-group-modal').remove()">×</button>
          <h2 class="create-group-modal-title">Modifica Gruppo</h2>
          <form id="editGroupForm">
            <div class="create-group-field">
              <label>Nome Gruppo <span class="required">*</span></label>
              <input type="text" id="editGroupName" value="${escapeHtml(group.name)}" required maxlength="50">
            </div>
            <div class="create-group-field">
              <label>Foto Gruppo</label>
              <input type="file" id="editGroupPhoto" accept="image/*">
              ${group.photo ? `
                <div style="display: flex; align-items: center; gap: 10px; margin-top: 10px;">
                  <img src="${group.photo}" id="editGroupPhotoPreview" class="create-group-photo-preview">
                  <button type="button" onclick="removeGroupPhoto('${groupId}', '${currentUsername}')" class="create-group-btn-secondary" style="padding: 8px 15px; font-size: 0.85rem;">Rimuovi Foto</button>
                </div>
              ` : '<img id="editGroupPhotoPreview" class="create-group-photo-preview" style="display: none;">'}
            </div>
            <div class="create-group-field">
              <label>Descrizione</label>
              <textarea id="editGroupDescription" maxlength="200">${escapeHtml(group.description || '')}</textarea>
            </div>
            ${group.type === 'public' ? `
              <div class="create-group-field">
                <label>Username Pubblico</label>
                <input type="text" id="editGroupUsername" value="${group.username || ''}" maxlength="30" pattern="[a-zA-Z0-9_]+">
                <small style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">Solo lettere, numeri e _</small>
              </div>
            ` : ''}
            <div class="create-group-actions">
              <button type="button" class="create-group-btn-secondary" onclick="this.closest('.create-group-modal').remove()">Annulla</button>
              <button type="submit" class="create-group-btn-primary">Salva Modifiche</button>
            </div>
          </form>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      // Preview foto
      const photoInput = modal.querySelector('#editGroupPhoto');
      const photoPreview = modal.querySelector('#editGroupPhotoPreview');
      if (photoInput) {
        photoInput.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
              photoPreview.src = e.target.result;
              photoPreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
          }
        });
      }
      
      // Submit form
      const form = modal.querySelector('#editGroupForm');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          
          const newName = document.getElementById('editGroupName').value.trim();
          const newDescription = document.getElementById('editGroupDescription').value.trim();
          const newUsername = group.type === 'public' ? document.getElementById('editGroupUsername').value.trim().replace(/^@/, '') : group.username;
          
          if (!newName) {
            alert('Il nome del gruppo è obbligatorio');
            return;
          }
          
          if (group.type === 'public' && newUsername && newUsername !== group.username) {
            // Verifica username univoco
            const existingGroups = JSON.parse(localStorage.getItem('groups') || '[]');
            if (existingGroups.some(g => g.id !== groupId && g.username === newUsername)) {
              alert('Questo username è già in uso');
              return;
            }
          }
          
          // Leggi nuova foto se presente
          let newPhoto = group.photo;
          if (photoInput && photoInput.files[0]) {
            const reader = new FileReader();
            reader.onload = (e) => {
              newPhoto = e.target.result;
              saveGroupChanges();
            };
            reader.readAsDataURL(photoInput.files[0]);
          } else {
            saveGroupChanges();
          }
          
          function saveGroupChanges() {
            group.name = newName;
            group.description = newDescription;
            group.photo = newPhoto;
            if (group.type === 'public') {
              group.username = newUsername || group.username;
            }
            
            const groupIndex = groups.findIndex(g => g.id === groupId);
            groups[groupIndex] = group;
            localStorage.setItem('groups', JSON.stringify(groups));
            
            modal.remove();
            showGroupInfo(groupId, currentUsername);
            loadGroups(currentUsername);
            
            // Aggiorna chat se aperta
            const currentGroupChat = localStorage.getItem('currentGroupChat');
            if (currentGroupChat === groupId) {
              openGroupChat(groupId, currentUsername);
            }
          }
        });
      }
      
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
      });
    };
    
    // Funzione per aggiungere membri
    window.addGroupMembers = function(groupId, currentUsername) {
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group) return;
      
      const userRole = group.members.find(m => m.username === currentUsername)?.role || 'member';
      if (userRole !== 'admin' && userRole !== 'owner') return;
      
      const allUsers = JSON.parse(localStorage.getItem('users') || '[]');
      const adminData = localStorage.getItem('admin_profile');
      let availableUsers = [...allUsers];
      
      if (adminData) {
        const admin = JSON.parse(adminData);
        availableUsers.push({ username: 'admin', displayName: admin.displayName || 'Admin' });
      }
      
      // Filtra utenti già membri
      const existingMembers = group.members.map(m => m.username);
      availableUsers = availableUsers.filter(u => !existingMembers.includes(u.username));
      
      if (availableUsers.length === 0) {
        alert('Tutti gli utenti sono già membri del gruppo');
        return;
      }
      
      const modal = document.createElement('div');
      modal.className = 'create-group-modal';
      modal.innerHTML = `
        <div class="create-group-modal-content">
          <button class="create-group-modal-close" onclick="this.closest('.create-group-modal').remove()">×</button>
          <h2 class="create-group-modal-title">Aggiungi Membri</h2>
          <div class="create-group-members-list" style="max-height: 400px;">
            ${availableUsers.map(u => {
              const displayName = u.displayName || u.username;
              const avatar = getUserAvatarForProfile(u);
              return `
                <div class="create-group-member-item">
                  <input type="checkbox" name="newMembers" value="${u.username}" id="newMember_${u.username}">
                  <label for="newMember_${u.username}" style="display: flex; align-items: center; gap: 10px; cursor: pointer; flex: 1;">
                    <div style="width: 30px; height: 30px; border-radius: 50%; overflow: hidden; flex-shrink: 0;">${avatar}</div>
                    <span>${displayName}</span>
                  </label>
                </div>
              `;
            }).join('')}
          </div>
          <div class="create-group-actions">
            <button type="button" class="create-group-btn-secondary" onclick="this.closest('.create-group-modal').remove()">Annulla</button>
            <button type="button" class="create-group-btn-primary" onclick="confirmAddMembers('${groupId}', '${currentUsername}')">Aggiungi Selezionati</button>
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
      });
    };
    
    window.confirmAddMembers = function(groupId, currentUsername) {
      const modal = document.querySelector('.create-group-modal');
      if (!modal) return;
      
      const selectedMembers = Array.from(modal.querySelectorAll('input[name="newMembers"]:checked')).map(cb => cb.value);
      
      if (selectedMembers.length === 0) {
        alert('Seleziona almeno un membro da aggiungere');
        return;
      }
      
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group) return;
      
      selectedMembers.forEach(username => {
        if (!group.members.some(m => m.username === username)) {
          group.members.push({ username, role: 'member' });
        }
      });
      
      const groupIndex = groups.findIndex(g => g.id === groupId);
      groups[groupIndex] = group;
      localStorage.setItem('groups', JSON.stringify(groups));
      
      modal.remove();
      showGroupInfo(groupId, currentUsername);
      loadGroups(currentUsername);
      
      // Aggiorna chat se aperta
      const currentGroupChat = localStorage.getItem('currentGroupChat');
      if (currentGroupChat === groupId) {
        openGroupChat(groupId, currentUsername);
      }
    };
    
    // Funzione per rimuovere membro
    window.removeGroupMember = function(groupId, memberUsername, currentUsername) {
      if (!confirm(`Rimuovere ${getDisplayNameFromUsername(memberUsername) || memberUsername} dal gruppo?`)) return;
      
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group || group.owner !== currentUsername) return;
      
      const member = group.members.find(m => m.username === memberUsername);
      if (!member || member.role === 'owner') return;
      
      group.members = group.members.filter(m => m.username !== memberUsername);
      
      const groupIndex = groups.findIndex(g => g.id === groupId);
      groups[groupIndex] = group;
      localStorage.setItem('groups', JSON.stringify(groups));
      
      showGroupInfo(groupId, currentUsername);
      loadGroups(currentUsername);
      
      // Aggiorna chat se aperta
      const currentGroupChat = localStorage.getItem('currentGroupChat');
      if (currentGroupChat === groupId) {
        openGroupChat(groupId, currentUsername);
      }
    };
    
    // Funzione per promuovere a admin
    window.promoteToAdmin = function(groupId, memberUsername, currentUsername) {
      if (!confirm(`Promuovere ${getDisplayNameFromUsername(memberUsername) || memberUsername} ad amministratore?`)) return;
      
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group || group.owner !== currentUsername) return;
      
      const member = group.members.find(m => m.username === memberUsername);
      if (!member || member.role === 'owner') return;
      
      member.role = 'admin';
      
      const groupIndex = groups.findIndex(g => g.id === groupId);
      groups[groupIndex] = group;
      localStorage.setItem('groups', JSON.stringify(groups));
      
      showGroupInfo(groupId, currentUsername);
    };
    
    // Funzione per rimuovere admin
    window.removeGroupAdmin = function(groupId, memberUsername, currentUsername) {
      if (!confirm(`Rimuovere i privilegi di amministratore da ${getDisplayNameFromUsername(memberUsername) || memberUsername}?`)) return;
      
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group || group.owner !== currentUsername) return;
      
      const member = group.members.find(m => m.username === memberUsername);
      if (!member || member.role !== 'admin') return;
      
      member.role = 'member';
      
      const groupIndex = groups.findIndex(g => g.id === groupId);
      groups[groupIndex] = group;
      localStorage.setItem('groups', JSON.stringify(groups));
      
      showGroupInfo(groupId, currentUsername);
    };
    
    window.manageGroupPermissions = function(groupId, currentUsername) {
      // Mostra info gruppo con opzioni di gestione permessi già integrate
      showGroupInfo(groupId, currentUsername);
    };
    
    // Funzione per rimuovere foto gruppo
    window.removeGroupPhoto = function(groupId, currentUsername) {
      if (!confirm('Rimuovere la foto del gruppo?')) return;
      
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group || group.owner !== currentUsername) return;
      
      group.photo = null;
      
      const groupIndex = groups.findIndex(g => g.id === groupId);
      groups[groupIndex] = group;
      localStorage.setItem('groups', JSON.stringify(groups));
      
      // Ricarica modal modifica
      const editModal = document.querySelector('.create-group-modal');
      if (editModal) {
        editModal.remove();
        window.editGroupSettings(groupId, currentUsername);
      } else {
        showGroupInfo(groupId, currentUsername);
        loadGroups(currentUsername);
        
        const currentGroupChat = localStorage.getItem('currentGroupChat');
        if (currentGroupChat === groupId) {
          openGroupChat(groupId, currentUsername);
        }
      }
    };
    
    window.leaveGroup = function(groupId, currentUsername) {
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group) return;
      
      const userMember = group.members.find(m => m.username === currentUsername);
      if (!userMember) return;
      
      const isOwner = userMember.role === 'owner';
      const action = isOwner ? 'eliminare' : 'lasciare';
      
      if (!confirm(`Sei sicuro di voler ${action} questo gruppo?`)) return;
      
      if (isOwner) {
        // Elimina gruppo completamente
        const updatedGroups = groups.filter(g => g.id !== groupId);
        localStorage.setItem('groups', JSON.stringify(updatedGroups));
      } else {
        // Rimuovi membro
        group.members = group.members.filter(m => m.username !== currentUsername);
        const groupIndex = groups.findIndex(g => g.id === groupId);
        groups[groupIndex] = group;
        localStorage.setItem('groups', JSON.stringify(groups));
      }
      
      // Chiudi chat se aperta
      const currentGroupChat = localStorage.getItem('currentGroupChat');
      if (currentGroupChat === groupId) {
        const conversationsList = document.getElementById('dmConversationsList');
        const chatContainer = document.getElementById('dmChatContainer');
        if (conversationsList) conversationsList.style.display = 'block';
        if (chatContainer) chatContainer.style.display = 'none';
        localStorage.removeItem('currentGroupChat');
      }
      
      // Ricarica lista
      const currentUser = getCurrentUser();
      if (currentUser) {
        loadDMConversations(currentUser.username);
        loadGroups(currentUser.username);
      }
      
      // Chiudi modal se aperto
      const modal = document.querySelector('.group-info-modal');
      if (modal) modal.remove();
    };
    
    // Funzione per eliminare gruppo (solo per owner)
    window.deleteGroup = function(groupId, currentUsername) {
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group || group.owner !== currentUsername) {
        alert('Solo il proprietario può eliminare il gruppo');
        return;
      }
      
      if (!confirm('Sei sicuro di voler eliminare definitivamente questo gruppo? Questa azione non può essere annullata.')) return;
      
      // Elimina gruppo
      const updatedGroups = groups.filter(g => g.id !== groupId);
      localStorage.setItem('groups', JSON.stringify(updatedGroups));
      
      // Chiudi chat se aperta
      const currentGroupChat = localStorage.getItem('currentGroupChat');
      if (currentGroupChat === groupId) {
        const conversationsList = document.getElementById('dmConversationsList');
        const chatContainer = document.getElementById('dmChatContainer');
        if (conversationsList) conversationsList.style.display = 'block';
        if (chatContainer) chatContainer.style.display = 'none';
        localStorage.removeItem('currentGroupChat');
      }
      
      // Ricarica lista
      const currentUser = getCurrentUser();
      if (currentUser) {
        loadDMConversations(currentUser.username);
        loadGroups(currentUser.username);
      }
      
      // Chiudi modal se aperto
      const modal = document.querySelector('.group-info-modal');
      if (modal) modal.remove();
      
      alert('Gruppo eliminato con successo');
    };
    
    // Funzione per cercare gruppi pubblici
    function searchGroups(query, user) {
      const searchResults = document.getElementById('dmSearchResults');
      if (!searchResults) return;
      
      const searchTerm = query.replace(/^@/, '').toLowerCase();
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const publicGroups = groups.filter(g => 
        g.type === 'public' && 
        (g.username?.toLowerCase().includes(searchTerm) || g.name.toLowerCase().includes(searchTerm))
      );
      
      if (publicGroups.length === 0) {
        searchResults.innerHTML = '<p class="search-placeholder" style="padding: 20px; text-align: center;">Nessun gruppo trovato</p>';
        searchResults.style.display = 'block';
        return;
      }
      
      searchResults.innerHTML = publicGroups.map(group => {
        const isMember = group.members.some(m => m.username === user.username);
        const groupAvatar = group.photo 
          ? `<img src="${group.photo}" alt="${group.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`
          : group.name[0].toUpperCase();
        
        return `
          <div class="dm-search-result-item" data-group-id="${group.id}">
            <div class="dm-search-result-avatar">${groupAvatar}</div>
            <div class="dm-search-result-info">
              <div class="dm-search-result-name">${group.name}</div>
              <div class="dm-search-result-username">@${group.username} • ${group.members.length} membri</div>
            </div>
            ${isMember ? '<span style="color: #00e6d1; font-size: 0.8rem;">Membro</span>' : '<button class="create-group-btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="joinPublicGroup(\'' + group.id + '\', \'' + user.username + '\')">Unisciti</button>'}
          </div>
        `;
      }).join('');
      
      searchResults.style.display = 'block';
      
      // Event listeners
      setTimeout(() => {
        const resultItems = searchResults.querySelectorAll('.dm-search-result-item');
        resultItems.forEach(item => {
          const groupId = item.getAttribute('data-group-id');
          if (groupId) {
            item.addEventListener('click', () => {
              openGroupChat(groupId, user.username);
            });
          }
        });
      }, 100);
    }
    
    window.joinPublicGroup = function(groupId, username) {
      const groups = JSON.parse(localStorage.getItem('groups') || '[]');
      const group = groups.find(g => g.id === groupId);
      if (!group || group.type !== 'public') return;
      
      if (group.members.some(m => m.username === username)) {
        alert('Sei già membro di questo gruppo');
        return;
      }
      
      group.members.push({ username, role: 'member' });
      
      const groupIndex = groups.findIndex(g => g.id === groupId);
      groups[groupIndex] = group;
      localStorage.setItem('groups', JSON.stringify(groups));
      
      loadGroups(username);
      alert('Ti sei unito al gruppo!');
    };
    
    // Funzioni helper
    function escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
    
    function formatTime(timestamp) {
      const date = new Date(timestamp);
      const now = new Date();
      const diff = now - date;
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);
      
      if (minutes < 1) return 'Adesso';
      if (minutes < 60) return `${minutes}m fa`;
      if (hours < 24) return `${hours}h fa`;
      if (days < 7) return `${days}g fa`;
      return date.toLocaleDateString('it-IT');
    }
    
    // ==================== END GROUPS FUNCTIONALITY ====================
    
    // Vendor functionality
    async function loadVendors() {
      const vendorList = document.getElementById('vendorList');
      if (!vendorList) {
        // Retry se l'elemento non esiste ancora
        setTimeout(() => loadVendors(), 100);
        return;
      }
      
      let vendors = [];
      
      // Prova a caricare da API se disponibile
      if (window.API && window.API.isEnabled && window.API.isEnabled()) {
        try {
          const apiVendors = await window.API.getVendors();
          if (apiVendors && apiVendors.length > 0) {
            vendors = apiVendors;
          }
        } catch (error) {
          AppUtils.error('Errore caricamento vendor da API', error);
          // Fallback a localStorage
          vendors = JSON.parse(localStorage.getItem('vendors') || '[]');
        }
      } else {
        // Fallback a localStorage
        vendors = JSON.parse(localStorage.getItem('vendors') || '[]');
      }
      
      if (vendors.length === 0) {
        // Inizializza con Shamano Romano come primo vendor
        const initialVendors = [
          { 
            id: 'vendor_shamano_romano',
            name: 'Shamano Romano', 
            location: 'Roma', 
            rating: 5, 
            verified: true,
            createdAt: Date.now()
          }
        ];
        localStorage.setItem('vendors', JSON.stringify(initialVendors));
        vendors = initialVendors;
      }
      
      vendorList.innerHTML = '';
      
      if (vendors.length === 0) {
        vendorList.innerHTML = '<p class="search-placeholder" style="padding: 20px; text-align: center; color: rgba(255,255,255,0.5);">Nessun vendor disponibile</p>';
        return;
      }
      
      vendors.forEach(vendor => {
        const vendorCard = document.createElement('div');
        vendorCard.className = 'vendor-card';
        vendorCard.setAttribute('data-vendor-id', vendor.id || vendor.name.toLowerCase().replace(/\s+/g, '_'));
        const avatarInitial = vendor.name.split(' ').map(n => n[0]).join('').toUpperCase() || vendor.name[0].toUpperCase();
        vendorCard.innerHTML = `
          <div class="vendor-avatar">${avatarInitial}</div>
          <div class="vendor-info">
            <div class="vendor-name">
              ${vendor.name}
              ${vendor.verified ? '<span style="color: #00e6d1; margin-left: 5px;">✓</span>' : ''}
            </div>
            <div class="vendor-rating">${'⭐'.repeat(vendor.rating || 5)}</div>
            <div class="vendor-location">📍 ${vendor.location || 'N/A'}</div>
          </div>
        `;
        vendorList.appendChild(vendorCard);
      });
    }
    
    // Filtro vendor
    const vendorSearch = document.getElementById('vendorSearch');
    const vendorFilter = document.getElementById('vendorFilter');
    
    if (vendorSearch && vendorFilter) {
      function filterVendors() {
        const query = vendorSearch.value.trim().toLowerCase();
        const filter = vendorFilter.value;
        const vendors = JSON.parse(localStorage.getItem('vendors') || '[]');
        const vendorList = document.getElementById('vendorList');
        
        if (!vendorList) return;
        
        let filtered = vendors;
        
        if (query) {
          filtered = filtered.filter(v => v.name.toLowerCase().includes(query) || v.location.toLowerCase().includes(query));
        }
        
        if (filter === 'verified') {
          filtered = filtered.filter(v => v.verified);
        } else if (filter === 'new') {
          filtered = filtered.slice(0, 3);
        }
        
        vendorList.innerHTML = '';
        
        if (filtered.length === 0) {
          vendorList.innerHTML = '<p class="search-placeholder" style="padding: 20px; text-align: center; color: rgba(255,255,255,0.5);">Nessun vendor trovato</p>';
          return;
        }
        
        filtered.forEach(vendor => {
          const vendorCard = document.createElement('div');
          vendorCard.className = 'vendor-card';
          vendorCard.setAttribute('data-vendor-id', vendor.id || vendor.name.toLowerCase().replace(/\s+/g, '_'));
          const avatarInitial = vendor.name.split(' ').map(n => n[0]).join('').toUpperCase() || vendor.name[0].toUpperCase();
          vendorCard.innerHTML = `
            <div class="vendor-avatar">${avatarInitial}</div>
            <div class="vendor-info">
              <div class="vendor-name">
                ${vendor.name}
                ${vendor.verified ? '<span style="color: #00e6d1; margin-left: 5px;">✓</span>' : ''}
              </div>
              <div class="vendor-rating">${'⭐'.repeat(vendor.rating || 5)}</div>
              <div class="vendor-location">📍 ${vendor.location || 'N/A'}</div>
            </div>
          `;
          vendorList.appendChild(vendorCard);
        });
      }
      
      vendorSearch.addEventListener('input', filterVendors);
      vendorFilter.addEventListener('change', filterVendors);
    }
    
    // Carica dati iniziali
    loadCommunityFeed();
    updateCommunityUserStatus(user);
    loadVendors();
    setupCommunityChat(user);
    setupDM(user);
    setupGroups(user);
    // Aggiorna badge DM nella navigazione
    updateDMNavBadge(user.username);
    
    // Aggiorna attività utente all'accesso
    updateUserActivity(user.username);
    
    // Aggiorna attività ogni minuto
    setInterval(() => {
      updateUserActivity(user.username);
      // Aggiorna statistiche se siamo nella tab home
      const homeTab = document.querySelector('[data-tab="home"]');
      if (homeTab && homeTab.classList.contains('active')) {
        updateHomeStats(user);
      }
    }, 60000);
    
    // Aggiorna attività quando l'utente interagisce
    document.addEventListener('click', () => {
      updateUserActivity(user.username);
    });
    
    document.addEventListener('keydown', () => {
      updateUserActivity(user.username);
    });
    
    // Pulizia automatica messaggi scaduti e chat vecchie
    cleanupExpiredMessages();
    cleanupOldChats();
    
    // Esegui pulizia ogni minuto
    setInterval(() => {
      cleanupExpiredMessages();
      cleanupOldChats();
    }, 60000);
    
    // Controlla se è passata la mezzanotte e resetta le quest ogni minuto
    setInterval(() => {
      const currentUser = getCurrentUser();
      if (currentUser) {
        handleDailyQuest(currentUser);
        // Ricarica le quest se siamo nella tab profilo
        const profileTab = document.querySelector('[data-tab="profile"]');
        if (profileTab && profileTab.classList.contains('active')) {
          loadQuests(currentUser);
        }
      }
    }, 60000); // Controlla ogni minuto
    
    // Aggiorna il timer countdown delle quest ogni secondo
    if (window.questTimerInterval) {
      clearInterval(window.questTimerInterval);
    }
    window.questTimerInterval = setInterval(() => {
      const profileTab = document.querySelector('[data-tab="profile"]');
      if (profileTab && profileTab.classList.contains('active')) {
        updateQuestTimer();
      }
    }, 1000); // Aggiorna ogni secondo
    
    // Ricarica dati quando si cambia tab
    navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        const currentUser = getCurrentUser();
        if (tab === 'home') {
          setTimeout(() => {
            // Carica sempre i dati più recenti
            const userForHome = currentUser || user;
            if (userForHome) {
              updateHomeStats(userForHome);
              
              // Setup click su Progresso Grado nella Home per aprire modal
              const homeGradeProgressSection = document.getElementById('homeGradeProgressSection');
              if (homeGradeProgressSection) {
                homeGradeProgressSection.onclick = (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Click su homeGradeProgressSection (tab change)');
                  showGradeLadderModal(userForHome);
                };
              }
            }
          }, 150);
        } else if (tab === 'community') {
          setTimeout(() => {
            loadCommunityFeed();
            updateCommunityUserStatus(currentUser || user);
            setupCommunityChat(currentUser || user);
          }, 100);
        } else if (tab === 'dm' && currentUser) {
          setTimeout(() => {
            loadDMConversations(currentUser.username);
            // Aggiorna badge nella navigazione
            updateDMNavBadge(currentUser.username);
            // Se c'è una conversazione aperta, ricaricala
            const currentConv = localStorage.getItem('currentDMConversation');
            if (currentConv) {
              const conversationsList = document.getElementById('dmConversationsList');
              const chatContainer = document.getElementById('dmChatContainer');
              if (conversationsList) conversationsList.style.display = 'none';
              if (chatContainer) chatContainer.style.display = 'flex';
              await loadDMConversation(currentUser.username, currentConv);
            } else {
              const conversationsList = document.getElementById('dmConversationsList');
              const chatContainer = document.getElementById('dmChatContainer');
              if (conversationsList) conversationsList.style.display = 'block';
              if (chatContainer) chatContainer.style.display = 'none';
            }
            
            // Traccia la visita alla sezione DM e completa la quest se possibile
            const dmVisits = JSON.parse(localStorage.getItem('dm_visits') || '{}');
            if (!dmVisits[currentUser.username]) {
              dmVisits[currentUser.username] = true;
              localStorage.setItem('dm_visits', JSON.stringify(dmVisits));
              
              // Verifica se la quest "open_dm" può essere completata
              if (!currentUser.completedQuests || !currentUser.completedQuests.includes('open_dm')) {
                // Controlla se può completare la quest
                if (canCompleteQuest('open_dm', currentUser)) {
                  // Completa automaticamente la quest
                  completeQuest('open_dm', currentUser);
                }
              }
            }
          }, 100);
        } else if (tab === 'profile') {
          setTimeout(() => {
            // Carica sempre i dati più recenti
            const userToLoad = getCurrentUser() || currentUser || user;
            if (userToLoad) {
              updateProfileStats(userToLoad);
              loadQuests(userToLoad);
              updateGradeProgress(userToLoad);
              
              // Aggiorna il timer immediatamente
              updateQuestTimer();
              
              // Setup click su Progresso Grado per aprire modal
              const profileGradeSection = document.getElementById('profileGradeSection');
              if (profileGradeSection) {
                profileGradeSection.onclick = (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Click su profileGradeSection (tab change)');
                  showGradeLadderModal(userToLoad);
                };
              }
            }
          }, 200);
        } else if (tab === 'vendor') {
          setTimeout(() => {
            loadVendors();
            
            // Traccia la visita alla sezione vendor e completa la quest se possibile
            const currentUser = getCurrentUser() || user;
            if (currentUser) {
              // Salva la visita
              const vendorVisits = JSON.parse(localStorage.getItem('vendor_visits') || '{}');
              if (!vendorVisits[currentUser.username]) {
                vendorVisits[currentUser.username] = true;
                localStorage.setItem('vendor_visits', JSON.stringify(vendorVisits));
                
                // Verifica se la quest "open_vendor" può essere completata
                if (!currentUser.completedQuests || !currentUser.completedQuests.includes('open_vendor')) {
                  // Controlla se può completare la quest
                  if (canCompleteQuest('open_vendor', currentUser)) {
                    // Completa automaticamente la quest
                    completeQuest('open_vendor', currentUser);
                  }
                }
              }
            }
          }, 100);
        }
      });
    });
    
    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('currentUser');
        location.reload();
      });
    }
    
    // Brain button
    const brainBtn = document.getElementById('brainBtn');
    if (brainBtn) {
      brainBtn.addEventListener('click', () => {
        if (window.brain) {
          window.brain.showControlPanel();
        } else {
          alert('🧠 Brain non ancora inizializzato. Attendi qualche secondo e riprova.');
        }
      });
    }
    
    // Aggiorna indicatore stato backend
    function updateBackendStatusIndicator() {
      const indicator = document.getElementById('backendStatusIndicator');
      if (!indicator) return;
      
      if (window.API && window.API.isEnabled && window.API.isEnabled()) {
        indicator.classList.add('online');
        indicator.querySelector('.status-text').textContent = 'Online';
        indicator.title = 'Backend Online';
      } else {
        indicator.classList.remove('online');
        indicator.querySelector('.status-text').textContent = 'Offline';
        indicator.title = 'Backend Offline - Usa localStorage';
      }
    }
    
    // Aggiorna indicatore periodicamente
    setInterval(updateBackendStatusIndicator, 2000);
    updateBackendStatusIndicator();
    
    // Aggiorna quando Brain trova backend
    if (window.brain) {
      const originalCheck = window.brain.checkBackend.bind(window.brain);
      window.brain.checkBackend = async function() {
        const result = await originalCheck();
        setTimeout(updateBackendStatusIndicator, 500);
        return result;
      };
    }
    
    // Profile edit functionality
    setupProfileEdit(user);
    updateProfileStats(user);
    
    // Setup click su Progresso Grado per aprire modal
    setTimeout(() => {
      const profileGradeSection = document.getElementById('profileGradeSection');
      const modal = document.getElementById('gradeLadderModal');
      console.log('profileGradeSection trovato:', !!profileGradeSection);
      console.log('gradeLadderModal trovato:', !!modal);
      
      if (profileGradeSection) {
        console.log('Attaccando event listener a profileGradeSection');
        profileGradeSection.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          console.log('Click su profileGradeSection');
          showGradeLadderModal(user);
        };
      } else {
        console.log('profileGradeSection non trovato');
      }
    }, 300);
    
    // Setup sistema quest e progresso grado - con delay per assicurarsi che il DOM sia pronto
    setTimeout(() => {
      loadQuests(user);
      updateGradeProgress(user);
      // Aggiorna il timer immediatamente
      updateQuestTimer();
    }, 200);
    
    // Gestisci quest giornaliera al login
    handleDailyQuest(user);
    
    // Home functionality - aggiorna con un delay maggiore per assicurarsi che il DOM sia completamente pronto
    setTimeout(() => {
      // Carica sempre i dati più recenti
      const currentUser = getCurrentUser();
      if (currentUser) {
        updateHomeStats(currentUser);
      } else {
        updateHomeStats(user);
      }
      
      // Setup click su Progresso Grado nella Home per aprire modal
      const homeGradeProgressSection = document.getElementById('homeGradeProgressSection');
      const modal = document.getElementById('gradeLadderModal');
      console.log('homeGradeProgressSection trovato:', !!homeGradeProgressSection);
      console.log('gradeLadderModal trovato:', !!modal);
      
      if (homeGradeProgressSection) {
        console.log('Attaccando event listener a homeGradeProgressSection');
        const userForModal = currentUser || user;
        homeGradeProgressSection.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          console.log('Click su homeGradeProgressSection');
          showGradeLadderModal(userForModal);
        };
      } else {
        console.log('homeGradeProgressSection non trovato');
      }
    }, 300);
    setupHomeActions();
    loadRecentActivity();
  }
  
  // Funzione per gestire la modifica del profilo
  function setupProfileEdit(user) {
    const editBtn = document.getElementById('editProfileBtn');
    const editForm = document.getElementById('editProfileForm');
    const cancelBtn = document.getElementById('cancelEditBtn');
    const saveBtn = document.getElementById('saveProfileBtn');
    const editUsername = document.getElementById('editUsername');
    const editAvatarUrl = document.getElementById('editAvatarUrl');
    const editAvatarFile = document.getElementById('editAvatarFile');
    const editCurrentPassword = document.getElementById('editCurrentPassword');
    const editNewPassword = document.getElementById('editNewPassword');
    const editConfirmPassword = document.getElementById('editConfirmPassword');
    
    if (!editBtn || !editForm) return;
    
    // Funzione per verificare se può modificare l'username
    function canChangeUsername(user) {
      const lastChange = user.lastUsernameChange || 0;
      const now = Date.now();
      const daysSinceChange = (now - lastChange) / (1000 * 60 * 60 * 24);
      return daysSinceChange >= 7;
    }
    
    // Funzione per ottenere giorni rimanenti
    function getDaysRemaining(user) {
      const lastChange = user.lastUsernameChange || 0;
      if (lastChange === 0) return 0; // Mai modificato, può modificare
      const now = Date.now();
      const daysSinceChange = (now - lastChange) / (1000 * 60 * 60 * 24);
      const remaining = 7 - daysSinceChange;
      return Math.ceil(remaining);
    }
    
    // Aggiorna hint username quando si apre il form
    function updateUsernameHint() {
      const usernameHint = document.getElementById('usernameChangeHint');
      if (usernameHint && editUsername) {
        const canChange = canChangeUsername(user);
        const daysRemaining = getDaysRemaining(user);
        
        if (canChange) {
          usernameHint.textContent = 'Puoi modificare l\'@username (modificabile ogni 7 giorni)';
          usernameHint.style.color = 'rgba(0, 230, 209, 0.8)';
          if (editUsername) editUsername.disabled = false;
        } else {
          usernameHint.textContent = `Puoi modificare l'@username tra ${daysRemaining} giorno/i`;
          usernameHint.style.color = 'rgba(255, 47, 109, 0.8)';
          if (editUsername) editUsername.disabled = true;
        }
      }
    }
    
    // Mostra/nascondi form
    editBtn.addEventListener('click', () => {
      const isVisible = editForm.style.display !== 'none';
      editForm.style.display = isVisible ? 'none' : 'block';
      editBtn.textContent = isVisible ? '✏️ Modifica Profilo' : '❌ Chiudi';
      if (!isVisible) {
        // Quando si apre il form, aggiorna l'hint
        setTimeout(updateUsernameHint, 100);
      }
    });
    
    // Annulla modifica
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        editForm.style.display = 'none';
        editBtn.textContent = '✏️ Modifica Profilo';
        // Ripristina valori originali
        const editDisplayName = document.getElementById('editDisplayName');
        if (editDisplayName) editDisplayName.value = user.displayName || user.username;
        if (editUsername) editUsername.value = user.username;
        if (editAvatarUrl) editAvatarUrl.value = user.avatarUrl || '';
        if (editAvatarFile) editAvatarFile.value = '';
        if (editCurrentPassword) editCurrentPassword.value = '';
        if (editNewPassword) editNewPassword.value = '';
        if (editConfirmPassword) editConfirmPassword.value = '';
      });
    }
    
    // Gestione upload file immagine
    if (editAvatarFile) {
      editAvatarFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            // Salva come data URL
            const dataUrl = event.target.result;
            editAvatarUrl.value = dataUrl;
            // Mostra anteprima
            const currentUsername = editUsername ? editUsername.value : user.username;
            updateAvatarPreview(dataUrl, currentUsername);
          };
          reader.readAsDataURL(file);
        }
      });
    }
    
    // Salva modifiche
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const editDisplayName = document.getElementById('editDisplayName');
        const newDisplayName = editDisplayName ? editDisplayName.value.trim() : (user.displayName || user.username);
        const newAvatarUrl = editAvatarUrl ? editAvatarUrl.value.trim() : user.avatarUrl;
        const currentPassword = editCurrentPassword ? editCurrentPassword.value : '';
        const newPassword = editNewPassword ? editNewPassword.value : '';
        const confirmPassword = editConfirmPassword ? editConfirmPassword.value : '';
        
        if (!newDisplayName) {
          alert('Il nome visualizzato non può essere vuoto!');
          return;
        }
        
        // Gestione cambio username (con limite 7 giorni)
        let usernameChanged = false;
        let newUsername = editUsername ? editUsername.value.trim() : user.username;
        // Rimuovi @ se presente e normalizza
        newUsername = newUsername.replace(/^@/, '').toLowerCase();
        
        if (newUsername !== user.username) {
          // Verifica se può modificare l'username
          if (!canChangeUsername(user)) {
            const daysRemaining = getDaysRemaining(user);
            alert(`Non puoi modificare l'@username ancora. Devi aspettare ${daysRemaining} giorno/i.`);
            return;
          }
          
          // Valida formato username
          if (!newUsername) {
            alert('L\'@username non può essere vuoto!');
            return;
          }
          
          if (!/^[a-z0-9_]+$/.test(newUsername)) {
            alert('L\'@username può contenere solo lettere, numeri e underscore');
            return;
          }
          
          if (newUsername.length < 3) {
            alert('L\'@username deve essere di almeno 3 caratteri');
            return;
          }
          
          // Verifica che non sia già in uso
          if (user.role !== 'admin' && newUsername === 'admin') {
            alert('Questo @username non è disponibile');
            return;
          }
          
          const users = JSON.parse(localStorage.getItem('users') || '[]');
          const usernameExists = users.find(u => u.username === newUsername && u.username !== user.username);
          if (usernameExists) {
            alert('Questo @username è già in uso');
            return;
          }
          
          usernameChanged = true;
        }
        
        // Gestione cambio password (opzionale)
        let passwordChanged = false;
        // Solo se si compila la nuova password o la conferma, allora richiede tutto
        if (newPassword || confirmPassword) {
          // Se si vuole cambiare la password, verifica tutto
          if (!currentPassword) {
            alert('Devi inserire la password attuale per cambiarla!');
            return;
          }
          
          if (!newPassword) {
            alert('Devi inserire la nuova password!');
            return;
          }
          
          if (newPassword !== confirmPassword) {
            alert('Le password non corrispondono!');
            return;
          }
          
          if (newPassword.length < 4) {
            alert('La password deve essere di almeno 4 caratteri!');
            return;
          }
          
          // Verifica password attuale
          let passwordValid = false;
          if (user.role === 'admin') {
            // Per admin, verifica la password salvata o quella di default
            const savedAdminPassword = localStorage.getItem('admin_password');
            const adminPassword = savedAdminPassword || '1234';
            passwordValid = currentPassword === adminPassword;
          } else {
            // Per altri utenti, verifica nella lista
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            const userInList = users.find(u => u.username === user.username);
            if (userInList) {
              passwordValid = currentPassword === userInList.password;
            }
          }
          
          if (!passwordValid) {
            alert('Password attuale non corretta!');
            return;
          }
          
          passwordChanged = true;
        }
        // Se si compila solo currentPassword senza newPassword, viene ignorato (non cambia la password)
        
        // Aggiorna utente
        const oldUsername = user.username;
        user.displayName = newDisplayName;
        user.avatarUrl = newAvatarUrl || null;
        
        // Se l'username è cambiato, aggiorna e salva la data
        if (usernameChanged) {
          user.username = newUsername;
          user.lastUsernameChange = Date.now();
          
          // Aggiorna i messaggi esistenti con il nuovo username
          const messages = AppUtils.getStorage('messages', []);
          messages.forEach(msg => {
            if (msg.user === oldUsername) {
              msg.user = newUsername;
            }
          });
          localStorage.setItem('messages', JSON.stringify(messages));
        }
        
        // Salva nel localStorage
        localStorage.setItem('currentUser', JSON.stringify(user));
        
        // Salva in base al tipo di utente
        if (user.role === 'admin') {
          // Salva profilo admin separatamente
          const adminData = {
            username: user.username,
            displayName: newDisplayName,
            avatarUrl: newAvatarUrl || null,
            role: 'admin'
          };
          if (passwordChanged) {
            adminData.password = newPassword;
          }
          if (usernameChanged) {
            adminData.lastUsernameChange = user.lastUsernameChange;
          }
          localStorage.setItem('admin_profile', JSON.stringify(adminData));
          
          // Se la password è cambiata, salva anche la password admin
          if (passwordChanged) {
            localStorage.setItem('admin_password', newPassword);
          }
        } else {
          // Aggiorna nella lista utenti
          const users = JSON.parse(localStorage.getItem('users') || '[]');
          let userIndex = users.findIndex(u => u.username === oldUsername);
          
          if (userIndex !== -1) {
            // Se l'username è cambiato, aggiorna l'indice
            if (usernameChanged) {
              users[userIndex].username = newUsername;
              users[userIndex].lastUsernameChange = user.lastUsernameChange;
            }
            users[userIndex].displayName = newDisplayName;
            users[userIndex].avatarUrl = newAvatarUrl || null;
            if (passwordChanged) {
              users[userIndex].password = newPassword;
            }
            localStorage.setItem('users', JSON.stringify(users));
          }
        }
        
        // Aggiorna interfaccia
        updateProfileDisplay(user);
        updateHeaderDisplay(user);
        
        // Nascondi form e resetta campi password
        editForm.style.display = 'none';
        editBtn.textContent = '✏️ Modifica Profilo';
        if (editCurrentPassword) editCurrentPassword.value = '';
        if (editNewPassword) editNewPassword.value = '';
        if (editConfirmPassword) editConfirmPassword.value = '';
        
        let successMsg = 'Profilo aggiornato con successo!';
        if (usernameChanged) {
          successMsg += ` Il tuo nuovo @username è: @${newUsername}. Potrai modificarlo di nuovo tra 7 giorni.`;
        }
        if (passwordChanged) {
          successMsg += ' Ricorda di usare la nuova password al prossimo login.';
        }
        alert(successMsg);
        
        // Ricarica la pagina per aggiornare tutto
        if (usernameChanged) {
          setTimeout(() => {
            location.reload();
          }, 1000);
        }
      });
    }
  }
  
  // Funzione per aggiornare l'anteprima avatar
  function updateAvatarPreview(avatarUrl, username) {
    const profileAvatar = document.getElementById('profileAvatar');
    if (profileAvatar && avatarUrl) {
      const fallback = username ? username[0].toUpperCase() : '?';
      profileAvatar.innerHTML = `<img src="${avatarUrl}" alt="Avatar" onerror="this.parentElement.innerHTML='${fallback}'">`;
    }
  }
  
  // Funzione per aggiornare la visualizzazione del profilo
  function updateProfileDisplay(user) {
    const profileAvatar = document.getElementById('profileAvatar');
    const profileDisplayName = document.getElementById('profileDisplayName');
    const profileUsername = document.querySelector('.profile-username');
    
    if (profileAvatar) {
      profileAvatar.innerHTML = getUserAvatar(user);
    }
    
    if (profileDisplayName) {
      profileDisplayName.textContent = user.displayName || user.username;
    }
    
    if (profileUsername) {
      profileUsername.textContent = `@${user.username}`;
    }
  }
  
  // Funzione per aggiornare l'header
  function updateHeaderDisplay(user) {
    const appSubtitle = document.querySelector('.app-subtitle');
    if (appSubtitle) {
      appSubtitle.textContent = `Benvenuto, ${user.displayName || user.username}!`;
    }
    
    // Aggiorna anche il welcome nella home
    const welcomeTitle = document.querySelector('.welcome-title');
    if (welcomeTitle) {
      welcomeTitle.textContent = `Benvenuto, ${user.displayName || user.username}!`;
    }
  }
  
  // Funzione helper per ottenere l'utente corrente
  function getCurrentUser() {
    const userStr = localStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
  }
  
  // Funzione per aggiornare le statistiche del profilo
  function updateProfileStats(user) {
    const messages = AppUtils.getStorage('messages', []);
    const profileStatMessages = document.getElementById('profileStatMessages');
    if (profileStatMessages) {
      const userMessages = messages.filter(m => m.user === user.username).length;
      profileStatMessages.textContent = userMessages;
    }
    
    const profileStatLevel = document.getElementById('profileStatLevel');
    if (profileStatLevel) {
      const level = Math.floor((messages.filter(m => m.user === user.username).length / 10)) + 1;
      profileStatLevel.textContent = level;
    }
    
    const profileStatGrade = document.getElementById('profileStatGrade');
    if (profileStatGrade) {
      profileStatGrade.textContent = formatGrade(user.grade || 1);
    }
  }
  
  // Definizione dei ruoli staff disponibili
  const STAFF_ROLES = [
    { id: 0, name: 'Nessuno', description: 'Nessun ruolo staff' },
    { id: 1, name: 'Vendor', description: 'Venditore' },
    { id: 2, name: 'Mod', description: 'Moderatore' },
    { id: 3, name: 'Support', description: 'Assistenza' },
    { id: 4, name: 'Antiscam', description: 'Controllo e sicurezza' },
    { id: 5, name: 'Admin', description: 'Gestione alta' },
    { id: 6, name: 'Founder', description: 'Fondatore' }
  ];
  
  // Funzione per formattare il ruolo staff
  function formatStaffRole(staffRoleId) {
    const role = STAFF_ROLES.find(r => r.id === staffRoleId);
    return role ? role.name : 'Nessuno';
  }
  
  // Definizione dei gradi disponibili
  const GRADES = [
    { id: 1, name: 'New Entry', description: 'Nuovo membro della community' },
    { id: 2, name: 'Member', description: 'Membro attivo' },
    { id: 3, name: 'Cliente Verificato', description: 'Cliente verificato' },
    { id: 4, name: 'Skilled', description: 'Membro esperto' },
    { id: 5, name: 'Expert', description: 'Esperto riconosciuto' },
    { id: 6, name: 'Elite', description: 'Grado massimo - Elite' }
  ];
  
  // Funzione per formattare il grado
  function formatGrade(grade) {
    if (!grade || grade === 1) {
      return 'New Entry';
    }
    if (grade === 2) {
      return 'Member';
    }
    if (grade === 3) {
      return 'Cliente Verificato';
    }
    if (grade === 4) {
      return 'Skilled';
    }
    if (grade === 5) {
      return 'Expert';
    }
    if (grade === 6) {
      return 'Elite';
    }
    return grade;
  }
  
  // Funzione per ottenere la descrizione del grado
  function getGradeDescription(grade) {
    const gradeInfo = GRADES.find(g => g.id === grade);
    return gradeInfo ? gradeInfo.description : '';
  }
  
  // Definizione delle quest disponibili
  const AVAILABLE_QUESTS = [
    { id: 'send_message', name: 'Invia un messaggio', reward: 5, description: 'Scrivi un messaggio nella community' },
    { id: 'send_5_messages', name: 'Messaggi multipli', reward: 10, description: 'Invia 5 messaggi nella community' },
    { id: 'send_dm', name: 'Messaggio privato', reward: 8, description: 'Invia un messaggio privato' },
    { id: 'complete_profile', name: 'Profilo completo', reward: 15, description: 'Completa il tuo profilo con avatar' },
    { id: 'daily_login', name: 'Accesso giornaliero', reward: 0, description: 'Accedi ogni giorno' }, // Ricompensa dinamica in base al grado
    { id: 'help_community', name: 'Aiuta la community', reward: 12, description: 'Invia 10 messaggi nella community' },
    { id: 'add_reaction', name: 'Metti 1 Reaction a un Post', reward: 3, description: 'Aggiungi una reaction a un messaggio nella community' },
    { id: 'comment_post', name: 'Commenta un Post', reward: 4, description: 'Lascia un commento semplice a un messaggio nella community (no spam)' },
    { id: 'share_post', name: 'Condividi un post', reward: 3, description: 'Condividi un post all\'interno della community' },
    { id: 'follow_user', name: 'Segui 1 Utente', reward: 2, description: 'Segui qualcuno della community' },
    { id: 'open_vendor', name: 'Apri la sezione Vendor', reward: 2, description: 'Apri la sezione Vendor (anche se non puoi usare niente)' },
    { id: 'open_dm', name: 'Apri la sezione DM', reward: 2, description: 'Apri la sezione DM (dove puoi cercare utenti)' }
  ];
  
  // Funzione per calcolare la ricompensa della quest daily_login in base al grado
  function getDailyLoginReward(grade) {
    const gradeRewards = {
      1: 5,    // New Entry
      2: 3,    // Member
      3: 2.5,  // Cliente Verificato
      4: 2,    // Skilled
      5: 1.5,  // Expert
      6: 1     // Elite
    };
    
    return gradeRewards[grade] || gradeRewards[1]; // Default a New Entry se grado non valido
  }
  
  // Funzione per mostrare il modal di assegnazione ruoli staff
  function showAssignStaffRoleModal(adminUser) {
    // Crea modal per assegnare ruoli staff
    const modal = document.createElement('div');
    modal.className = 'staff-role-modal';
    modal.innerHTML = `
      <div class="staff-role-modal-content">
        <button class="staff-role-modal-close">✕</button>
        <h3 class="staff-role-modal-title">Assegna Ruolo Staff</h3>
        <div class="staff-role-modal-search">
          <input type="text" id="staffRoleSearchInput" class="form-input" placeholder="Cerca utente per @username...">
        </div>
        <div class="staff-role-modal-users" id="staffRoleUsersList">
          <!-- Lista utenti -->
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Carica lista utenti
    loadUsersForStaffRoleAssignment(modal);
    
    // Event listener per la chiusura
    const closeBtn = modal.querySelector('.staff-role-modal-close');
    closeBtn.addEventListener('click', () => {
      modal.remove();
    });
    
    // Event listener per la ricerca (con debounce)
    const searchInput = modal.querySelector('#staffRoleSearchInput');
    if (searchInput) {
      const debouncedFilter = AppUtils.debounce((e) => {
        filterUsersForStaffRole(e.target.value, modal);
      }, 300);
      searchInput.addEventListener('input', (e) => {
        debouncedFilter(e);
      });
    }
    
    // Chiudi cliccando fuori
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.remove();
      }
    });
  }
  
  // Funzione per caricare gli utenti per l'assegnazione ruoli
  function loadUsersForStaffRoleAssignment(modal) {
    const usersList = modal.querySelector('#staffRoleUsersList');
    if (!usersList) return;
    
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const adminData = localStorage.getItem('admin_profile');
    let adminUser = null;
    if (adminData) {
      adminUser = JSON.parse(adminData);
    }
    
    usersList.innerHTML = '';
    
    // Aggiungi admin
    if (adminUser) {
      const userItem = createStaffRoleUserItem(adminUser, 'admin');
      usersList.appendChild(userItem);
    }
    
    // Aggiungi altri utenti
    users.forEach(user => {
      const userItem = createStaffRoleUserItem(user, 'user');
      usersList.appendChild(userItem);
    });
  }
  
  // Funzione per creare un item utente nella lista
  function createStaffRoleUserItem(user, type) {
    const userItem = document.createElement('div');
    userItem.className = 'staff-role-user-item';
    userItem.innerHTML = `
      <div class="staff-role-user-avatar">
        ${getUserAvatarForProfile(user)}
      </div>
      <div class="staff-role-user-info">
        <div class="staff-role-user-name">${user.displayName || user.username}</div>
        <div class="staff-role-user-username">@${user.username}</div>
        <div class="staff-role-user-current">Ruolo: ${formatStaffRole(user.staffRole || 0)}</div>
      </div>
      <select class="staff-role-select" data-username="${user.username}" data-type="${type}">
        ${STAFF_ROLES.map(role => 
          `<option value="${role.id}" ${(user.staffRole || 0) === role.id ? 'selected' : ''}>${role.name}</option>`
        ).join('')}
      </select>
    `;
    
    const select = userItem.querySelector('.staff-role-select');
    select.addEventListener('change', (e) => {
      assignStaffRoleToUser(user.username, parseInt(e.target.value), type);
    });
    
    return userItem;
  }
  
  // Funzione per filtrare gli utenti
  function filterUsersForStaffRole(searchTerm, modal) {
    const usersList = modal.querySelector('#staffRoleUsersList');
    const items = usersList.querySelectorAll('.staff-role-user-item');
    
    items.forEach(item => {
      const username = item.querySelector('.staff-role-user-username').textContent.toLowerCase();
      const displayName = item.querySelector('.staff-role-user-name').textContent.toLowerCase();
      const search = searchTerm.toLowerCase();
      
      if (username.includes(search) || displayName.includes(search)) {
        item.style.display = 'flex';
      } else {
        item.style.display = 'none';
      }
    });
  }
  
  // Funzione per assegnare un ruolo staff a un utente
  function assignStaffRoleToUser(username, staffRoleId, type) {
    if (type === 'admin') {
      const adminData = JSON.parse(localStorage.getItem('admin_profile') || '{}');
      adminData.staffRole = staffRoleId;
      localStorage.setItem('admin_profile', JSON.stringify(adminData));
      
      // Aggiorna currentUser se è admin
      const currentUser = getCurrentUser();
      if (currentUser && currentUser.username === 'admin') {
        currentUser.staffRole = staffRoleId;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
      }
    } else {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const userIndex = users.findIndex(u => u.username === username);
      if (userIndex !== -1) {
        users[userIndex].staffRole = staffRoleId;
        localStorage.setItem('users', JSON.stringify(users));
        
        // Aggiorna currentUser se è l'utente modificato
        const currentUser = getCurrentUser();
        if (currentUser && currentUser.username === username) {
          currentUser.staffRole = staffRoleId;
          localStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
      }
    }
    
    // Aggiorna visualizzazione
    const currentUser = getCurrentUser();
    if (currentUser) {
      // Aggiorna anche il banner nella community se l'utente modificato è quello corrente
      if (currentUser.username === username) {
        updateCommunityUserStatus(currentUser);
        // Aggiorna anche le statistiche della home
        updateHomeStats(currentUser);
      }
    }
    
    alert(`Ruolo staff assegnato: ${formatStaffRole(staffRoleId)}`);
  }
  
  // Funzione per caricare la scala dei ruoli staff
  function loadStaffRolesLadder(user) {
    if (!user) {
      user = getCurrentUser();
      if (!user) {
        console.log('loadStaffRolesLadder: nessun utente trovato');
        return;
      }
    }
    
    // Carica sempre i dati più recenti da localStorage
    let currentUserData = null;
    if (user.username === 'admin') {
      const adminData = localStorage.getItem('admin_profile');
      if (adminData) {
        currentUserData = JSON.parse(adminData);
        if (!currentUserData.username) {
          currentUserData.username = 'admin';
        }
      }
    } else {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      currentUserData = users.find(u => u.username === user.username);
    }
    
    // Usa i dati più recenti se disponibili, altrimenti usa quelli passati
    const userData = currentUserData || user;
    
    const staffRolesLadder = document.getElementById('staffRolesLadder');
    if (!staffRolesLadder) {
      console.log('loadStaffRolesLadder: elemento staffRolesLadder non trovato');
      return;
    }
    
    const currentStaffRole = userData.staffRole || 0;
    
    console.log('loadStaffRolesLadder: caricamento ruoli staff, currentStaffRole:', currentStaffRole);
    
    // Aggiorna anche il ruolo staff attuale mostrato sopra
    const staffRoleCurrent = document.getElementById('staffRoleCurrent');
    if (staffRoleCurrent) {
      staffRoleCurrent.textContent = formatStaffRole(currentStaffRole);
    }
    
    staffRolesLadder.innerHTML = '';
    
    // Mostra tutti i ruoli staff (escludi "Nessuno" dalla scala)
    const staffRolesToShow = STAFF_ROLES.filter(r => r.id > 0);
    
    console.log('loadStaffRolesLadder: ruoli da mostrare:', staffRolesToShow.length);
    
    staffRolesToShow.forEach(role => {
      const roleItem = document.createElement('div');
      const isCurrent = role.id === currentStaffRole;
      const isUnlocked = role.id <= currentStaffRole;
      
      roleItem.className = `staff-role-item ${isCurrent ? 'current' : ''} ${isUnlocked ? 'unlocked' : 'locked'}`;
      roleItem.innerHTML = `
        <div class="staff-role-number">${role.id}</div>
        <div class="staff-role-info">
          <div class="staff-role-name">${role.name}</div>
          <div class="staff-role-desc">${role.description}</div>
        </div>
        ${isCurrent ? '<span class="staff-role-check">✓</span>' : ''}
      `;
      
      staffRolesLadder.appendChild(roleItem);
    });
    
    console.log('loadStaffRolesLadder: ruoli caricati, elementi creati:', staffRolesLadder.children.length);
  }
  
  // Funzione per caricare la scala dei gradi
  function loadGradeLadder(user) {
    if (!user) {
      user = getCurrentUser();
      if (!user) return;
    }
    
    // Carica sempre i dati più recenti da localStorage
    let currentUserData = null;
    if (user.username === 'admin') {
      const adminData = localStorage.getItem('admin_profile');
      if (adminData) {
        currentUserData = JSON.parse(adminData);
        if (!currentUserData.username) {
          currentUserData.username = 'admin';
        }
      }
    } else {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      currentUserData = users.find(u => u.username === user.username);
    }
    
    // Usa i dati più recenti se disponibili, altrimenti usa quelli passati
    const userData = currentUserData || user;
    
    const gradeLadder = document.getElementById('gradeLadder');
    if (!gradeLadder) return;
    
    const currentGrade = userData.grade || 1;
    const maxGrades = 6; // Elite è l'ultimo grado
    
    gradeLadder.innerHTML = '';
    
    for (let i = 1; i <= maxGrades; i++) {
      const gradeItem = document.createElement('div');
      const isCurrent = i === currentGrade;
      const isCompleted = i < currentGrade;
      
      const gradeInfo = GRADES.find(g => g.id === i);
      const gradeName = gradeInfo ? gradeInfo.name : formatGrade(i);
      const gradeDescription = gradeInfo ? gradeInfo.description : '';
      
      gradeItem.className = `grade-ladder-item ${isCurrent ? 'current' : ''} ${isCompleted ? 'completed' : ''}`;
      gradeItem.innerHTML = `
        <div class="grade-ladder-number">${i}</div>
        <div class="grade-ladder-info">
          <div class="grade-ladder-name">${gradeName}</div>
          ${gradeDescription ? `<div class="grade-ladder-desc">${gradeDescription}</div>` : ''}
        </div>
        ${isCompleted ? '<span class="grade-ladder-check">✓</span>' : ''}
      `;
      
      gradeLadder.appendChild(gradeItem);
    }
  }
  
  // Funzione per mostrare il modal della scala dei gradi
  function showGradeLadderModal(user) {
    console.log('showGradeLadderModal chiamata con user:', user);
    
    if (!user) {
      user = getCurrentUser();
      if (!user) {
        console.log('showGradeLadderModal: nessun utente trovato');
        return;
      }
    }
    
    // Carica sempre i dati più recenti da localStorage
    let currentUserData = null;
    if (user.username === 'admin') {
      const adminData = localStorage.getItem('admin_profile');
      if (adminData) {
        currentUserData = JSON.parse(adminData);
        if (!currentUserData.username) {
          currentUserData.username = 'admin';
        }
      }
    } else {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      currentUserData = users.find(u => u.username === user.username);
    }
    
    // Usa i dati più recenti se disponibili, altrimenti usa quelli passati
    const userData = currentUserData || user;
    
    const modal = document.getElementById('gradeLadderModal');
    if (!modal) {
      console.log('showGradeLadderModal: modal non trovato nel DOM');
      return;
    }
    
    console.log('showGradeLadderModal: modal trovato, mostrando...');
    
    // Aggiorna informazioni grado attuale e progresso
    const currentGradeEl = document.getElementById('gradeLadderModalCurrentGrade');
    const progressEl = document.getElementById('gradeLadderModalProgress');
    if (currentGradeEl) {
      currentGradeEl.textContent = formatGrade(userData.grade || 1);
    }
    if (progressEl) {
      progressEl.textContent = `${userData.gradeProgress || 0}%`;
    }
    
    // Carica scala dei gradi nel modal
    const gradeLadderList = document.getElementById('gradeLadderModalList');
    if (gradeLadderList) {
      gradeLadderList.innerHTML = '';
      
      const currentGrade = userData.grade || 1;
      const maxGrades = 6; // Elite è l'ultimo grado
      
      for (let i = 1; i <= maxGrades; i++) {
        const gradeItem = document.createElement('div');
        const isCurrent = i === currentGrade;
        const isCompleted = i < currentGrade;
        
        const gradeInfo = GRADES.find(g => g.id === i);
        const gradeName = gradeInfo ? gradeInfo.name : formatGrade(i);
        const gradeDescription = gradeInfo ? gradeInfo.description : '';
        
        gradeItem.className = `grade-ladder-item ${isCurrent ? 'current' : ''} ${isCompleted ? 'completed' : ''}`;
        gradeItem.innerHTML = `
          <div class="grade-ladder-number">${i}</div>
          <div class="grade-ladder-info">
            <div class="grade-ladder-name">${gradeName}</div>
            ${gradeDescription ? `<div class="grade-ladder-desc">${gradeDescription}</div>` : ''}
          </div>
          ${isCompleted ? '<span class="grade-ladder-check">✓</span>' : ''}
        `;
        
        gradeLadderList.appendChild(gradeItem);
      }
    }
    
    // Mostra modal
    console.log('Mostrando modal, display attuale:', modal.style.display);
    modal.style.display = 'flex';
    console.log('Modal display impostato a flex, display attuale:', modal.style.display);
    
    // Setup event listener per chiudere modal
    const closeBtn = document.getElementById('gradeLadderModalClose');
    if (closeBtn) {
      closeBtn.onclick = () => {
        modal.style.display = 'none';
      };
    } else {
      console.log('closeBtn non trovato');
    }
    
    // Chiudi modal cliccando fuori
    modal.onclick = (e) => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    };
  }
  
  // Funzione per caricare le quest
  function loadQuests(user) {
    const questsList = document.getElementById('questsList');
    if (!questsList) return;
    
    const completedQuests = user.completedQuests || [];
    
    questsList.innerHTML = '';
    
    AVAILABLE_QUESTS.forEach(quest => {
      // La quest "complete_profile" è disponibile solo per utenti "New Entry" (grado 1)
      // e sparisce definitivamente dopo essere stata completata
      if (quest.id === 'complete_profile') {
        const userGrade = user.grade || 1;
        // Se l'utente non è New Entry (grado 1), non mostrare la quest
        if (userGrade !== 1) {
          return; // Salta questa quest
        }
        // Se la quest è già stata completata, non mostrarla più
        if (completedQuests.includes(quest.id)) {
          return; // Salta questa quest
        }
      }
      
      // Per la quest giornaliera, verifica se è stata completata oggi (dopo la mezzanotte)
      let isCompleted = false;
      if (quest.id === 'daily_login') {
        const lastDailyQuest = user.lastDailyQuest || 0;
        if (lastDailyQuest > 0) {
          const now = new Date();
          const lastQuestDate = new Date(lastDailyQuest);
          
          // Confronta le mezzanotti
          const lastMidnight = new Date(lastQuestDate);
          lastMidnight.setHours(0, 0, 0, 0);
          
          const currentMidnight = new Date(now);
          currentMidnight.setHours(0, 0, 0, 0);
          
          // Se la mezzanotte dell'ultima quest è uguale a quella corrente, è completata
          isCompleted = (lastMidnight.getTime() === currentMidnight.getTime() && completedQuests.includes(quest.id));
        } else {
          isCompleted = false;
        }
      } else {
        isCompleted = completedQuests.includes(quest.id);
      }
      
      // Calcola la ricompensa (dinamica per daily_login)
      let reward = quest.reward;
      if (quest.id === 'daily_login') {
        const userGrade = user.grade || 1;
        reward = getDailyLoginReward(userGrade);
      }
      
      const questItem = document.createElement('div');
      questItem.className = `quest-item ${isCompleted ? 'completed' : ''}`;
      questItem.innerHTML = `
        <div class="quest-info">
          <div class="quest-name">${quest.name}</div>
          <div class="quest-reward">+${reward}% progresso</div>
        </div>
        <button class="quest-btn" data-quest-id="${quest.id}" ${isCompleted ? 'disabled' : ''}>
          ${isCompleted ? '✓ Completata' : 'Completa'}
        </button>
      `;
      
      if (!isCompleted) {
        const btn = questItem.querySelector('.quest-btn');
        btn.addEventListener('click', () => completeQuest(quest.id, user));
      }
      
      questsList.appendChild(questItem);
    });
    
    // Avvia il timer countdown
    updateQuestTimer();
  }
  
  // Funzione per aggiornare il timer countdown delle quest
  function updateQuestTimer() {
    const timerEl = document.getElementById('questTimer');
    if (!timerEl) return;
    
    const now = new Date();
    const nextMidnight = new Date(now);
    nextMidnight.setHours(24, 0, 0, 0); // Imposta a mezzanotte di oggi
    
    // Se siamo già dopo la mezzanotte di oggi, la prossima mezzanotte è quella di domani
    if (nextMidnight.getTime() <= now.getTime()) {
      nextMidnight.setDate(nextMidnight.getDate() + 1);
    }
    
    const timeRemaining = nextMidnight.getTime() - now.getTime();
    
    if (timeRemaining <= 0) {
      timerEl.textContent = '00:00:00';
      return;
    }
    
    // Calcola ore, minuti e secondi
    const hours = Math.floor(timeRemaining / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);
    
    // Formatta con zero iniziali
    const formattedHours = String(hours).padStart(2, '0');
    const formattedMinutes = String(minutes).padStart(2, '0');
    const formattedSeconds = String(seconds).padStart(2, '0');
    
    const timeString = `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
    timerEl.textContent = timeString;
    // Aggiungi attributo data-time per l'effetto glitch
    timerEl.setAttribute('data-time', timeString);
    
    // Applica occasionalmente un glitch più intenso
    if (Math.random() < 0.1) { // 10% di probabilità
      timerEl.style.animation = 'none';
      setTimeout(() => {
        timerEl.style.animation = 'timerGlitch 0.1s';
        setTimeout(() => {
          timerEl.style.animation = 'timerGlitch 3s infinite';
        }, 100);
      }, 10);
    }
  }
  
  // Funzione per completare una quest
  function completeQuest(questId, user) {
    const quest = AVAILABLE_QUESTS.find(q => q.id === questId);
    if (!quest) return;
    
    // Verifica se la quest è già completata
    const completedQuests = user.completedQuests || [];
    
    // Per la quest giornaliera, verifica se è stata completata oggi (dopo la mezzanotte)
    if (questId === 'daily_login') {
      const lastDailyQuest = user.lastDailyQuest || 0;
      if (lastDailyQuest > 0) {
        const now = new Date();
        const lastQuestDate = new Date(lastDailyQuest);
        
        // Confronta le mezzanotti
        const lastMidnight = new Date(lastQuestDate);
        lastMidnight.setHours(0, 0, 0, 0);
        
        const currentMidnight = new Date(now);
        currentMidnight.setHours(0, 0, 0, 0);
        
        // Se è stata completata oggi (stessa mezzanotte), non può essere completata di nuovo
        if (lastMidnight.getTime() === currentMidnight.getTime() && completedQuests.includes(questId)) {
          alert('Hai già completato questa quest oggi! Riprova domani alle 00:00.');
          return;
        }
        
        // Se è passata la mezzanotte, rimuovi la quest dalle completate per permettere di completarla di nuovo
        if (currentMidnight.getTime() > lastMidnight.getTime() && completedQuests.includes(questId)) {
          user.completedQuests = completedQuests.filter(id => id !== questId);
        }
      }
    } else {
      // Per "complete_profile", verifica anche che l'utente sia ancora grado 1 (New Entry)
      if (questId === 'complete_profile') {
        const userGrade = user.grade || 1;
        if (userGrade !== 1) {
          alert('Questa quest è disponibile solo per utenti New Entry!');
          return;
        }
      }
      
      if (completedQuests.includes(questId)) {
        alert('Questa quest è già stata completata!');
        return;
      }
    }
    
    // Verifica se la quest può essere completata
    if (!canCompleteQuest(questId, user)) {
      alert('Non hai ancora soddisfatto i requisiti per questa quest!');
      return;
    }
    
    // Aggiungi la quest alle completate
    if (!user.completedQuests) {
      user.completedQuests = [];
    }
    if (!user.completedQuests.includes(questId)) {
      user.completedQuests.push(questId);
    }
    
    // Calcola la ricompensa (dinamica per daily_login)
    let reward = quest.reward;
    if (questId === 'daily_login') {
      const userGrade = user.grade || 1;
      reward = getDailyLoginReward(userGrade);
    }
    
    // Se è la quest giornaliera, salva la data alla mezzanotte corrente
    if (questId === 'daily_login') {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(0, 0, 0, 0);
      user.lastDailyQuest = midnight.getTime();
    }
    
    // Aggiungi percentuale al progresso
    if (!user.gradeProgress) {
      user.gradeProgress = 0;
    }
    user.gradeProgress = Math.min(100, (user.gradeProgress || 0) + reward);
    
    // Aggiorna currentUser
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.username === user.username) {
      currentUser.gradeProgress = user.gradeProgress;
      currentUser.completedQuests = user.completedQuests;
      currentUser.lastDailyQuest = user.lastDailyQuest;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
    
    // Salva utente
    saveUserData(user);
    
    // Controlla se si raggiunge 100%
    if (user.gradeProgress >= 100) {
      increaseGradeFromProgress(user);
    } else {
      // Aggiorna visualizzazione
      updateGradeProgress(user);
      loadQuests(user);
      alert(`Quest completata! +${reward}% progresso (Totale: ${user.gradeProgress}%)`);
    }
  }
  
  // Funzione per verificare se una quest può essere completata
  function canCompleteQuest(questId, user) {
    const messages = AppUtils.getStorage('messages', []);
    const dms = JSON.parse(localStorage.getItem('dms') || '[]');
    const userMessages = messages.filter(m => m.user === user.username);
    const userDms = dms.filter(dm => dm.from === user.username || dm.to === user.username);
    
    switch(questId) {
      case 'send_message':
        return userMessages.length >= 1;
      case 'share_post':
        return userMessages.length >= 1;
      case 'send_5_messages':
        return userMessages.length >= 5;
      case 'send_dm':
        return userDms.length >= 1;
      case 'complete_profile':
        return !!user.avatarUrl;
      case 'daily_login':
        // Quest giornaliera - può essere completata una volta al giorno (dopo la mezzanotte)
        const lastDailyQuest = user.lastDailyQuest || 0;
        if (lastDailyQuest === 0) {
          // Se non c'è una data precedente, può essere completata
          return true;
        }
        
        const now = new Date();
        const lastQuestDate = new Date(lastDailyQuest);
        
        // Confronta le mezzanotti
        const lastMidnight = new Date(lastQuestDate);
        lastMidnight.setHours(0, 0, 0, 0);
        
        const currentMidnight = new Date(now);
        currentMidnight.setHours(0, 0, 0, 0);
        
        // Può essere completata se la mezzanotte corrente è diversa da quella dell'ultima quest
        return currentMidnight.getTime() > lastMidnight.getTime();
      case 'help_community':
        return userMessages.length >= 10;
      case 'add_reaction':
        // Verifica se l'utente ha messo almeno una reaction
        const reactions = AppUtils.getStorage('message_reactions', {});
        // Controlla se l'utente ha messo almeno una reaction a qualsiasi messaggio
        for (const messageId in reactions) {
          if (reactions[messageId][user.username]) {
            return true;
          }
        }
        return false;
      case 'comment_post':
        // Verifica se l'utente ha commentato almeno un post
        const comments = AppUtils.getStorage('message_comments', {});
        // Controlla se l'utente ha commentato almeno un messaggio
        for (const messageId in comments) {
          const messageComments = comments[messageId] || [];
          if (messageComments.some(c => c.user === user.username)) {
            return true;
          }
        }
        return false;
      case 'follow_user':
        // Verifica se l'utente segue almeno un utente
        const follows = JSON.parse(localStorage.getItem('user_follows') || '{}');
        const userFollows = follows[user.username] || [];
        return userFollows.length >= 1;
      case 'open_vendor':
        // Verifica se l'utente ha visitato la sezione vendor
        const vendorVisits = JSON.parse(localStorage.getItem('vendor_visits') || '{}');
        return vendorVisits[user.username] === true;
      case 'open_dm':
        // Verifica se l'utente ha visitato la sezione DM
        const dmVisits = JSON.parse(localStorage.getItem('dm_visits') || '{}');
        return dmVisits[user.username] === true;
      default:
        return false;
    }
  }
  
  // Funzione per aumentare il grado quando si raggiunge 100%
  function increaseGradeFromProgress(user) {
    // Assicura che il grado esista
    if (!user.grade) {
      user.grade = 1;
    }
    
    // Verifica se ha già raggiunto il grado massimo (Elite = 6)
    if (user.grade >= 6) {
      alert('🎉 Congratulazioni! Hai raggiunto il grado massimo Elite!');
      // Mantieni il progresso a 100% per mostrare che è al massimo
      user.gradeProgress = 100;
      saveUserData(user);
      updateGradeProgress(user);
      return;
    }
    
    // Aumenta il grado
    user.grade = (user.grade || 1) + 1;
    
    // Resetta il progresso
    user.gradeProgress = 0;
    
    // Resetta le quest completate (opzionale, per permettere di rifarle)
    // user.completedQuests = [];
    
    // Aggiorna currentUser
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.username === user.username) {
      currentUser.grade = user.grade;
      currentUser.gradeProgress = user.gradeProgress;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
    
    // Salva utente
    saveUserData(user);
    
    // Aggiorna visualizzazione
    updateGradeProgress(user);
    updateProfileStats(user);
    loadQuests(user);
    updateCommunityUserStatus(user);
    
    // Mostra conferma
    alert(`🎉 Congratulazioni! Hai raggiunto il grado ${formatGrade(user.grade)}!`);
  }
  
  // Funzione per aggiornare la visualizzazione del progresso
  function updateGradeProgress(user) {
    const gradeProgressFill = document.getElementById('gradeProgressFill');
    const gradeProgressText = document.getElementById('gradeProgressText');
    
    const progress = user.gradeProgress || 0;
    const currentGrade = user.grade || 1;
    const nextGradeText = currentGrade >= 6 ? '⭐ Grado Massimo' : `→ ${formatGrade(currentGrade + 1)}`;
    
    // Aggiorna profilo
    if (gradeProgressFill) {
      gradeProgressFill.style.width = `${progress}%`;
    }
    
    if (gradeProgressText) {
      gradeProgressText.innerHTML = `
        <span>${progress}%</span>
        <span class="grade-progress-next">${nextGradeText}</span>
      `;
    }
    
    // Aggiorna anche la home (stesso sistema)
    const homeGradeProgressFill = document.getElementById('homeGradeProgressFill');
    if (homeGradeProgressFill) {
      homeGradeProgressFill.style.width = `${progress}%`;
    }
    
    const homeGradeProgressText = document.getElementById('homeGradeProgressText');
    if (homeGradeProgressText) {
      homeGradeProgressText.textContent = `${progress}%`;
    }
    
    const homeGradeProgressNext = document.getElementById('homeGradeProgressNext');
    if (homeGradeProgressNext) {
      homeGradeProgressNext.textContent = nextGradeText;
    }
    
    // Aggiorna anche le altre statistiche della home
    updateHomeStats(user);
  }
  
  // Funzione per gestire la quest giornaliera al login
  function handleDailyQuest(user) {
    const now = new Date();
    const lastDailyQuest = user.lastDailyQuest || 0;
    const lastQuestDate = lastDailyQuest ? new Date(lastDailyQuest) : null;
    
    // Verifica se è passata la mezzanotte (00:00)
    let shouldReset = false;
    
    if (!lastQuestDate) {
      // Se non c'è una data precedente, resetta
      shouldReset = true;
    } else {
      // Controlla se è passata la mezzanotte
      const lastMidnight = new Date(lastQuestDate);
      lastMidnight.setHours(0, 0, 0, 0);
      
      const currentMidnight = new Date(now);
      currentMidnight.setHours(0, 0, 0, 0);
      
      // Se la mezzanotte corrente è diversa da quella dell'ultima quest, resetta
      if (currentMidnight.getTime() > lastMidnight.getTime()) {
        shouldReset = true;
      }
    }
    
    if (shouldReset) {
      // Resetta tutte le quest completate alle 00:00
      if (user.completedQuests && user.completedQuests.length > 0) {
        // Mantieni solo le quest che non sono giornaliere (se necessario)
        // Per ora resettiamo tutte le quest
        user.completedQuests = [];
      }
      
      // Aggiorna la data dell'ultima quest alla mezzanotte corrente
      const midnight = new Date(now);
      midnight.setHours(0, 0, 0, 0);
      user.lastDailyQuest = midnight.getTime();
      
      // Aggiorna currentUser se è lo stesso utente
      const currentUser = getCurrentUser();
      if (currentUser && currentUser.username === user.username) {
        currentUser.completedQuests = user.completedQuests;
        currentUser.lastDailyQuest = user.lastDailyQuest;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
      }
      
      saveUserData(user);
      
      console.log('Quest resettate alle 00:00');
    }
  }
  
  // Funzione per salvare i dati utente
  function saveUserData(user) {
    // Salva currentUser
    localStorage.setItem('currentUser', JSON.stringify(user));
    
    // Salva in base al tipo di utente
    if (user.username === 'admin' || user.role === 'admin') {
      const adminData = JSON.parse(localStorage.getItem('admin_profile') || '{}');
      adminData.grade = user.grade;
      adminData.gradeProgress = user.gradeProgress;
      adminData.completedQuests = user.completedQuests;
      adminData.lastDailyQuest = user.lastDailyQuest;
      adminData.staffRole = user.staffRole;
      adminData.username = user.username;
      adminData.displayName = user.displayName || 'Admin';
      adminData.role = user.role || 'admin';
      localStorage.setItem('admin_profile', JSON.stringify(adminData));
    } else {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const userIndex = users.findIndex(u => u.username === user.username);
      if (userIndex !== -1) {
        users[userIndex].grade = user.grade;
        users[userIndex].gradeProgress = user.gradeProgress;
        users[userIndex].completedQuests = user.completedQuests;
        users[userIndex].lastDailyQuest = user.lastDailyQuest;
        users[userIndex].staffRole = user.staffRole;
        localStorage.setItem('users', JSON.stringify(users));
      }
    }
  }
  
  function updateHomeStats(user) {
    if (!user) {
      // Se non viene passato un utente, prova a recuperarlo
      user = getCurrentUser();
      if (!user) return;
    }
    
    // Carica sempre i dati più recenti da localStorage
    let currentUserData = null;
    if (user.username === 'admin') {
      const adminData = localStorage.getItem('admin_profile');
      if (adminData) {
        currentUserData = JSON.parse(adminData);
        if (!currentUserData.username) {
          currentUserData.username = 'admin';
        }
      }
    } else {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      currentUserData = users.find(u => u.username === user.username);
    }
    
    // Usa i dati più recenti se disponibili, altrimenti usa quelli passati
    const userData = currentUserData || user;
    
    // Carica messaggi dal localStorage
    const messages = AppUtils.getStorage('messages', []);
    const statMessages = document.getElementById('statMessages');
    if (statMessages) {
      const userMessages = messages.filter(m => m.user === userData.username).length;
      statMessages.textContent = userMessages;
    }
    
    // Calcola livello basato sui messaggi
    const statLevel = document.getElementById('statLevel');
    if (statLevel) {
      const level = Math.floor((messages.filter(m => m.user === userData.username).length / 10)) + 1;
      statLevel.textContent = level;
    }
    
    // Utenti online (reale)
    const statUsers = document.getElementById('statUsers');
    if (statUsers) {
      const allUsers = JSON.parse(localStorage.getItem('users') || '[]');
      let onlineCount = 0;
      
      // Conta utenti online
      allUsers.forEach(u => {
        if (isUserOnline(u.username)) {
          onlineCount++;
        }
      });
      
      // Controlla anche admin
      if (isUserOnline('admin')) {
        onlineCount++;
      }
      
      statUsers.textContent = onlineCount;
    }
    
    // Aggiorna progresso grado nella home (stesso sistema del profilo)
    const grade = userData.grade || 1;
    const gradeProgress = userData.gradeProgress || 0;
    const nextGradeText = grade >= 6 ? '⭐ Grado Massimo' : `→ ${formatGrade(grade + 1)}`;
    
    const homeGradeProgressFill = document.getElementById('homeGradeProgressFill');
    if (homeGradeProgressFill) {
      homeGradeProgressFill.style.width = `${gradeProgress}%`;
    }
    
    const homeGradeProgressText = document.getElementById('homeGradeProgressText');
    if (homeGradeProgressText) {
      homeGradeProgressText.textContent = `${gradeProgress}%`;
    }
    
    const homeGradeProgressNext = document.getElementById('homeGradeProgressNext');
    if (homeGradeProgressNext) {
      homeGradeProgressNext.textContent = nextGradeText;
    }
  }
  
  function setupHomeActions() {
    const actionBtns = document.querySelectorAll('.action-btn');
    actionBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        
        switch(action) {
          case 'chat':
            document.querySelector('[data-tab="community"]').click();
            break;
          case 'profile':
            document.querySelector('[data-tab="profile"]').click();
            break;
          case 'explore':
            document.querySelector('[data-tab="search"]').click();
            break;
          case 'settings':
            alert('Impostazioni in arrivo!');
            break;
        }
      });
    });
  }
  
  function loadRecentActivity() {
    const activityList = document.getElementById('activityList');
    if (!activityList) return;
    
    const messages = AppUtils.getStorage('messages', []);
    const recentMessages = messages.slice(-5).reverse();
    
    recentMessages.forEach(msg => {
      const activityItem = document.createElement('div');
      activityItem.className = 'activity-item';
      activityItem.innerHTML = `
        <span class="activity-icon">💬</span>
        <div class="activity-content">
          <div class="activity-text">${msg.user}: ${msg.text}</div>
          <div class="activity-time">${formatTime(msg.time || Date.now())}</div>
        </div>
      `;
      activityList.appendChild(activityItem);
    });
  }
  
  function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    
    if (minutes < 1) return 'Adesso';
    if (minutes < 60) return `${minutes}m fa`;
    if (hours < 24) return `${hours}h fa`;
    return date.toLocaleDateString('it-IT');
  }
}, 3000);

