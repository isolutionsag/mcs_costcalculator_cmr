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
| `mcs_kalkulation` | Neu gelesen. Service: `generated/services/Mcs_kalkulationsService.ts`. Spalten weichen von der Vorlage ab, siehe unten. |
| `mcs_produkt` | Gebunden auf org71950d06. Einmaliger Katalogimport über den Play-Host: 232 Zeilen geschrieben, 0 fehlgeschlagen. |
| `mcs_kalkulationsposition` | Gebunden auf org71950d06. Entity-Set `mcs_kalkulationspositions`. Primärspalte ist `mcs_newcolumn`, nicht `mcs_name`. |
| `mcs_marketplacezuordnung` | Gebunden auf org71950d06. Entity-Set `mcs_marketplacezuordnungs`. Der frühere Name `mcs_marketplacemapping` existiert nicht. Primärspalte `mcs_newcolumn`. |
| `mcs_preishistorie` | Gebunden auf org71950d06. Entity-Set `mcs_preishistories`. Primärspalte ist `mcs_newcolumn`, nicht `mcs_name`. |
| `account` | Gebunden an `https://isolutions.api.crm4.dynamics.com` (Environment `bcfa2e50-1851-4f83-b619-ffb9f6f13032`). Service `AccountsService`, Entity-Set `accounts`. Die Suche liest `ListRecords` mit `contains(name,…)`. Die `accountid` wird als `mcs_crmid` gespeichert. |
| `opportunity` | Dieselbe Umgebung und dasselbe Dataset. Service `OpportunitiesService`. Die Kalkulation liest die Tabelle noch nicht. |

`mcs_kalkulation` nach dem Refresh gegen `docs/dataverse-mcs-anlage.md`: vorhanden sind `mcs_name`, `mcs_kunde`, `mcs_crmid`, `mcs_ansprechpartner`, `mcs_typ` (100000000 Betrieb, 100000001 Projekt, 100000002 Rahmenvertrag), `mcs_lizenzmodus` (100000000 Kommerziell, 100000001 NPO), `mcs_totalpromonat` (Dezimal), `mcs_bemerkung` (2000). Der Rabatt heisst `mcs_rabattinprozent`, nicht `mcs_rabattlizenzenprozent`. Status ist ein älteres Choice-Set: 861570000 Entwurf, 861570001 Abgeschlossen, 861570002 Prüfung offen, 861570003 Freigegeben, 861570004 Abgelehnt. Zusätzlich stehen noch `mcs_demo`, `mcs_snapshot`, `mcs_preisprouserundmonat` und `mcs_gesamtpreisprojahrnetto` (Währung). Diese vier schreibt die App nicht. Betrieb bleibt der gespeicherte Wert für Managed Services.

Speichern und Lesen auf `platform` laufen über `lib/data/platform-kalkulation.ts`. Ein Lauf im Play-Host hat eine Kalkulation und eine Position angelegt, zurückgelesen (Name, Kunde, Status Entwurf, Typ Projekt, Rabatt 5, Menge 2, Rabatt 10, Einzelpreis 15) und wieder gelöscht. `GetItem` antwortet für eine vorhandene Id mit 404, deshalb liest der Code per `ListRecords` und `mcs_kalkulationid eq …`. Ohne `VITE_DATA_SOURCE=platform` bleibt die Oberfläche auf mock.

`mcs_kalkulationsposition` hat Menge, Einzelpreis, Rabatt Prozent, Zeilentotal und Herkunft (100000000 Manuell, 100000001 Agent, 100000002 Vorschlag). Dazu `mcs_preismodell` (100000000 pro User, 100000001 Pauschal), `mcs_npopreis` (Dezimal, zwei Stellen), `mcs_buchungsart` (100000000 Jährlich Vorauszahlung, 100000001 Jährlich Verpflichtung, 100000002 Monatlich Verpflichtung, 100000003 Azure monatlich) und `mcs_incidentmanagement` (Ja = inkl. Incident). Der Lookup auf die Kalkulation ist `mcs_kalkulationid` und erforderlich, der auf das Produkt `mcs_produktid` und optional. Die Primärspalte heisst `mcs_newcolumn` («New column», 850 Zeichen). `mcs_name` fehlt.

