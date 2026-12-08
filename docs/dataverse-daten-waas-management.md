# Dataverse-Daten: WaaS Management

Quelle: `docs/quellen/waas-management/NEW-WAAS-COST-CALC.xlsx` (Tabelle1 Benchmark R3–15, Kalkulator R36–78; Hilfstabelle; BKB Example nur zur Einordnung).

Gefundene Kalkulator-Zeilen Betrieb: **8** (M365, Intune, Endpoint, Telefonie, User Help Desk, ABH, Security Level, ISAE3402).  
Stundenpool-/Options-Services: **4** (nach Aufwand, Stundenpool bis 100, bis 1000, Inkl. INC).  
Pakete (Ausprägungen R72–75): **4** Zusammenstellungen.  
Benchmark-Zeilen: **9**.

Import: `docs/import/waas-management.csv`, `docs/import/benchmark.csv`.

Abrechnung: `100000000` = monatlich.  
Preismodell: `100000000` = pro-einheit, `100000001` = pauschal.  
Typ: `100000000` = ja_nein, `100000001` = auswahl, `100000002` = menge.  
Herkunft: `100000000` = eingabe, `100000001` = formel.

## Bausteine Betrieb

| cc_baustein | Typ | Preis inkl. Incident | Preis exkl. Incident | Pauschal | Herkunft | Incident-Schalter |
|---|---|---|---|---|---|---|
| Microsoft 365 Management | ja_nein | 16.68 | 9.77 | — | formel | Ja |
| Intune Management | ja_nein | 11.00 | 6.44 | — | inkl. eingabe / exkl. formel | Ja |
| Endpoint Management | ja_nein | 27.59 | 16.15 | — | formel | Ja |
| Telefonie | ja_nein | 6.80 | 3.98 | — | formel | Ja |
| User Help Desk | auswahl | UHD 16.41 / SPOC 0 | — | — | formel | Nein |
| Advanced Business Hours | ja_nein | — | — | 900.00 | eingabe | Nein |
| Security Level | auswahl | Basic 0 / Advanced = 20 % von SUM(E38:E42) | — | — | formel | Nein |
| ISAE3402 | ja_nein | — | — | 600.00 | eingabe | Nein |

## Services (Stundensätze)

| cc_baustein | Stundensatz | Herkunft |
|---|---|---|
| nach Aufwand | 215 | eingabe |
| Stundenpool bis 100 | 190 | eingabe |
| Stundenpool bis 1000 | 180 | eingabe |
| Inkl. INC | 190 | eingabe |

## Pakete

| Paket | Enthalten (Ableitung aus Namen + Kalkulator-Struktur) |
|---|---|
| WaaS | M365 + Intune + Endpoint (SPOC, Security Basic) |
| WaaS + UHD | WaaS + Ausprägung User Help Desk |
| WaaS 4 FSI | WaaS + Security Advanced + ISAE3402 |
| WaaS 4 FSI + UHD | FSI + User Help Desk |

## Benchmark (Metagon, Stand 2026)

Siehe `docs/import/benchmark.csv`. Anzeige im Ablauf bei verknüpften Bausteinen; Preise werden nicht überschrieben.

## Herkunft Hinweise

- **Aus Benchmark abgeleitete Listenpreise (inkl. Incident):** M365 16.68 (= oberes Band M365 exkl. E3 / F7), Intune 11 (= Benchmark-Mittelwert D8), Endpoint 27.59 (= D10 aus FAT abzgl. UHD), Telefonie 6.80 (= D14 aus Teams Telefonie exkl. Lizenz).
- **Exkl.-Incident-Preise:** Formel G38–G41 (Supportkostenanteil), Szenario alle vier Kernzeilen «Ja».
- **ABH 900 / ISAE 600:** Literale in IF-Formeln (Eingaben).
- **Stundensätze 215 / 190 / 180 / 190:** Eingaben E52–E56.
