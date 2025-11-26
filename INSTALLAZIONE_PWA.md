# 📱 Guida Installazione PWA - EasyStore

## 🎯 Cos'è una PWA?

Una **Progressive Web App (PWA)** è un'applicazione web che può essere installata direttamente sul dispositivo senza passare per gli store (Play Store, App Store). Funziona come un'app nativa ma è accessibile tramite browser.

---

## ✅ **Vantaggi**

- ✅ **Installazione diretta** - Nessun store necessario
- ✅ **Funziona offline** - Service Worker per caching
- ✅ **Icona sulla home** - Come un'app nativa
- ✅ **Aggiornamenti automatici** - Si aggiorna da sola
- ✅ **Condivisione facile** - Basta un link
- ✅ **Multi-piattaforma** - Funziona su Android, iOS, Desktop

---

## 🚀 **Come Installare l'App**

### **Su Android (Chrome/Edge)**

1. **Apri il link dell'app** nel browser Chrome o Edge
2. **Attendi il prompt** "Aggiungi alla schermata home"
3. **Oppure**:
   - Tocca il menu (3 punti in alto a destra)
   - Seleziona "Aggiungi alla schermata home" o "Installa app"
4. **Conferma** l'installazione
5. L'icona apparirà sulla home screen!

### **Su iOS (Safari)**

1. **Apri il link dell'app** in Safari
2. **Tocca il pulsante Condividi** (freccia in alto)
3. **Scorri e seleziona** "Aggiungi alla schermata Home"
4. **Personalizza il nome** (opzionale)
5. **Tocca "Aggiungi"**
6. L'icona apparirà sulla home screen!

### **Su Desktop (Chrome/Edge)**

1. **Apri il link dell'app** nel browser
2. **Cerca l'icona di installazione** nella barra degli indirizzi (o menu)
3. **Clicca "Installa"** o "Aggiungi a schermata principale"
4. L'app si aprirà in una finestra dedicata!

---

## 🌐 **Distribuzione**

### **Opzione 1: Hosting Web Gratuito**

#### **Netlify (Consigliato)**
1. Vai su [netlify.com](https://netlify.com)
2. Crea account gratuito
3. Trascina la cartella del progetto
4. L'app sarà online con URL tipo: `https://easystore-xxx.netlify.app`
5. Condividi il link!

#### **Vercel**
1. Vai su [vercel.com](https://vercel.com)
2. Collega il repository GitHub
3. Deploy automatico
4. URL tipo: `https://easystore.vercel.app`

#### **GitHub Pages**
1. Crea repository GitHub
2. Vai su Settings > Pages
3. Seleziona branch e cartella
4. URL tipo: `https://username.github.io/easystore`

### **Opzione 2: Server Proprio**

#### **Con Node.js + Express**
```javascript
// server-static.js
const express = require('express');
const path = require('path');
const app = express();

// Servi file statici
app.use(express.static(path.join(__dirname)));

// Tutte le route vanno a index.html (per SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server avviato su porta ${PORT}`);
});
```

#### **Con Nginx**
```nginx
server {
    listen 80;
    server_name easystore.tuosito.com;
    root /var/www/easystore;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache per PWA
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## 🔧 **Configurazione per Produzione**

### **1. Aggiorna API URL**

Modifica `api-client.js`:
```javascript
// Per produzione, usa il dominio reale
const API_BASE_URL = 'https://api.tuosito.com/api';
// O usa variabile d'ambiente
const API_BASE_URL = process.env.API_URL || 'http://localhost:3001/api';
```

### **2. HTTPS Obbligatorio**

⚠️ **IMPORTANTE**: Le PWA richiedono HTTPS (tranne localhost)

- **Netlify/Vercel**: HTTPS automatico
- **Server proprio**: Usa Let's Encrypt (gratuito)

### **3. Ottimizza Icone**

Crea icone in diverse dimensioni:
- `icon-192x192.png`
- `icon-512x512.png`

Aggiorna `manifest.json`:
```json
{
  "icons": [
    {
      "src": "icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

---

## 📋 **Checklist Pre-Deploy**

- [ ] ✅ HTTPS configurato
- [ ] ✅ `manifest.json` presente
- [ ] ✅ `service-worker.js` registrato
- [ ] ✅ Icone create (192x192, 512x512)
- [ ] ✅ API URL aggiornato per produzione
- [ ] ✅ Testato su mobile
- [ ] ✅ Testato installazione
- [ ] ✅ Testato funzionamento offline

---

## 🧪 **Test Locale**

### **Test con Server Locale**

```bash
# Installa http-server
npm install -g http-server

# Avvia server locale
http-server -p 8080

# Apri http://localhost:8080
```

### **Test Service Worker**

1. Apri Chrome DevTools (F12)
2. Vai su **Application** > **Service Workers**
3. Verifica che sia registrato
4. Vai su **Application** > **Manifest**
5. Verifica che il manifest sia valido

---

## 🎨 **Personalizzazione**

### **Colori Tema**

Modifica `manifest.json`:
```json
{
  "theme_color": "#00e6d1",  // Colore barra stato
  "background_color": "#000000"  // Colore splash screen
}
```

### **Nome App**

Modifica `manifest.json`:
```json
{
  "name": "EasyStore",
  "short_name": "ES"
}
```

---

## 🐛 **Risoluzione Problemi**

### **App non installabile**

- ✅ Verifica HTTPS (obbligatorio)
- ✅ Verifica `manifest.json` valido
- ✅ Verifica Service Worker registrato
- ✅ Verifica che il browser supporti PWA

### **Service Worker non funziona**

- ✅ Verifica che il file sia accessibile
- ✅ Verifica console per errori
- ✅ Pulisci cache browser
- ✅ Verifica che sia servito via HTTPS

### **Icone non appaiono**

- ✅ Verifica che i file esistano
- ✅ Verifica path corretti in `manifest.json`
- ✅ Verifica dimensioni corrette (min 192x192)

---

## 📱 **Link Condivisibile**

Una volta deployata, condividi semplicemente il link:

```
https://easystore.tuosito.com
```

Gli utenti possono:
1. Aprire il link
2. Installare l'app
3. Usarla come app nativa!

---

## 🎉 **Fatto!**

L'app è ora installabile da qualsiasi dispositivo tramite un semplice link, senza bisogno di store!

**Pro Tip**: Aggiungi un QR code al link per installazione ancora più facile!