`mcs_preishistorie` hat Preis, Einkaufspreis, Gültig ab, Quelle (100000000 Marketplace, 100000001 Manuell) und den optionalen Produkt-Lookup `mcs_produktid`. Die Primärspalte ist ebenfalls `mcs_newcolumn`. `mcs_name` fehlt.

## CRM-Umgebung

Die Befehlsreferenz und `ms app add data-source --help` kennen für eine Dataverse-Umgebung ausserhalb der App nur `--dataverse-environment-id`. Die Hilfe nennt dafür eine GUID. Ein Flag für die Organisations-URL oder den Unique Name gibt es nicht. `--dataset` ist das Dataset einer Tabelle (bei SQL die Datenbank, bei SharePoint die Website), nicht die Umgebungsadresse. Es gibt keinen Befehl, der Umgebungen auflistet. `ms connector list` und `ms app list` nehmen eine Umgebungs-ID entgegen, sie liefern keine Liste.

Versuche für `account`, Connector `shared_commondataserviceforapps`, `--as table`, `--use-sso`:

| Wert | Ergebnis |
|---|---|
| `a6bbab92-053e-490b-bd7e-5cd03763b746` | DNS-Fehler. Die CLI baut daraus `a6bbab92053e490bbd7e5cd03763b7.46.environment.api.powerplatform.com`. |
| `c805c58d-09e3-4c82-affe-30c8762cf3ee` | Derselbe DNS-Fehler, Host `c805c58d09e34c82affe30c8762cf3.ee.environment.api.powerplatform.com`. |
| `Default-a6bbab92-053e-490b-bd7e-5cd03763b746` | Erfolgreich. Dataset `https://org4b5f4d07.api.crm4.dynamics.com`, Tabelle `account` / Entity-Set `accounts`. |

`opportunity` mit demselben Präfix-Wert trifft `org4b5f4d07` und scheitert an der Tabelle, nicht an der Umgebungs-ID. Die CLI hat kein Flag, das eine Datenquelle auf Lesen beschränkt. `org4b5f4d07` («ISOLUTIONS AG (Upgrade)») ist leer: `account` liefert 0 Zeilen, `opportunity` existiert nicht. Die Datenquelle `account` ist mit `ms app remove data-source --name account --force` entfernt, `AccountsService` ist weg.

Das echte CRM ist `https://isolutions.crm4.dynamics.com`, Unique Name `isolutionsch2`, Organization ID `71802e42-36cb-47de-a862-52d27594804f`. Dort liegen `account` und `opportunity`. Die Hilfe von `ms app add data-source` kennt dafür nur `--dataverse-environment-id`. Ein Flag für die Organisations-URL gibt es nicht, `--dataset` ist keines. `https://isolutions.crm4.dynamics.com` wurde deshalb nicht übergeben.

Versuche am 9. Dezember 2026, Connector `shared_commondataserviceforapps`, `--as table`, `--use-sso`:

| Tabelle | `--dataverse-environment-id` | Ergebnis |
|---|---|---|
| `account` | `71802e42-36cb-47de-a862-52d27594804f` | DNS-Fehler. Die CLI baut daraus `71802e4236cb47dea86252d2759480.4f.environment.api.powerplatform.com`. |
| `account` | `isolutionsch2` | DNS-Fehler. Host `isolutionsc.h2.environment.api.powerplatform.com`. |
| `opportunity` | `71802e42-36cb-47de-a862-52d27594804f` | Dieselbe DNS-Meldung wie bei `account`. |
| `opportunity` | `isolutionsch2` | Dieselbe DNS-Meldung wie bei `account`. |

Die IT hat die Environment-ID `bcfa2e50-1851-4f83-b619-ffb9f6f13032` geliefert (Organisation isolutions AG). Sie steht in `lib/data/crm.ts` als `CRM_DATAVERSE_ENVIRONMENT_ID`. `--connector dataverse` lehnt die CLI ab, weil `shared_commondataservice` und `shared_commondataserviceforapps` beide passen. Gebunden wurde mit `shared_commondataserviceforapps`, `--as table`, `--use-sso` und dieser Environment-ID. Dataset ist `https://isolutions.api.crm4.dynamics.com`, Tabellen `account` und `opportunity`.

