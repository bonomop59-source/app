// File di configurazione EasyStore
// Modifica questo file per configurare l'URL del backend

window.EASYSTORE_CONFIG = {
  // URL del backend API
  // ⚠️ IMPORTANTE: Inserisci qui il tuo URL backend per far funzionare l'app online!
  // 
  // Come ottenere l'URL:
  // 1. Deploya il backend su Railway/Render/Heroku (vedi CONFIGURAZIONE_NETLIFY.md)
  // 2. Copia l'URL (es: https://easystore-backend.railway.app)
  // 3. Aggiungi /api alla fine (es: https://easystore-backend.railway.app/api)
  // 4. Inserisci qui sotto
  //
  // Esempio: 'https://easystore-backend.railway.app/api'
  API_URL: '',
  
  // URL backend alternativi da provare (se il principale non funziona)
  // L'app proverà questi URL automaticamente
  FALLBACK_API_URLS: [
    // Aggiungi qui i tuoi URL backend alternativi
    // Esempio: 'https://easystore-api.onrender.com/api',
    // Esempio: 'https://easystore-backend.herokuapp.com/api',
  ],
  
  // Timeout per le richieste API (in millisecondi)
  API_TIMEOUT: 5000,
  
  // Abilita logging dettagliato (utile per debug)
  DEBUG: true  // Cambia in false per disabilitare i log
};

