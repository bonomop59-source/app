# 🚀 Guida Completa: Deploy Backend su Vercel

## 📋 Prerequisiti

1. Account GitHub (gratuito)
2. Account Vercel (gratuito, si collega con GitHub)
3. Backend già preparato nella cartella `backend/`

## 🚀 Deploy su Vercel

### Passo 1: Prepara il Backend

Assicurati che il backend abbia:
- ✅ `package.json` con script `start`
- ✅ File `vercel.json` (già creato)
- ✅ File `api/index.js` (già creato)
- ✅ File `.env.example` con tutte le variabili necessarie

### Passo 2: Crea Progetto su Vercel

1. Vai su [vercel.com](https://vercel.com)
2. Clicca "Login" e accedi con GitHub
3. Clicca "Add New..." → "Project"
4. Seleziona il repository con il backend
5. Vercel rileverà automaticamente Node.js

### Passo 3: Configurazione Vercel

**IMPORTANTE**: Vercel richiede configurazioni specifiche:

1. **Root Directory**: Se il backend è in una sottocartella, imposta:
   - Root Directory: `backend`

2. **Build Command**: Lascia vuoto o usa:
   ```
   npm install
   ```

3. **Output Directory**: Lascia vuoto (non necessario per serverless)

4. **Install Command**: 
   ```
   npm install
   ```

### Passo 4: Configura Variabili d'Ambiente

1. Nel progetto Vercel, vai su "Settings" → "Environment Variables"
2. Aggiungi tutte le variabili da `.env.example`:
   - `MONGODB_URI` - URI MongoDB (usa MongoDB Atlas gratuito)
   - `JWT_SECRET` - Chiave segreta per JWT (genera una stringa casuale)
   - `JWT_EXPIRES_IN` - Durata token (es: `7d`)
   - `NODE_ENV` - Ambiente (es: `production`)
   - `CORS_ORIGIN` - Origine permessa (es: `https://easystoreapp.netlify.app`)

### Passo 5: Deploy

1. Clicca "Deploy"
2. Vercel deployerà automaticamente il backend
3. Al termine, otterrai un URL tipo:
   - `https://easystore-backend.vercel.app`

### Passo 6: Configura il Frontend

1. L'URL del backend è: `https://easystore-backend.vercel.app`
2. L'URL API completo è: `https://easystore-backend.vercel.app/api`
3. Apri `backend-config.html` nell'app
4. Incolla l'URL: `https://easystore-backend.vercel.app/api`
5. Clicca "Testa e Salva"

## 🔧 Configurazione Avanzata

### Dominio Personalizzato (Opzionale)

1. In Vercel, vai su "Settings" → "Domains"
2. Aggiungi il tuo dominio (es: `api.easystore.app`)
3. Configura i DNS del tuo dominio come indicato

### MongoDB Atlas (Database Gratuito)

1. Vai su [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Crea account gratuito
3. Crea un cluster gratuito (M0)
4. Crea un utente database
5. Whitelist IP `0.0.0.0/0` (permetti tutti gli IP)
6. Copia la connection string
7. Sostituisci `<password>` con la password dell'utente
8. Incolla in Vercel come `MONGODB_URI`

### Monitoraggio e Log

- Vercel mostra automaticamente i log in tempo reale
- Vai su "Deployments" per vedere lo stato dei deploy
- I log sono disponibili in "View Logs" di ogni deployment

## 🐛 Troubleshooting

### Backend non risponde

1. **Verifica che il deploy sia completato:**
   - Vai su "Deployments" in Vercel
   - Assicurati che lo status sia "Ready"

2. **Controlla i log:**
   - Vai su "View Logs" in Vercel
   - Cerca errori di avvio

3. **Verifica variabili d'ambiente:**
   - Assicurati che tutte le variabili siano configurate
   - Verifica che siano impostate per "Production"

4. **Testa l'endpoint:**
   - Apri l'URL + `/api/status` nel browser
   - Dovresti vedere: `{"online": true, ...}`

### CORS Error

1. In Vercel, vai su "Settings" → "Environment Variables"
2. Aggiungi/modifica `CORS_ORIGIN`:
   - Per sviluppo: `*`
   - Per produzione: URL del frontend (es: `https://easystoreapp.netlify.app`)

**Nota**: Il backend già supporta automaticamente domini `.netlify.app` e `.vercel.app`, quindi CORS dovrebbe funzionare senza configurazione aggiuntiva.

### Database non si connette

1. Verifica `MONGODB_URI` in Vercel
2. Controlla che MongoDB Atlas abbia whitelist `0.0.0.0/0`
3. Verifica username e password nel connection string

### URL non funziona

1. **Verifica formato URL:**
   - Deve finire con `/api`
   - Esempio corretto: `https://easystore-backend.vercel.app/api`

2. **Prova varianti:**
   - Se l'URL è `https://easystore-backend.vercel.app`, usa `https://easystore-backend.vercel.app/api`

3. **Usa backend-config.html:**
   - Apri `backend-config.html`
   - Incolla l'URL
   - Clicca "Testa e Salva"
   - Il sistema proverà automaticamente varianti

## 📝 Note Importanti

- ⚠️ **Vercel usa serverless functions** - Il backend viene eseguito come funzione serverless
- ✅ **File `vercel.json` e `api/index.js`** sono già configurati
- 🔄 **Redeploy automatico** - Ogni push su GitHub triggera un nuovo deploy
- 💾 **Variabili d'ambiente** - Devono essere configurate in Vercel, non in `.env` (che non viene usato in produzione)

## 🎯 Checklist Finale

- [ ] Backend deployato su Vercel
- [ ] Variabili d'ambiente configurate
- [ ] URL pubblico ottenuto
- [ ] URL configurato in `backend-config.html`
- [ ] Test endpoint `/api/status` funziona
- [ ] Frontend si connette al backend
- [ ] Login/Registrazione funzionano
- [ ] Messaggi si salvano correttamente

## 🆘 Supporto

Se hai problemi:
1. Controlla i log in Vercel
2. Usa `backend-config.html` per testare l'URL
3. Verifica che tutte le variabili d'ambiente siano corrette
4. Controlla che il backend risponda a `/api/status`

## 🔗 Link Utili

- [Vercel Documentation](https://vercel.com/docs)
- [Vercel Serverless Functions](https://vercel.com/docs/functions/serverless-functions)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)


