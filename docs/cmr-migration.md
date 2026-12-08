# Migration auf Copilot Managed Runtime

Die App liegt in `mcs_costcalculator_cmr`, neben `mcs_costcalculator_v02`. Am bestehenden Projekt wurde nichts gelöscht. Deploy ist nicht gelaufen.

App-ID `4336266d-3b57-4c30-9828-c13d21b60e36`. Umgebungs-ID `2ef7b7ba-9391-e1d7-8f8e-2ccc317b6d4f`. Angemeldet als `loan.delessert@isolutions.ch`. Die Umgebung der App ist `https://org71950d06.api.crm17.dynamics.com`.

## Ausgeführte Schritte

1. Node v26.6.0 und Git 2.54.0 waren schon über den verlangten Versionen. Git Credential Manager 3.0.2 liegt unter `~/.local/gcm`, weil das Homebrew-Cask sudo braucht. `git-credential-manager configure` hat den Benutzer-Helfer in `~/.gitconfig` eingetragen. Die hostspezifischen Helfer für GitHub und Origin sind geblieben.
2. `npm install -g @microsoft/cmr-cli`. `ms --version` meldet 1.1.0. `ms auth login` war erfolgreich.
3. `ms app create` hat das offizielle Vite-Template angelegt und die App auf der Plattform erzeugt. Apple Git kann das Plattform-Remote nicht über HTTP/2 holen (`libcurl`: Feature zur Build-Zeit nicht enthalten). Im Repo gilt deshalb nur lokal `http.version=HTTP/1.1`. Der erste Push scheiterte an zwei unabhängigen Historien. Die wurden mit `git pull origin main --no-rebase --allow-unrelated-histories` zusammengeführt und nach `origin/main` geschoben. Der portierte Code ist nicht committet.
4. React-Seiten, Kalkulation, Tests, Word-Vorlage, Tailwind, Figtree und `server/marketplace` wurden aus v02 kopiert. `@microsoft/power-apps` und `power.config.json` sind nicht mitgekommen. Vite nutzt `copilotManagedRuntime()` aus `@microsoft/cmr-apps-vite-plugin`.
5. Datenzugriff geht über `lib/data/repository.ts`. Standard ist `mock`. `VITE_DATA_SOURCE=platform` oder `dataverse` wählt die Plattform-Implementierung. Tests laufen ohne Tenant.
6. Connectors wurden mit `ms connector list --search dataverse` gelesen, nicht von Hand in `ms.config.json` geschrieben.

## Abweichungen von Auftrag und Doku

Die Doku und die CLI 1.1.0 gehen vor.

- `getContext()` aus `@microsoft/cmr-apps/app` liefert nur `appId`, `environmentId` und `sessionId`. Den Benutzer liefert `getUser()` aus `@microsoft/cmr-apps/auth`: `fullName`, `objectId`, `tenantId`. E-Mail und `systemUserId` gibt es dort nicht. Die Power-Apps-Felder `userPrincipalName` und `systemUserId` wurden nicht nachgebaut.
- `@microsoft/cmr-apps/auth/index.js` importiert `./UserProvider` ohne Dateiendung. Vitest unter Node kann das Modul nicht laden. Der Aufruf ist deshalb dynamisch und wird von den Tests nicht angefasst. Vite löst ihn auf.
- Die CLI kennt zwei Dataverse-Connectors, beide mit `isBlocked: false`:
  - `shared_commondataservice`, tabellarisch, «environment database»
  - `shared_commondataserviceforapps`, in der Liste `isTabular: false`, in der Hilfe aber der Connector für `--table` und `--dataverse-environment-id`
  Gebunden wurde `shared_commondataserviceforapps`, wie in der Hilfe und im Auftrag. Pro Aufruf eine Tabelle. Die Hilfe sagt, dass für diesen Connector derzeit nur ein logischer Tabellenname auf einmal gilt.
- Das Template setzt `erasableSyntaxOnly`. Der unveränderte Marketplace- und Live-Server nutzt Parameter-Properties. Die Option ist in `tsconfig.app.json` und `tsconfig.node.json` aus, sonst lässt sich der kopierte Server nicht prüfen.
- TypeScript 6 meldet `baseUrl` als veraltet. Die Alias `@/*` stehen nur noch unter `paths`.
- `lib/agent/bench` ist von `tsc` ausgenommen. TypeScript 6 verlangt dort `current`, TypeScript 5.9 im alten Projekt nicht. Die Fälle wurden nicht verändert und nicht neu gemessen.
- Der alte generierte Power-Apps-Client unter `src/generated/services/AccountsService.ts` wurde nicht übernommen. CMR erzeugt `generated/` selbst.

## Datenquellen

Governance blockiert die Dataverse-Connectors nicht. Es wurde kein Ersatz gebaut.

