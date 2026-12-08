# Dataverse-Schema — MCS Cost Calculator

Publisher-Präfix: `cc_` (Platzhalter — beim Anlegen den Publisher der Umgebung verwenden und Präfix hier sowie in `lib/api/dataverse-mappers.ts` anpassen).

Alle Geldbeträge und Preise sind **Dezimalzahl (Decimal)**, nicht Währung.  
Rabatt: Bereich **0–100** (in Spaltenbeschreibung und im Code).  
Menge: Minimum **0** (in Spaltenbeschreibung und im Code).  
Auditing: auf **Kalkulation** und **Kalkulationszeile** einschalten (kein eigenes Log).  
Totale: nur in `lib/calc.ts`, keine Rollups/Views.

Nach dem Anlegen der Tabellen Datenquellen generieren (aktuelle CLI laut learn.microsoft.com, März 2026):

```bash
pa app add data-source --connector dataverse --table cc_sektor
pa app add data-source --connector dataverse --table cc_schritt
pa app add data-source --connector dataverse --table cc_baustein
pa app add data-source --connector dataverse --table cc_benchmark
pa app add data-source --connector dataverse --table cc_kalkulation
pa app add data-source --connector dataverse --table cc_kalkulationszeile
```

Legacy (wird laut Microsoft zugunsten von `pa` abgelöst): `pac code add-data-source -a <apiId> -t <table>`.

---

## 1. Sektor (`cc_sektor`)

| Anzeigename | Logischer Name | Datentyp | Pflicht | Beschreibung |
|---|---|---|---|---|
| Sektor | `cc_sektor` (Primärname) | Text | ja | Anzeigename, z. B. «WaaS Management» |
| Sektor | `cc_sektorid` | Eindeutiger Bezeichner | System | Primärschlüssel |
| Sortierung | `cc_sortierung` | Ganze Zahl | ja | Reihenfolge in Listen |
| Besitz | Organisation | — | — | Ownership: Organization |

Entity-Set-Name (typisch): `cc_sektors`

Seed-Beispiele: WaaS, AOaaS, Cybersecurity, Weitere Produkte.

---

## 2. Schritt (`cc_schritt`)

| Anzeigename | Logischer Name | Datentyp | Pflicht | Beschreibung |
|---|---|---|---|---|
| Schritt | `cc_schritt` (Primärname) | Text | ja | Stepper-Label, z. B. «Betrieb» |
| Schritt | `cc_schrittid` | Eindeutiger Bezeichner | System | Primärschlüssel |
| Sektor | `cc_sektorid` | Lookup → Sektor | ja | Zugehöriger Sektor (`cc_sektor`) |
| Produkt | `cc_produkt` | Text | ja | z. B. Betrieb, Lizenzen, Addons |
| Format | `cc_format` | Auswahl | ja | Optionen: Entscheidung (100000000), Auswahl (100000001) |
| Sortierung | `cc_sortierung` | Ganze Zahl | ja | Reihenfolge 1…n im Ablauf |
| Gruppierung nach | `cc_gruppierungnach` | Text | nein | z. B. Addon-Bereich Security |
| Hat Profit/NPO-Schalter | `cc_hatprofitnposchalter` | Zwei Optionen (Ja/Nein) | ja | Standard Nein |
| Besitz | Organisation | — | — | Ownership: Organization |

Entity-Set-Name (typisch): `cc_schritts`

Hinweis: Die Zusammenfassung (letzter Schritt, UI) braucht keinen Dataverse-Schritt-Datensatz; sie aggregiert alle Zeilen der Kalkulation.

---

## 3. Baustein (`cc_baustein`)

