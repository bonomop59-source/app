# 🔧 Fix 404 su Vercel

## Problema

Vercel restituisce un errore 404 quando si prova ad accedere al backend.

## Soluzione

### Opzione 1: Configurazione Root Directory (CONSIGLIATO)

1. Vai su [vercel.com](https://vercel.com)
2. Apri il tuo progetto
3. Vai su **"Settings"** → **"General"**
4. Trova **"Root Directory"**
5. Imposta: `backend`
6. Salva
7. Fai un nuovo deploy

### Opzione 2: Usa il vercel.json nella Root

Ho creato un file `vercel.json` nella root del progetto che punta alla cartella backend.

**IMPORTANTE**: Dopo aver fatto push del file `vercel.json` nella root:
1. Vai su Vercel
2. Fai un nuovo deploy (o push su GitHub per trigger automatico)

### Opzione 3: Sposta il Backend nella Root

Se le opzioni precedenti non funzionano, puoi spostare tutti i file del backend nella root del progetto.

## Verifica

Dopo il deploy, testa:
- `https://easystore-backend.vercel.app/` - Dovrebbe mostrare info del backend
- `https://easystore-backend.vercel.app/api/status` - Dovrebbe mostrare lo status

## Troubleshooting

### Se ancora vedi 404:

1. **Verifica i log su Vercel:**
   - Vai su "Deployments"
   - Clicca sul deployment più recente
   - Vai su "View Logs"
   - Cerca errori

2. **Verifica che il file vercel.json sia nella root:**
   - Il file `vercel.json` deve essere nella root del repository
   - Non nella cartella `backend/`

3. **Verifica la struttura:**
   ```
   progetto/
   ├── vercel.json          ← Deve essere qui (root)
   ├── api/
   │   └── index.js         ← Entry point per Vercel
   └── backend/
       ├── server.js
       ├── package.json
       └── ...
   ```

4. **Configura Root Directory in Vercel:**
   - Settings → General → Root Directory: `backend`
   - Questo dice a Vercel di cercare i file nella cartella backend

## Configurazione Consigliata

**Per Vercel, la configurazione migliore è:**

1. **Root Directory**: `backend` (in Vercel Settings)
2. **vercel.json**: Nella root del repository (già creato)
3. **api/index.js**: Nella root del repository (già creato)

Questo permette a Vercel di:
- Trovare il `package.json` nella cartella backend
- Eseguire `npm install` nella cartella backend
- Usare `api/index.js` come entry point
- Servire tutte le route correttamente

## Test Rapido

Dopo il deploy, apri nel browser:
```
https://easystore-backend.vercel.app/api/status
```

Dovresti vedere:
```json
{
  "online": true,
  "timestamp": "...",
  "uptime": ...,
  "environment": "production",
  "version": "1.0.0"
}
```

Se funziona, configura il frontend con `backend-config.html` usando:
```
https://easystore-backend.vercel.app/api
```


