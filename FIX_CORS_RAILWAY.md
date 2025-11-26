# 🔧 Fix CORS su Railway

## Problema

L'errore CORS indica che il backend su Railway non permette richieste dal frontend su Netlify.

## Soluzione Rapida

### 1. Configura CORS_ORIGIN su Railway

1. Vai su [railway.app](https://railway.app)
2. Apri il tuo progetto backend
3. Vai su **"Variables"** (Variabili d'ambiente)
4. Aggiungi/modifica la variabile `CORS_ORIGIN`:
   ```
   https://easystoreapp.netlify.app
   ```
   
   **OPPURE** per permettere tutti i domini Netlify (più flessibile):
   ```
   https://easystoreapp.netlify.app,https://*.netlify.app
   ```

5. **IMPORTANTE**: Dopo aver salvato, fai **redeploy** del backend:
   - Vai su **"Deployments"**
   - Clicca sui tre puntini (...) del deployment più recente
   - Seleziona **"Redeploy"**

### 2. Verifica che il Backend Usi la Configurazione CORS

Il backend dovrebbe già essere configurato correttamente in `backend/config/cors.js`, ma verifica che:

- ✅ Il file `backend/config/cors.js` esista
- ✅ Il file `backend/server.js` importi e usi `corsOptions`:
   ```javascript
   const { corsOptions } = require('./config/cors');
   app.use(cors(corsOptions));
   ```

### 3. Testa la Configurazione

1. Apri `backend-config.html` nell'app
2. Inserisci l'URL del backend Railway (es: `https://backend-production-8a9b.up.railway.app/api`)
3. Clicca **"Testa e Salva"**
4. Se vedi "✅ Backend configurato con successo!", il CORS è risolto

## Configurazione CORS Completa

### Opzione 1: Dominio Specifico (Consigliato per Produzione)

In Railway, imposta:
```
CORS_ORIGIN=https://easystoreapp.netlify.app
```

### Opzione 2: Multipli Domini

In Railway, imposta:
```
CORS_ORIGIN=https://easystoreapp.netlify.app,http://localhost:5500,http://localhost:3000
```

### Opzione 3: Permettere Tutti i Domini (Solo per Test)

⚠️ **NON usare in produzione!**

In Railway, imposta:
```
CORS_ORIGIN=*
```

**OPPURE** modifica `backend/config/cors.js` per permettere tutte le origini (già fatto nel codice).

## Verifica che Funzioni

Dopo il redeploy, apri la console del browser e verifica che:

1. ✅ Non ci siano più errori CORS
2. ✅ Il backend risponda con status 200 o 503
3. ✅ L'app si connetta correttamente

## Troubleshooting

### Errore: "CORS_ORIGIN has a value 'https://railway.com'"

Questo significa che Railway sta usando un valore di default errato. 

**Soluzione:**
1. Vai su Railway → Variables
2. **Elimina** la variabile `CORS_ORIGIN` se esiste con valore errato
3. **Aggiungi** una nuova variabile `CORS_ORIGIN` con il valore corretto:
   ```
   https://easystoreapp.netlify.app
   ```
4. Fai **redeploy**

### Errore: "No 'Access-Control-Allow-Origin' header"

Il backend non sta inviando l'header CORS.

**Soluzione:**
1. Verifica che `backend/server.js` usi `cors(corsOptions)`
2. Verifica che `backend/config/cors.js` esista e sia corretto
3. Fai redeploy del backend

### Il Backend Risponde ma CORS Non Funziona

1. Verifica che la variabile `CORS_ORIGIN` sia impostata correttamente
2. Verifica che il backend sia stato **redeployato** dopo aver cambiato le variabili
3. Pulisci la cache del browser (Ctrl+Shift+R o Cmd+Shift+R)

## Note Importanti

- ⚠️ **Le variabili d'ambiente richiedono un redeploy** per essere applicate
- ✅ Il codice backend già supporta domini Netlify automaticamente (`.netlify.app`)
- 🔄 Dopo ogni modifica alle variabili, fai sempre redeploy


