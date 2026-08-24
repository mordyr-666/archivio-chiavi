# 🔑 Gestione Archivio Chiavi Condominio

## Descrizione
Web app completa per la gestione dell'archivio chiavi condominiali con funzionalità di tracciamento consegne, ricerca avanzata e generazione report PDF.

## Versione
**v1.0.0** - 23 Agosto 2026

## Sviluppatori
- **mordyr** - Lead Developer
- **Claude (Anthropic)** - AI Assistant

## Funzionalità

### ✨ Gestione Chiavi
- Inserimento chiavi con codice univoco, nome condominio e proprietario
- Modifica e eliminazione chiavi esistenti
- Visualizzazione stato (disponibile/consegnata)
- Validazione codice univoco

### 📦 Consegne e Riconsegne
- Registrazione consegne con data, nome e motivazione
- Registrazione riconsegne
- Tracciamento completo dello storico
- Aggiornamento automatico stato chiavi

### 🔍 Ricerca Avanzata
- Ricerca per nome condominio
- Ricerca per nome proprietario
- Filtri combinabili
- Visualizzazione risultati con ultimo movimento

### 📄 Report PDF
- Generazione report con filtri personalizzabili
- Filtro per condominio
- Filtro per proprietario
- Filtro per stato (disponibili/consegnate)
- Intestazione con data e operatore
- Tabella professionale

### 💾 Backup Automatico
- **Backup automatico ogni 5 minuti**
- Backup dopo ogni aggiunta/modifica/eliminazione
- Download backup JSON locale
- Supporto preparato per Google Drive (richiede OAuth2)
- Timestamp ultimo backup

### 👥 Multi-Utente
- Supporto per più operatori contemporaneamente
- Sincronizzazione in tempo reale tramite localStorage
- Identificazione operatore per ogni operazione
- Gestione impostazioni operatore

### ⚙️ Impostazioni
- Configurazione nome operatore
- Percorso backup locale
- ID cartella Google Drive
- Attivazione/disattivazione backup automatico
- **Salvataggio automatico impostazioni**

## Installazione

1. Scarica tutti i file nella stessa cartella:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `README.md`

2. Apri `index.html` con un browser web moderno (Chrome, Firefox, Edge)

3. Al primo avvio, inserisci il nome dell'operatore

## Utilizzo

### Primo Avvio
1. Apri l'applicazione
2. Inserisci il tuo nome operatore quando richiesto
3. Configura le impostazioni di backup (⚙️)

### Gestione Chiavi
1. Vai alla tab "Archivio Chiavi"
2. Clicca "➕ Aggiungi Chiave"
3. Compila i campi obbligatori
4. Clicca "Salva"

### Consegna Chiavi
1. Vai alla tab "Consegne/Riconsegne"
2. Clicca "➕ Nuova Consegna/Riconsegna"
3. Seleziona la chiave
4. Scegli il tipo (Consegna/Riconsegna)
5. Compila data, nome e motivazione
6. Clicca "Salva"

### Ricerca
1. Vai alla tab "Ricerca"
2. Inserisci condominio e/o proprietario
3. Clicca "🔍 Cerca"

### Generazione PDF
1. Vai alla tab "Stampa PDF"
2. Seleziona i filtri desiderati
3. Clicca "📄 Genera PDF"

### Backup Manuale
1. Clicca "💾 Backup Manuale" in qualsiasi momento
2. Il file JSON verrà scaricato automaticamente

## Tecnologie Utilizzate
- **HTML5** - Struttura
- **CSS3** - Stile e responsive design
- **JavaScript (ES6+)** - Logica applicativa
- **localStorage** - Persistenza dati e sincronizzazione
- **jsPDF** - Generazione PDF
- **jsPDF-AutoTable** - Tabelle PDF

## Caratteristiche Tecniche

### Sincronizzazione Multi-Utente
L'app utilizza `localStorage` e `storage events` per sincronizzare i dati tra più schede/finestre aperte contemporaneamente. Ogni modifica viene immediatamente propagata a tutti gli utenti connessi.

### Backup Automatico
- Eseguito ogni 5 minuti in background
- Eseguito dopo ogni operazione CRUD
- File JSON con timestamp
- Struttura dati completa per ripristino

### Validazioni
- Codice univoco per ogni chiave
- Controllo stato per consegne/riconsegne
- Validazione campi obbligatori
- Conferma eliminazioni

## Struttura Dati

```javascript
{
  "keys": [
    {
      "id": "timestamp",
      "codice": "A001",
      "condominio": "Residenza Milano",
      "proprietario": "Mario Rossi",
      "stato": "disponibile",
      "createdAt": "ISO date",
      "updatedAt": "ISO date"
    }
  ],
  "deliveries": [
    {
      "id": "timestamp",
      "keyId": "key_id",
      "tipo": "consegna",
      "data": "ISO datetime",
      "nome": "Giuseppe Verdi",
      "motivazione": "Manutenzione",
      "operator": "Nome Operatore",
      "createdAt": "ISO date"
    }
  ],
  "settings": {
    "operator": "Nome Operatore",
    "backupLocal": "C:\\Backup\\Chiavi",
    "googleDrive": "folder_id",
    "autoBackup": true
  }
}
```

## Browser Supportati
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Edge 90+
- ✅ Safari 14+
- ✅ Opera 76+

## Sicurezza
- Tutti i dati sono salvati localmente nel browser
- Nessuna trasmissione dati a server esterni
- Backup esportabili per sicurezza
- Validazione input lato client

## Roadmap Future
- [ ] Integrazione completa Google Drive con OAuth2
- [ ] Export/Import da file Excel
- [ ] Notifiche push per chiavi consegnate da troppo tempo
- [ ] Statistiche e dashboard
- [ ] Autenticazione multi-utente con password
- [ ] Database server per sincronizzazione cloud

## Limitazioni Attuali
- Backup Google Drive richiede configurazione OAuth2 manuale
- Dati salvati solo nel browser locale
- Limite storage browser (circa 5-10MB)

## Supporto
Per problemi o suggerimenti, contattare: **mordyr**

## Licenza
Proprietaria - Tutti i diritti riservati

---

**Data Revisione:** 23 Agosto 2026  
**Versione:** 1.0.0  
**Sviluppatori:** mordyr, Claude (Anthropic)