`searchCustomers` liest bei `VITE_DATA_SOURCE=platform` nur `account` (`ListRecords`, `contains(name,…)`). Die gewählte `accountid` geht in `mcs_crmid`. `mock` und `dataverse` bleiben bei den Beispielkunden. Ein abgelehnter Lesezugriff wirft die Meldung des Connectors in die Oberfläche. Lokal im Play-Host mit `VITE_DATA_SOURCE=platform`: die Suche nach «ISCP» lieferte einen Treffer, die `accountid` stimmt mit dem gelisteten Konto überein.

Der erste fehlgeschlagene Tabellenaufruf hat trotzdem die Connector-Verbindung angelegt (`connectionReferences` in `ms.config.json`, Authentifizierung Oauth, `dataSets` damals leer). `mcs_kalkulation` steht jetzt in `dataSets` dieser Verbindung.

## Lizenzen

Beim lokalen `ms app dev` und für Endbenutzer gilt die Lizenzprüfung. Power Apps Premium deckt alle Operationen ab, ohne Copilot Credits. Sonst Managed Application Copilot Credits: Start plus 0.1 Credits pro API-Aufruf. Ohne Guthaben kommt eine Warnung, danach eine Sperre nach 20 Operationen oder 5 Minuten. Andere CLI-Befehle prüfen die Lizenz nicht. CMR ist in berechtigten kommerziellen Tenants vorhanden, ohne separate Admin-Installation. DLP, ACP und Conditional Access gelten trotzdem.

## Was die IT noch freigeben muss

- `mcs_produkt` ist gebunden und mit 232 Katalogzeilen gefüllt. `mcs_kalkulationsposition`, `mcs_marketplacezuordnung` und `mcs_preishistorie` sind gebunden. Ihre Primärspalte bleibt `mcs_newcolumn`; die Oberfläche nennt das Feld Name. Der Rabatt auf `mcs_kalkulation` heisst `mcs_rabattinprozent`. Der Status nutzt die Werte ab 861570000.
- `account` und `opportunity` sind an Environment `bcfa2e50-1851-4f83-b619-ffb9f6f13032` gebunden (`https://isolutions.api.crm4.dynamics.com`). Die Kalkulation liest bisher nur `account`.

- Power Apps Premium oder Copilot Credits für jede Person, die `ms app dev` oder die veröffentlichte App nutzt.
- Falls Chrome oder Edge den Local-Play-Link sperrt: Zugriff auf lokale Netzwerke für `https://play.preview.managedapps.cloud.microsoft` erlauben. Der Link lautet `https://play.preview.managedapps.cloud.microsoft/apps/dev?ms_localGatewayAppUrl=http%3A%2F%2Flocalhost%3A3000%2F`. Die lokale Adresse darf nur `http://localhost:3000/` sein. Ein Pfad dahinter ergibt `Expected an origin-only HTTP(S) URL`.
- Die Oauth-Verbindung zum Dataverse-Connector liegt auf dem Konto, das `ms auth login` ausgeführt hat. Weitere Benutzer brauchen dieselbe Freigabe, wenn sie die Verbindung mitbenutzen.
- Entra für den Teams-Live-Agent ist eine eigene Sache und hier nicht eingerichtet.

## Lokal geprüft

`npx tsc -b` ist sauber. Vitest ohne den Agent-Benchmark: 17 Dateien, 109 Tests, darunter Kalkulation und Word-Export.

`ms app dev` läuft. Im Browser auf `http://localhost:3000`:

- Kalkulation, AI, Produkte und Einstellungen laden.
- In der Kalkulation TestkundeWord steht «Total pro Monat CHF 36'009.76». Menge von Workplace as a Service von 1 auf 2 hebt das Total auf CHF 36'052.76. Die Menge wurde danach auf 1 zurückgesetzt, das Total wieder auf CHF 36'009.76.

`ms app deploy` wurde nicht ausgeführt.
