# Live-Gespräch

Die Ansicht `/live` nimmt Ton im Browser auf, lässt ihn lokal von Whisper transkribieren und schickt den Text in dieselbe Agent-Pipeline wie ein hochgeladenes Transkript.

## Nur lokal

Der Vite-Dev-Server nimmt `POST /api/transcribe` und `POST /api/agent` entgegen und ruft Azure OpenAI selbst auf. Der Schlüssel steht in `.env.local` ohne `VITE_`-Präfix und gelangt nicht ins Browser-Bundle.

Dieser Weg gilt nur für `npm run dev` auf dem eigenen Rechner. Ein Deploy, der Power-Apps-Build und `vite preview` haben diesen Proxy nicht. Für den Betrieb braucht es eine Azure Function oder einen freigegebenen Connector, der den Schlüssel serverseitig hält. Den Schlüssel nicht in die App, nicht in `VITE_`-Variablen und nicht ins Repository legen.

## Variablen

`.env.example` enthält die Namen mit leeren Werten. Eintragen in `.env.local`:

| Variable | Inhalt |
|---|---|
| `AZURE_OPENAI_ENDPOINT` | Resource-URL, mit oder ohne `/openai/v1` |
| `AZURE_OPENAI_API_KEY` | Schlüssel des Azure-OpenAI-Zugangs |
| `AZURE_OPENAI_WHISPER_DEPLOYMENT` | Name des Whisper-Deployments |
| `AZURE_OPENAI_CHAT_DEPLOYMENT` | Name des Chat-Deployments für die Zuordnung |
| `AZURE_OPENAI_API_VERSION` | API-Version, zum Beispiel `2025-04-01-preview` |

`AZURE_OPENAI_DEPLOYMENT` bleibt als früherer Name für das Chat-Deployment gültig, wenn `AZURE_OPENAI_CHAT_DEPLOYMENT` leer ist.

## Ablauf

- Tonquelle ist standardmässig ein geteiltes Fenster oder ein Tab (`getDisplayMedia`, `audio: true`), damit der Teams-Call hörbar ist. Das Mikrofon ist die zweite Quelle.
- MediaRecorder schreibt webm/opus in Stücken von 15 Sekunden. Das nächste Stück beginnt 2 Sekunden vor dem Ende des vorigen.
- Jedes Stück geht an Whisper (`audio/transcriptions`, Sprache `de`). Ein Fehler wird einmal wiederholt, bei HTTP 429 erst nach `Retry-After`. Danach wird das Stück übersprungen, die Aufnahme läuft weiter.
- Die Pipeline läuft nicht pro Stück. Sie läuft höchstens alle 30 Sekunden oder wenn mindestens 240 neue Zeichen da sind, und noch einmal beim Stop.
- Das Modell ordnet nur zu. Preise kommen aus dem Katalog, der aus Dataverse gespeist wird. Mehrdeutige Produkte werden eine Frage und keine Zeile in der Kalkulation.
- Gegen Ende des Gesprächs, nach acht Minuten oder nach dem Stop, zeigt die Ansicht die offenen Fragen.
- Der Hinweis, dass mitgeschrieben wird, bleibt stehen, solange die Aufnahme läuft.
- Nach dem Stop lässt sich die Mitschrift als Textdatei laden und die Kalkulation wie bisher speichern.
