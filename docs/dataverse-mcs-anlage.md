# Tabellen von Hand anlegen — MCS Cost Calculator

Diesen Weg nur nutzen, wenn `npm run dataverse:create` mit einer Dataverse-Fehlermeldung abbricht. Das Skript ist derselbe Vertrag: Präfix `mcs`, Solution **MCS Cost Calculator**, bestehende Spalten nicht überschreiben.

Besitz jeder Tabelle: **Benutzer** (User). Dadurch legt Dataverse Owner, Created On und Modified On selbst an. Diese drei Spalten nicht noch einmal anlegen.

Geldbeträge sind **Dezimalzahl, Genauigkeit 2**, nicht Währung. Choices in der genannten Reihenfolge anlegen. Das Skript vergibt die Werte ab `100000000`; das Maker-Portal macht das in derselben Reihenfolge von selbst.

Primärspalte, Anzeigename überall **Name**. Logischer Name bei `mcs_produkt` und `mcs_kalkulation`: **mcs_name**. Bei `mcs_kalkulationsposition`, `mcs_marketplacezuordnung` und `mcs_preishistorie` heisst die Primärspalte intern **mcs_newcolumn**. Angezeigt wird trotzdem Name. Dataverse lässt diesen logischen Namen nach dem Anlegen nicht umbenennen. Der Code schreibt `mcs_newcolumn`.

## Solution öffnen

