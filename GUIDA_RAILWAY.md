# 🚂 Guida Completa: Deploy Backend su Railway

## 📋 Prerequisiti

1. Account GitHub (gratuito)
2. Account Railway (gratuito, si collega con GitHub)
3. Backend già preparato nella cartella `backend/`

## 🚀 Deploy su Railway

### Passo 1: Prepara il Backend

Assicurati che il backend abbia:
- ✅ `package.json` con script `start` e `dev`
- ✅ File `.env.example` con tutte le variabili necessarie
- ✅ Porta configurabile tramite variabile `PORT` (Railway la imposta automaticamente)

### Passo 2: Crea Progetto su Railway

1. Vai su [railway.app](https://railway.app)
2. Clicca "Login" e accedi con GitHub
3. Clicca "New Project"
4. Seleziona "Deploy from GitHub repo"
5. Autorizza Railway ad accedere ai tuoi repository
6. Seleziona il repository con il backend
7. Railway rileverà automaticamente Node.js

### Passo 3: Configura Variabili d'Ambiente

1. Nel progetto Railway, vai su "Variables"
2. Aggiungi tutte le variabili da `.env.example`:
   - `MONGODB_URI` - URI MongoDB (usa MongoDB Atlas gratuito)
   - `JWT_SECRET` - Chiave segreta per JWT (genera una stringa casuale)
   - `JWT_EXPIRES_IN` - Durata token (es: `7d`)
   - `NODE_ENV` - Ambiente (es: `production`)
   - `CORS_ORIGIN` - Origine permessa (es: `*` o URL del frontend)

### Passo 4: Ottieni l'URL Pubblico

1. Vai su "Settings" → "Networking"
2. Clicca "Generate Domain" (se non c'è già un dominio)
3. Railway genererà un URL tipo:
   - `https://easystore-backend-production.up.railway.app`
   - OPPURE
   - `https://[nome-progetto]-[random].railway.app`

### Passo 5: Configura il Frontend

1. Copia l'URL generato da Railway
2. Aggiungi `/api` alla fine:
   - Esempio: `https://easystore-backend-production.up.railway.app/api`
3. Apri `backend-config.html` nell'app
4. Incolla l'URL completo
5. Clicca "Testa e Salva"

## 🔧 Configurazione Avanzata

### Dominio Personalizzato (Opzionale)

1. In Railway, vai su "Settings" → "Networking"
2. Clicca "Custom Domain"
3. Aggiungi il tuo dominio (es: `api.easystore.app`)
4. Configura i DNS del tuo dominio come indicato

### MongoDB Atlas (Database Gratuito)

1. Vai su [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Crea account gratuito
3. Crea un cluster gratuito (M0)
4. Crea un utente database
5. Whitelist IP `0.0.0.0/0` (permetti tutti gli IP)
6. Copia la connection string
7. Sostituisci `<password>` con la password dell'utente
8. Incolla in Railway come `MONGODB_URI`

### Monitoraggio e Log

- Railway mostra automaticamente i log in tempo reale
- Vai su "Deployments" per vedere lo stato dei deploy
- I log sono disponibili in "View Logs"

## 🐛 Troubleshooting

### Backend non risponde

1. **Verifica che il deploy sia completato:**
   - Vai su "Deployments" in Railway
   - Assicurati che lo status sia "Active"

2. **Controlla i log:**
   - Vai su "View Logs" in Railway
   - Cerca errori di avvio

3. **Verifica variabili d'ambiente:**
   - Assicurati che tutte le variabili siano configurate
   - Controlla che `PORT` non sia impostata (Railway la gestisce)

4. **Testa l'endpoint:**
   - Apri l'URL + `/api/status` nel browser
   - Dovresti vedere: `{"online": true, ...}`

### CORS Error

1. In Railway, vai su "Variables"
2. Aggiungi/modifica `CORS_ORIGIN`:
   - Per sviluppo: `*`
   - Per produzione: URL del frontend (es: `https://easystore.netlify.app`)

### Database non si connette

1. Verifica `MONGODB_URI` in Railway
2. Controlla che MongoDB Atlas abbia whitelist `0.0.0.0/0`
3. Verifica username e password nel connection string

### URL non funziona

1. **Verifica formato URL:**
   - Deve finire con `/api`
   - Esempio corretto: `https://easystore-backend.railway.app/api`

2. **Prova varianti:**
   - Se l'URL è `.railway.app`, prova anche `.up.railway.app`
   - Se l'URL è `.up.railway.app`, prova anche `.railway.app`

3. **Usa backend-config.html:**
   - Apri `backend-config.html`
   - Incolla l'URL
   - Clicca "Testa e Salva"
   - Il sistema proverà automaticamente varianti

## 📝 Note Importanti

- ⚠️ **Railway può cambiare l'URL** se fai redeploy o cambi configurazione
- ✅ **Salva sempre l'URL** in `backend-config.html` per riferimento
- 🔄 **Ricarica l'app** dopo aver configurato l'URL backend
- 💾 **Backup variabili d'ambiente** - Railway non le mostra dopo averle salvate

## 🎯 Checklist Finale

- [ ] Backend deployato su Railway
- [ ] Variabili d'ambiente configurate
- [ ] URL pubblico ottenuto
- [ ] URL configurato in `backend-config.html`
- [ ] Test endpoint `/api/status` funziona
- [ ] Frontend si connette al backend
- [ ] Login/Registrazione funzionano
- [ ] Messaggi si salvano correttamente

## 🆘 Supporto

Se hai problemi:
1. Controlla i log in Railway
2. Usa `backend-config.html` per testare l'URL
3. Verifica che tutte le variabili d'ambiente siano corrette
4. Controlla che il backend risponda a `/api/status`



