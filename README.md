<div align="center">
<img width="1200" alt="La Scheda di Giuseppe" src="https://storage.googleapis.com/aistudio-public/gallery/78a63529-680c-4577-843c-23842c5567b4/la-scheda-di-giuseppe.png">
<h1>La Scheda di Giuseppe</h1>
</div>

---

> [!NOTE]
> **Questa app è stata creata con [AI Studio](https://aistudio.google.com/build).**

Un'applicazione per monitorare i tuoi allenamenti in palestra, con un coach AI integrato per analizzare le tue performance e darti consigli.

## Funzionalità Principali

- **Dashboard Personalizzabile**: Visualizza i tuoi piani di allenamento, le statistiche settimanali e gli obiettivi.
- **Registrazione Dettagliata**: Traccia serie, ripetizioni e peso per ogni esercizio.
- **AI Coach**: Ottieni analisi dettagliate e suggerimenti dopo ogni allenamento.
- **Statistiche e Grafici**: Monitora i tuoi progressi nel tempo con grafici interattivi.
- **Funzionalità Offline**: L'app funziona anche senza connessione a internet.
- **Backup e Ripristino**: Esporta e importa tutti i tuoi dati per non perdere mai i progressi.

## Stack Tecnologico

- **Framework**: React.js con TypeScript
- **Stile**: Tailwind CSS
- **Intelligenza Artificiale**: Google Gemini API
- **Grafici**: Recharts
- **Build Tool**: Vite

## Avvio del Progetto

1.  **Installa le dipendenze**:
    ```bash
    npm install
    ```

2.  **Crea un file `.env`**:
    Aggiungi la tua chiave API di Google Gemini in un file `.env` nella root del progetto.
    ```
    GEMINI_API_KEY=TUA_CHIAVE_API
    ```

3.  **Avvia il server di sviluppo**:
    ```bash
    npm run dev
    ```

4.  **Apri il browser**:
    Naviga a `http://localhost:3000`.

## Build per la Produzione

Per creare una build ottimizzata per la produzione:

```bash
npm run build
```
