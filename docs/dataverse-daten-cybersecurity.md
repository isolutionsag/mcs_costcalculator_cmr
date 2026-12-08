# Dataverse-Daten: Sektor Cybersecurity (Cyber Defense)

Quellen: `docs/quellen/cybersecurity/cyber-defense.json` und `MCS Cost Calculator.xlsx` (CT-CyberSecurity, CT-Sales Stundensatz).

- Services gefunden/übernommen: **10**
- Positionen gefunden/übernommen: **9**

## Sektor

| cc_sektor | cc_sortierung |
|---|---|
| Cybersecurity | 3 |

CSV: `docs/import/cc_sektor_cybersecurity.csv`

## Schritte

| cc_schritt | cc_produkt | cc_format | cc_sortierung | cc_hatprofitnposchalter | Sektor |
|---|---|---|---|---|---|
| Cyber Services | Services | Auswahl (100000001) | 7 | Nein | Cybersecurity |
| Cyber Positionen | Positionen | Auswahl (100000001) | 8 | Nein | Cybersecurity |

CSV: `docs/import/cc_schritt_cybersecurity.csv`

## Services

| cc_baustein | cc_beschreibung | cc_einheit | cc_preis | cc_abrechnung | cc_quelleid | cc_maxrabattprozent |
|---|---|---|---|---|---|---|
| Cyber Defense Services (1–20 Mitarbeitende) | Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen | pro User / Monat | 35.00 | monatlich | (leer) | (leer) |
| Cyber Defense Services (21–50 Mitarbeitende) | Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen | pro User / Monat | 30.50 | monatlich | (leer) | (leer) |
| Cyber Defense Services (51–99 Mitarbeitende) | Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen | pro User / Monat | 27.80 | monatlich | (leer) | (leer) |
| Cyber Defense Services (100–199 Mitarbeitende) | Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen | pro User / Monat | 25.40 | monatlich | (leer) | (leer) |
| Cyber Defense Services (200–299 Mitarbeitende) | Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen | pro User / Monat | 23.90 | monatlich | (leer) | (leer) |
| Cyber Defense Services (300–399 Mitarbeitende) | Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen | pro User / Monat | 22.40 | monatlich | (leer) | (leer) |
| Cyber Defense Services (400–499 Mitarbeitende) | Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen | pro User / Monat | 21.20 | monatlich | (leer) | (leer) |
| Cyber Defense Services (500–799 Mitarbeitende) | Stand Meeting 01.12.2026, Preise etwa, von Bernhard bestätigen | pro User / Monat | 19.90 | monatlich | (leer) | (leer) |
| Vulnerability Management | (leer) | (leer) | (leer) | monatlich | CT-CY-04 | (leer) |
| Custom Security | (leer) | (leer) | (leer) | monatlich | CT-CY-10 | (leer) |

CSV: `docs/import/cybersecurity-services.csv`

## Positionen

| cc_baustein | cc_einheit | cc_preis | cc_abrechnung | cc_preismodell | cc_pauschalpreis | cc_quelleid |
|---|---|---|---|---|---|---|
| Labeling & DLP | pro Stunde | 210.00 | monatlich | pro-einheit | (leer) | CT-CY-01 |
| Security Awareness & Training (##h StuKo) | pro Stunde | 210.00 | monatlich | pro-einheit | (leer) | CT-CY-02 |
| Security Assessments & Audit (##h StuKo) | pro Stunde | 210.00 | monatlich | pro-einheit | (leer) | CT-CY-03 |
| Mail Security (Fixpreis) | einmalig | 500.00 | einmalig | pauschal | 500.00 | CT-CY-05 |
| Endpoint Security ( ex. EDR) (Fixpreis) | einmalig | 500.00 | einmalig | pauschal | 500.00 | CT-CY-06 |
| Identity Security (Fixpreis) | einmalig | 500.00 | einmalig | pauschal | 500.00 | CT-CY-07 |
| Data & Application Security (Fixpreis) | einmalig | 500.00 | einmalig | pauschal | 500.00 | CT-CY-08 |
| Infrastructure & Cloud Security (Fixpreis) | einmalig | 500.00 | einmalig | pauschal | 500.00 | CT-CY-09 |
| SOC onboarding (Fixpreis) | einmalig | 2000.00 | einmalig | pauschal | 2000.00 | CT-CY-11 |

CSV: `docs/import/cybersecurity-positionen.csv`

