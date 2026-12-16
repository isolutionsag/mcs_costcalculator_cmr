# Deploy — MCS Cost Calculator (Power Apps Code App)

Stand der Doku: [Power Apps code apps](https://learn.microsoft.com/en-us/power-apps/developer/code-apps/) und [Power Apps CLI](https://learn.microsoft.com/en-us/power-apps/developer/code-apps/reference/cli) (npm-Paket `@microsoft/power-apps-cli`, Befehl `pa`). Die älteren `pac code …`-Befehle sind laut Microsoft Legacy und werden zugunsten von `pa` abgelöst.

## Voraussetzungen

- Node.js LTS  
- Power-Platform-Umgebung mit **Code Apps** und Dataverse  
- Globale Tools:

```bash
npm install --global @microsoft/power-apps-cli
npm install --global @microsoft/power-apps
```

- Tabellen und Creator-Rolle gemäss `dataverse-schema.md` und `dataverse-rollen.md` von Hand angelegt  
- App-Benutzer der Gruppe `cc-creator` zugewiesen

## 1. Projekt initialisieren (einmalig)

`pa app init` legt die App in dieser CLI-Version nicht mehr an. `environmentId` setzt `npm run dataverse:env` aus `DATAVERSE_ENVIRONMENT_ID`. Die Tabellen heissen `mcs_…` und stehen im Abschnitt «Dataverse» der README; die `cc_…`-Namen weiter unten sind der ältere Entwurf.

Im Projektroot `mcs_costcalculator_v02`:

```bash
npm install
pa app init --display-name "MCS Cost Calculator" --environment-id <environment-id>
```

Oder interaktiv: `pa app init` (Login im Browser).

Trage in der erzeugten bzw. vorhandenen Konfiguration (u. a. `power.config.json` / von `pa app init` erzeugte Felder) ein:

| Feld | Wert |
|---|---|
| App-Anzeigename | MCS Cost Calculator |
| Environment-ID | GUID der Zielumgebung |
| Region | gemäss Tenant (z. B. prod) |
| Build-Pfad | `./dist` |
| Entry | `index.html` |

## 2. Datenquellen generieren (nach Tabellenanlage)

Pro Tabelle (Native Dataverse: **eine Tabelle pro Aufruf**):

```bash
pa app add data-source --connector dataverse --table cc_sektor
pa app add data-source --connector dataverse --table cc_schritt
pa app add data-source --connector dataverse --table cc_baustein
pa app add data-source --connector dataverse --table cc_kalkulation
pa app add data-source --connector dataverse --table cc_kalkulationszeile
```

Die CLI schreibt typisierte Modelle/Services unter `src/generated/` (bzw. dem vom Template vorgesehenen Pfad) und aktualisiert `.power/schemas`. Danach Stub-Dateien in `src/generated/` durch die generierten ersetzen bzw. Merge prüfen — die Adapter in `lib/api/dataverse-*.ts` erwarten die logischen Namen aus dem Schema.

## 3. Datenquelle wählen

| Umgebung | Variable |
|---|---|
| Lokal / Tests | `VITE_DATA_SOURCE=mock` |
| Push / Produktion | `VITE_DATA_SOURCE=dataverse` |

Lokal (Beispiel `.env`):

```bash
VITE_DATA_SOURCE=mock
```

Build für die Umgebung (CI oder vor dem Push):

```bash
VITE_DATA_SOURCE=dataverse npm run build
```

**Wichtig:** Fehlt `VITE_DATA_SOURCE`, bricht `npm run build` ab (Guard in `scripts/check-data-source.mjs`). So gelangen Mock-Daten nicht versehentlich in den Player-Build, wenn die Variable auf `dataverse` gesetzt ist; lokal bewusst `mock` setzen.

## 4. Lokal starten

```bash
# Nur Browser-Mock (ohne Player-Kontext)
VITE_DATA_SOURCE=mock npm run dev

# Mit Power Apps Player / lokalem Bridge (Dataverse braucht Kontext)
VITE_DATA_SOURCE=dataverse pa app run
```

Dataverse-Aufrufe funktionieren lokal nur im Power-Apps-Kontext (`pa app run` / Player), nicht im blanken Vite-Dev ohne Host.

## 5. Bauen und pushen

```bash
pa auth create   # falls noch nicht angemeldet (oder Login über pa app init)
VITE_DATA_SOURCE=dataverse npm run build
pa app push
```

Erfolgreicher Push liefert eine Power-Apps-URL. App im gleichen Browser-Profil wie der Tenant öffnen.

Legacy-Äquivalente (nur falls noch genutzt): `pac auth create`, `pac code push` — bevorzugte aktuelle Befehle sind `pa …`.

## 6. Abnahme-Checkliste

1. Creator legt Kalkulation an, bearbeitet Ablauf, lädt neu → Daten persistieren  
2. Zweiter Benutzer (anderer Owner) sieht die Kalkulation nicht  
3. Einreichen → Status In Prüfung, Eingaben gesperrt, Snapshots gesetzt  
4. `/profil` zeigt Name/UPN aus `getContext()`  
5. `npm test`, `npm run lint`, `npm run typecheck` grün

## Live-Gespräch

Die Browser-Transkription über `/api/transcribe` existiert nur im Vite-Dev-Server. Sie wird nicht mitdeployt. Betrieb braucht eine Azure Function oder einen freigegebenen Connector. Details stehen in `live-gespraech.md`.

## Grenzen (dokumentiert aus learn.microsoft.com)

- `IGetAllOptions` unterstützt `skipToken` für Seitenmarken; Dataverse kennt kein klassisches Offset-Paging wie SQL `OFFSET`. Die App nutzt deshalb Vor/Zurück bzw. «Weitere laden» mit Token/`nextLink`-Muster.  
- Lookups in Code Apps: Assoziation über Navigationseigenschaften bzw. Create-with-lookup; dedizierte Lookup-DX ist laut Docs noch im Ausbau.  
- Polymorphe Lookups, FetchXML, Alternate Keys: laut Docs nicht unterstützt.  
- Gespeicherte Views: `getSavedQuery` + `nextLink` (nicht `skipToken`); Mock-Executor unterstützt das nicht — nur gegen echte Umgebung testen.