| Tabelle | Ergebnis |
|---|---|
| `mcs_kalkulation` | Gebunden. Service: `generated/services/Mcs_kalkulationsService.ts`. Lesen über `lib/data/platform-kalkulation.ts`. |
| `mcs_produkt` | 404, `EntityMetadata ... does not exist` auf org71950d06 |
| `mcs_kalkulationsposition` | dieselbe 404 |
| `mcs_marketplacemapping` | dieselbe 404 |
| `mcs_preishistorie` | dieselbe 404 |
| `account`, `opportunity` | nicht gebunden |

Die gebundene Tabelle hat andere Spalten als `docs/dataverse-mcs-anlage.md`: `mcs_name`, `mcs_kunde`, `mcs_snapshot`, `mcs_preisprouserundmonat`, `mcs_gesamtpreisprojahrnetto`, `mcs_status` mit Entwurf und Abgeschlossen. Die Kalkulationszeilen der App hängen nicht an dieser Tabelle. Lokal bleibt der Schalter auf mock.

`account` und `opportunity` brauchen `--dataverse-environment-id` mit einer GUID der CRM-Umgebung. `DATAVERSE_ENVIRONMENT_ID` in `.env.local` ist keine GUID. Die CLI hat keinen Befehl, der Umgebungen auflistet. `pac` ist nicht installiert. Die CRM-Organisation aus der bestehenden Konfiguration ist `org4b5f4d07.crm4.dynamics.com`. Ohne GUID wurde nichts an die CRM-Umgebung gehängt.

Der erste fehlgeschlagene Tabellenaufruf hat trotzdem die Connector-Verbindung angelegt (`connectionReferences` in `ms.config.json`, Authentifizierung Oauth, `dataSets` damals leer). `mcs_kalkulation` steht jetzt in `dataSets` dieser Verbindung.

## Lizenzen

Beim lokalen `ms app dev` und für Endbenutzer gilt die Lizenzprüfung. Power Apps Premium deckt alle Operationen ab, ohne Copilot Credits. Sonst Managed Application Copilot Credits: Start plus 0.1 Credits pro API-Aufruf. Ohne Guthaben kommt eine Warnung, danach eine Sperre nach 20 Operationen oder 5 Minuten. Andere CLI-Befehle prüfen die Lizenz nicht. CMR ist in berechtigten kommerziellen Tenants vorhanden, ohne separate Admin-Installation. DLP, ACP und Conditional Access gelten trotzdem.

## Was die IT noch freigeben muss

- System-Customizer in der Entwicklerumgebung `2ef7b7ba-9391-e1d7-8f8e-2ccc317b6d4f`, damit `mcs_produkt`, `mcs_kalkulationsposition`, `mcs_marketplacemapping` und `mcs_preishistorie` angelegt werden können. Die vier Tabellen fehlen. Der Connector ist erlaubt.
- Die GUID der CRM-Umgebung `org4b5f4d07.crm4.dynamics.com`, plus eine nur lesende Dataverse-Verbindung für `account` und `opportunity`. Danach, pro Tabelle:

```bash
ms app add data-source --connector shared_commondataserviceforapps --as table --table account --dataverse-environment-id <crm-guid> --use-sso
ms app add data-source --connector shared_commondataserviceforapps --as table --table opportunity --dataverse-environment-id <crm-guid> --use-sso
```

- Power Apps Premium oder Copilot Credits für jede Person, die `ms app dev` oder die veröffentlichte App nutzt.
- Falls Chrome oder Edge den Local-Play-Link sperrt: Zugriff auf lokale Netzwerke für `https://play.preview.managedapps.cloud.microsoft` erlauben. Der Link aus diesem Lauf lautet `https://play.preview.managedapps.cloud.microsoft/apps/dev?ms_localGatewayAppUrl=http%3A%2F%2Flocalhost%3A3000%2F`.
- Die Oauth-Verbindung zum Dataverse-Connector liegt auf dem Konto, das `ms auth login` ausgeführt hat. Weitere Benutzer brauchen dieselbe Freigabe, wenn sie die Verbindung mitbenutzen.
- Entra für den Teams-Live-Agent ist eine eigene Sache und hier nicht eingerichtet.

## Lokal geprüft

`npx tsc -b` ist sauber. Vitest ohne den Agent-Benchmark: 17 Dateien, 109 Tests, darunter Kalkulation und Word-Export.

`ms app dev` läuft. Im Browser auf `http://localhost:3000`:

- Kalkulation, AI, Produkte und Einstellungen laden.
- In der Kalkulation TestkundeWord steht «Total pro Monat CHF 36'009.76». Menge von Workplace as a Service von 1 auf 2 hebt das Total auf CHF 36'052.76. Die Menge wurde danach auf 1 zurückgesetzt, das Total wieder auf CHF 36'009.76.

`ms app deploy` wurde nicht ausgeführt.