| Anzeigename | Logischer Name | Datentyp | Pflicht | Beschreibung |
|---|---|---|---|---|
| Baustein | `cc_baustein` (Primärname) | Text | ja | Name |
| Baustein | `cc_bausteinid` | Eindeutiger Bezeichner | System | Primärschlüssel |
| Schritt | `cc_schrittid` | Lookup → Schritt | ja | Zugehöriger Schritt |
| Beschreibung | `cc_beschreibung` | Mehrzeiliger Text | nein | Kurztext |
| Gruppe | `cc_gruppe` | Text | nein | z. B. security / collaboration |
| Einheit | `cc_einheit` | Text | ja | z. B. «pro User» |
| Preis | `cc_preis` | Dezimalzahl (Präzision 18,2) | nein | Aktueller Preis pro Einheit; leer = offen |
| Preis NPO | `cc_preisnpo` | Dezimalzahl (Präzision 18,2) | nein | Non-Profit-Preis |
| Standardmenge | `cc_standardmenge` | Dezimalzahl (Präzision 18,2) | nein | Default; Minimum 0 |
| Abrechnung | `cc_abrechnung` | Auswahl | ja | monatlich (100000000), einmalig (100000001) |
| Preismodell | `cc_preismodell` | Auswahl | ja | pro-einheit (100000000), pauschal (100000001) |
| Pauschalpreis | `cc_pauschalpreis` | Dezimalzahl (Präzision 18,2) | nein | Monatliche Pauschale; leer wenn nur pro Einheit |
| Max. Rabatt Prozent | `cc_maxrabattprozent` | Dezimalzahl (Präzision 5,2) | nein | Höchst-Rabattsatz; leer oder 0 = kein Rabatt möglich. **Nur setzen, wenn Quelle einen Rabattsatz nennt.** |
| Quelle-ID | `cc_quelleid` | Text | nein | Hersteller-Produktnummer / Marketplace-ID für späteren API-Abgleich |
| Sektor | `cc_sektor` | Text / Lookup | ja | waas, aoaas, cybersecurity, weitere — im Produktverwalter änderbar |
| Produkt-Typ | `cc_produkttyp` | Auswahl | nein | microsoftLizenz, service, addon, azureService |
| Buchungsarten | `cc_buchungsarten` | Mehrzeiliger Text | nein | JSON Preismatrix Kommerziell/NPO × Buchungsart |
| Preis offen | `cc_preisoffen` | Zwei Optionen (Ja/Nein) | ja | Standard Nein; Ja = nicht in Summe, Anzeige «Preis offen» |
| Hinweis | `cc_hinweis` | Mehrzeiliger Text | nein | Bemerkung / ACHTUNG aus Quelle |
| Typ | `cc_typ` | Auswahl | nein | ja_nein (100000000), auswahl (100000001), menge (100000002) |
| Ausprägungen | `cc_auspraegungen` | Mehrzeiliger Text | nein | JSON-Liste `{id,name,price,herkunft?}` bei Typ auswahl |
| Herkunft | `cc_herkunft` | Auswahl | nein | eingabe (100000000), formel (100000001) |
| Preis inkl. Incident | `cc_preisinklincident` | Dezimalzahl (Präzision 18,2) | nein | Bei Incident-Schalter |
| Preis exkl. Incident | `cc_preisexklincident` | Dezimalzahl (Präzision 18,2) | nein | Bei Incident-Schalter |
| Incident-Schalter | `cc_incidentschalter` | Zwei Optionen (Ja/Nein) | nein | Standard Nein |
| Benchmark | `cc_benchmarkid` | Lookup → Benchmark | nein | Vergleichsanzeige |
| Aktiv | `cc_aktiv` | Zwei Optionen (Ja/Nein) | ja | Nur aktive in der App |
| Besitz | Organisation | — | — | Ownership: Organization |

Entity-Set-Name (typisch): `cc_bausteins`

Hinweis WaaS Management (NEW-WAAS): Microsoft 365 Management, Intune Management und Endpoint Management sind **drei** Bausteine mit Incident-Schalter. Ausprägungen (User Help Desk / Security Level) und Pakete (WaaS …) kommen aus demselben Blatt.

---

## 3b. Benchmark (`cc_benchmark`)

| Anzeigename | Logischer Name | Datentyp | Pflicht | Beschreibung |
|---|---|---|---|---|
| Benchmark | `cc_benchmark` (Primärname) | Text | ja | Name, z. B. «Microsoft Intune Management» |
| Benchmark | `cc_benchmarkid` | Eindeutiger Bezeichner | System | Primärschlüssel |
| Mittelwert | `cc_mittelwert` | Dezimalzahl (Präzision 18,2) | nein | Metagon-Mittelwert |
| Unterer Preis | `cc_untererpreis` | Dezimalzahl (Präzision 18,2) | nein | Bandbreite unten |
| Oberer Preis | `cc_obererpreis` | Dezimalzahl (Präzision 18,2) | nein | Bandbreite oben |
| Stand | `cc_stand` | Text | nein | z. B. «2026» |
| Besitz | Organisation | — | — | Ownership: Organization |