1. [make.powerapps.com](https://make.powerapps.com) öffnen und die eigene Dev-Umgebung wählen.
2. **Lösungen** → **MCS Cost Calculator** öffnen. Der Publisher muss das Anpassungspräfix **mcs** haben. Tabellen ausserhalb dieser Solution bekommen oft ein anderes Präfix und heissen dann nicht `mcs_…`.
3. **Neu** → **Tabelle** → **Tabelle erstellen** (leere Tabelle, nicht aus einer Vorlage).
4. Nach allen fünf Tabellen **Alle Anpassungen veröffentlichen**.

Lookups, so wie sie in der Umgebung stehen: `mcs_kalkulationid` (Position auf Kalkulation, Pflicht) und `mcs_produktid` (Position, Marketplace-Zuordnung und Preishistorie auf Produkt).

## 1. Produkt (`mcs_produkt`)

Anzeigename Produkt, Plural Produkte.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_name` | Text, 200 | Primärspalte |
| Sektor | `mcs_sektor` | Choice | WaaS Management, WaaS, Lizenzen, AOaaS Azure, Cybersecurity |
| Art | `mcs_art` | Choice | Lizenz, Addon, Service, Baustein, Azure-Position |
| Einheit | `mcs_einheit` | Choice | pro User und Monat, pauschal pro Monat, pro Instanz und Monat, einmalig |
| Verkaufspreis | `mcs_verkaufspreis` | Dezimal, 2 | |
| Managed-Service-Preis | `mcs_managedservicepreis` | Dezimal, 2 | |
| Kundentyp | `mcs_kundentyp` | Choice | Kommerziell, NPO, Beide |
| Zahlungsmodell | `mcs_zahlungsmodell` | Choice | Yearly Prepaid, Yearly Commitment, Monthly Commitment |
| Rabattfähig | `mcs_rabattfaehig` | Ja/Nein | Standard Nein |
| Mindestmenge | `mcs_mindestmenge` | Ganze Zahl | Minimum 0 |
| Mindestpreis | `mcs_mindestpreis` | Dezimal, 2 | |
| Voraussetzung | `mcs_voraussetzung` | Text, 200 | |
| Aktiv | `mcs_aktiv` | Ja/Nein | Standard Ja |
| Bemerkung | `mcs_bemerkung` | Mehrere Textzeilen, 2000 | |

## 2. Kalkulation (`mcs_kalkulation`)

Anzeigename Kalkulation. Entity-Set `mcs_kalkulations`. Primärspalte `mcs_name`. Kein Lookup.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_name` | Text | Primärspalte |
| Kunde | `mcs_kunde` | Text | |
| CRM-ID | `mcs_crmid` | Text | |
| Ansprechpartner | `mcs_ansprechpartner` | Text | |
| Typ | `mcs_typ` | Choice | 100000000 Betrieb, 100000001 Projekt, 100000002 Rahmenvertrag |
| Lizenzmodus | `mcs_lizenzmodus` | Choice | 100000000 Kommerziell, 100000001 NPO |
| Status | `mcs_status` | Choice | 861570000 Entwurf, 861570001 Abgeschlossen, 861570002 Prüfung offen, 861570003 Freigegeben, 861570004 Abgelehnt |
| Rabatt in Prozent | `mcs_rabattinprozent` | Dezimal | |
| Total pro Monat | `mcs_totalpromonat` | Dezimal | |
| Bemerkung | `mcs_bemerkung` | Mehrere Textzeilen | |

Ignorieren, nicht beschreiben und nicht schreiben: `mcs_demo`, `mcs_snapshot`, `mcs_preisprouserundmonat`, `mcs_gesamtpreisprojahrnetto`.

## 3. Kalkulationsposition (`mcs_kalkulationsposition`)

Entity-Set `mcs_kalkulationspositions`. Primärspalte `mcs_newcolumn`, Anzeigename Name.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_newcolumn` | Text | Primärspalte. Im Code `mcs_newcolumn`, in der Oberfläche Name. |
| Kalkulation | `mcs_kalkulationid` | Lookup → Kalkulation | Pflicht |
| Produkt | `mcs_produktid` | Lookup → Produkt | Optional |
| Menge | `mcs_menge` | Dezimal | |
| Einzelpreis | `mcs_einzelpreis` | Dezimal | |
| Rabatt Prozent | `mcs_rabattprozent` | Dezimal | |
| Zeilentotal | `mcs_zeilentotal` | Dezimal | |
| Herkunft | `mcs_herkunft` | Choice | 100000000 Manuell, 100000001 Agent, 100000002 Vorschlag |
| Preismodell | `mcs_preismodell` | Choice | 100000000 pro User, 100000001 Pauschal |
| NPO-Preis | `mcs_npopreis` | Dezimal, 2 | Betrag, kein Ja/Nein |
| Buchungsart | `mcs_buchungsart` | Choice | 100000000 Jährlich Vorauszahlung, 100000001 Jährlich Verpflichtung, 100000002 Monatlich Verpflichtung, 100000003 Azure monatlich |
| Incident Management | `mcs_incidentmanagement` | Ja/Nein | Ja = inkl. Incident |

## 4. Marketplace-Zuordnung (`mcs_marketplacezuordnung`)

Entity-Set `mcs_marketplacezuordnungs`. Nicht `mcs_marketplacemapping`. Primärspalte `mcs_newcolumn`, Anzeigename Name.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_newcolumn` | Text | Primärspalte. Im Code `mcs_newcolumn`, in der Oberfläche Name. |
| Produkt | `mcs_produktid` | Lookup → Produkt | |
| Priceable Item ID | `mcs_priceableitemid` | Ganze Zahl | |
| Product Number | `mcs_productnumber` | Text | |
| Material Number | `mcs_materialnumber` | Text | |
| Preisfeld | `mcs_preisfeld` | Choice | 100000000 SuggestedRetailPrice, 100000001 CustomPrice, 100000002 PurchasePrice |
| Marketplace ID | `mcs_marketplaceid` | Ganze Zahl | |
| Letzter Abgleich | `mcs_letzterabgleich` | Datum und Uhrzeit | |

## 5. Preishistorie (`mcs_preishistorie`)

Entity-Set `mcs_preishistories`. Primärspalte `mcs_newcolumn`, Anzeigename Name.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_newcolumn` | Text | Primärspalte. Im Code `mcs_newcolumn`, in der Oberfläche Name. |
| Produkt | `mcs_produktid` | Lookup → Produkt | |
| Preis | `mcs_preis` | Dezimal | |
| Einkaufspreis | `mcs_einkaufspreis` | Dezimal | |
| Gültig ab | `mcs_gueltigab` | Datum und Uhrzeit | |
| Quelle | `mcs_quelle` | Choice | 100000000 Marketplace, 100000001 Manuell |

## Danach

Alle Anpassungen veröffentlichen. Weiter mit der README: `npm run dataverse:datasources`, Build, `pa app push`. `npm run dataverse:create` kann danach noch laufen; vorhandene Tabellen und Spalten lässt es stehen.

## Daten importieren

`npm run dataverse:excel` schreibt `out/MCS_Dataverse_Import.xlsx` aus dem Katalog der App. Importiert wird das Blatt **Produkt**. Die anderen Blätter sind leere Vorlagen.

Die Choice-Texte müssen exakt den Spaltenwerten entsprechen, sonst bleibt das Feld leer. Zahlungsmodell heisst **Monthly Commitment**, nicht Monthly. Eine leere Zelle bei Zahlungsmodell ist erlaubt (Azure monatlich). Verkaufspreis ist eine Zahl, kein Text. Managed-Service-Preis bleibt leer.
