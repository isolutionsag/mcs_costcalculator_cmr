# Dataverse-Daten: Produkte (Katalog)

Quelle: `docs/quellen/waas/lizenzen-extrakt.json` (CSV-Kopie: `lizenzen-extrakt.csv`).  
Generierung: `npx tsx scripts/generate-produkte.ts` → `lib/data/produkte.ts`, `docs/import/produkte.csv`.

**88 Produkte** insgesamt (92 aus der JSON minus Support Level S / M / L / XL).

## Anzahl pro Sektor

| Sektor | Anzahl |
|---|---|
| WaaS | 20 |
| Cybersecurity | 17 |
| AOaaS | 29 |
| Weitere Produkte | 22 |

## Blöcke der Quelle

| Block | Anzahl | Sektor-Zuordnung |
|---|---|---|
| microsoftLizenzen | 19 | WaaS (11) bzw. Cybersecurity (8 Defender-*) |
| services | 16 im Katalog (20 − 4 Support Level) | WaaS / Cybersecurity / Weitere (Luware MS) |
| addons | 24 | WaaS (Cloud Backup Data Export), Cybersecurity (SEPPmail/SCEPman Lizenz), sonst Weitere |
| azureServices | 29 | AOaaS |

## Spezielle Anpassungen

- **Support Level S / M / L / XL**: entfernt, nicht im Katalog.
- **Advanced Business Hours** (ehem. Erweiterte Öffnungszeiten): Umschalter Pauschal CHF 900 (JSON) / pro User CHF 6 (MCS DoNotUse / OC-License).

## Microsoft-Lizenz-Preise

19 Lizenzen mit Preismatrix: **53** kommerzielle und **42** NPO-Buchungspreise (inkl. `null`-Slots wie Copilot monatlich; Defender Server nur `azureMonatlich`).

## Preis offen

Produkte mit `preisOffen` (Preis 0 bzw. leer in der Quelle): u. a. Luware-Add-ons, SEPPmail/SCEPman Lizenz, Landingzone, Weitere Workloads, Virtueller Server, AVD 150+. Im Ablauf Anzeige «Preis offen», nicht in der Summe, Liste in der Zusammenfassung.