Entity-Set-Name (typisch): `cc_benchmarks`

Reine Anzeige im Ablauf («Benchmark: Mittelwert …, Bandbreite … bis …») — ändert keine Preise.

---

## 4. Kalkulation (`cc_kalkulation`)

| Anzeigename | Logischer Name | Datentyp | Pflicht | Beschreibung |
|---|---|---|---|---|
| Name | `cc_name` / Primärname `cc_kalkulation` | Text | ja | Titel der Kalkulation |
| Kalkulation | `cc_kalkulationid` | Eindeutiger Bezeichner | System | Primärschlüssel |
| Kunde | `cc_kunde` | Text | ja | Kundenname (CRM später) |
| Ansprechpartner | `cc_ansprechpartner` | Text | nein | Kontakt |
| Organisation | `cc_organisation` | Auswahl | ja | Profit (100000000), NPO (100000001) |
| Status | `cc_status` | Auswahl | ja | Entwurf (100000000), In Prüfung (100000001), Fertig (100000002) |
| Eingereicht am | `cc_eingereichtam` | Datum und Uhrzeit | nein | Beim Einreichen setzen |
| Besitz | **Benutzer** | — | — | Ownership: User — Creator sieht nur eigene |

Entity-Set-Name (typisch): `cc_kalkulations`  
**Auditing: einschalten**

---

## 5. Kalkulationszeile (`cc_kalkulationszeile`)

| Anzeigename | Logischer Name | Datentyp | Pflicht | Beschreibung |
|---|---|---|---|---|
| Kalkulationszeile | `cc_kalkulationszeile` (Primärname) | Text | ja | z. B. Bausteinname oder Auto-Nummer |
| Kalkulationszeile | `cc_kalkulationszeileid` | Eindeutiger Bezeichner | System | Primärschlüssel |
| Kalkulation | `cc_kalkulationid` | Lookup → Kalkulation | ja | Elternbeziehung, **Kaskade Parent** (Löschen mit Parent) |
| Baustein | `cc_bausteinid` | Lookup → Baustein | ja | Referenzierter Baustein |
| Enthalten | `cc_enthalten` | Zwei Optionen (Ja/Nein) | ja | Ja/Nein bzw. ausgewählt |
| Menge | `cc_menge` | Dezimalzahl (Präzision 18,2) | ja | Minimum 0; bei Preismodell pauschal irrelevant |
| Rabatt Prozent | `cc_rabattprozent` | Dezimalzahl (Präzision 5,2) | nein | 0–100; leer = 0 |
| Preismodell | `cc_preismodell` | Auswahl | nein | pro-einheit (100000000), pauschal (100000001); überschreibt Baustein bei Schalter |
| Preis-Snapshot | `cc_preissnapshot` | Dezimalzahl (Präzision 18,2) | nein | Beim Einreichen vom Baustein kopieren |
| Preis-Snapshot NPO | `cc_preissnapshotnpo` | Dezimalzahl (Präzision 18,2) | nein | Beim Einreichen vom Baustein kopieren |
| Pauschalpreis-Snapshot | `cc_pauschalpreissnapshot` | Dezimalzahl (Präzision 18,2) | nein | Beim Einreichen vom Baustein kopieren |
| Besitz | **Benutzer** | — | — | Ownership: User |

Entity-Set-Name (typisch): `cc_kalkulationszeiles`  
**Auditing: einschalten**  
Beziehung Kalkulation → Zeilen: 1:N, Verhalten beim Löschen des Parents: **Cascade All / Parent** (Zeilen mitlöschen).

---

## Anlege-Reihenfolge

1. Sektor  
2. Schritt (Lookup Sektor)  
3. Benchmark  
4. Baustein (Lookup Schritt, optional Lookup Benchmark)  
5. Kalkulation  
6. Kalkulationszeile (Lookups Kalkulation + Baustein, Kaskade Parent)

Danach Sicherheitsrolle Creator zuweisen (siehe `dataverse-rollen.md`) und Datenquellen mit `pa app add data-source` generieren.
