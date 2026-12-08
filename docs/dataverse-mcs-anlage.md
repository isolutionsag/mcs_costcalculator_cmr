# Tabellen von Hand anlegen — MCS Cost Calculator

Diesen Weg nur nutzen, wenn `npm run dataverse:create` mit einer Dataverse-Fehlermeldung abbricht. Das Skript ist derselbe Vertrag: Präfix `mcs`, Solution **MCS Cost Calculator**, bestehende Spalten nicht überschreiben.

Besitz jeder Tabelle: **Benutzer** (User). Dadurch legt Dataverse Owner, Created On und Modified On selbst an. Diese drei Spalten nicht noch einmal anlegen.

Geldbeträge sind **Dezimalzahl, Genauigkeit 2**, nicht Währung. Choices in der genannten Reihenfolge anlegen. Das Skript vergibt die Werte ab `100000000`; das Maker-Portal macht das in derselben Reihenfolge von selbst.

Primärspalte überall: Anzeigename **Name**, logischer Name **mcs_name**, eine Textzeile, Länge **200**, geschäftlich erforderlich. Im Assistenten den vorgeschlagenen Primärnamen auf `mcs_name` ändern. Wenn das Portal aus «Name» schon `mcs_name` bildet, nicht `mcs_mcs_name` daraus machen.

## Solution öffnen

1. [make.powerapps.com](https://make.powerapps.com) öffnen und die eigene Dev-Umgebung wählen.
2. **Lösungen** → **MCS Cost Calculator** öffnen. Der Publisher muss das Anpassungspräfix **mcs** haben. Tabellen ausserhalb dieser Solution bekommen oft ein anderes Präfix und heissen dann nicht `mcs_…`.
3. **Neu** → **Tabelle** → **Tabelle erstellen** (leere Tabelle, nicht aus einer Vorlage).
4. Nach allen fünf Tabellen **Alle Anpassungen veröffentlichen**.

Lookup-Spalte: Anzeigename so wählen, dass der logische Name exakt der unten genannte ist (`mcs_kalkulation`, `mcs_produkt`).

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

Anzeigename Kalkulation, Plural Kalkulationen. Kein Lookup.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_name` | Text, 200 | Primärspalte |
| Kunde | `mcs_kunde` | Text, 200 | |
| CRM-ID | `mcs_crmid` | Text, 100 | Platzhalter für die spätere CRM-Verknüpfung |
| Ansprechpartner | `mcs_ansprechpartner` | Text, 200 | |
| Typ | `mcs_typ` | Choice | Betrieb, Projekt |
| Status | `mcs_status` | Choice | Entwurf, Prüfung offen, Freigegeben, Abgelehnt |
| Rabatt Lizenzen Prozent | `mcs_rabattlizenzenprozent` | Dezimal, 2 | |
| Total pro Monat | `mcs_totalpromonat` | Dezimal, 2 | |
| Bemerkung | `mcs_bemerkung` | Mehrere Textzeilen, 2000 | |

## 3. Kalkulationsposition (`mcs_kalkulationsposition`)

Anzeigename Kalkulationsposition, Plural Kalkulationspositionen. Erst anlegen, wenn Produkt und Kalkulation existieren.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_name` | Text, 200 | Primärspalte |
| Kalkulation | `mcs_kalkulation` | Lookup → Kalkulation | Erforderlich. Beziehungstyp **Parental** (Elterlich). Löschen: **Cascade All / Alles kaskadieren**, damit Positionen mit der Kalkulation gelöscht werden. |
| Produkt | `mcs_produkt` | Lookup → Produkt | Optional. Beziehungstyp **Referential**. Löschen: **Remove Link / Verknüpfung entfernen**. |
| Menge | `mcs_menge` | Dezimal, 2 | |
| Einzelpreis | `mcs_einzelpreis` | Dezimal, 2 | Wird beim Speichern aus dem Produkt **kopiert**, nicht live verknüpft. |
| Rabatt Prozent | `mcs_rabattprozent` | Dezimal, 2 | |
| Zeilentotal | `mcs_zeilentotal` | Dezimal, 2 | |
| Herkunft | `mcs_herkunft` | Choice | Manuell, Agent, Vorschlag |

## 4. Marketplace-Mapping (`mcs_marketplacemapping`)

Anzeigename Marketplace-Mapping, Plural Marketplace-Mappings.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_name` | Text, 200 | Primärspalte |
| Produkt | `mcs_produkt` | Lookup → Produkt | Referential, Löschen: Verknüpfung entfernen |
| Priceable Item ID | `mcs_priceableitemid` | Ganze Zahl | Minimum 0 |
| Product Number | `mcs_productnumber` | Text, 100 | |
| Material Number | `mcs_materialnumber` | Text, 100 | |
| Preisfeld | `mcs_preisfeld` | Choice | SuggestedRetailPrice, CustomPrice, PurchasePrice |
| Marketplace ID | `mcs_marketplaceid` | Ganze Zahl | Minimum 0 |
| Letzter Abgleich | `mcs_letzterabgleich` | Datum und Uhrzeit | Verhalten: Benutzerlokal |

## 5. Preishistorie (`mcs_preishistorie`)

Anzeigename Preishistorie, Plural Preishistorien.

| Anzeigename | Logischer Name | Typ | Details |
|---|---|---|---|
| Name | `mcs_name` | Text, 200 | Primärspalte |
| Produkt | `mcs_produkt` | Lookup → Produkt | Referential, Löschen: Verknüpfung entfernen |
| Preis | `mcs_preis` | Dezimal, 2 | |
| Einkaufspreis | `mcs_einkaufspreis` | Dezimal, 2 | |
| Gültig ab | `mcs_gueltigab` | Datum und Uhrzeit | Verhalten: Benutzerlokal |
| Quelle | `mcs_quelle` | Choice | Marketplace, Manuell |

## Danach

Alle Anpassungen veröffentlichen. Weiter mit der README: `npm run dataverse:datasources`, Build, `pa app push`. `npm run dataverse:create` kann danach noch laufen; vorhandene Tabellen und Spalten lässt es stehen.

## Daten importieren

`npm run dataverse:excel` schreibt `out/MCS_Dataverse_Import.xlsx` aus dem Katalog der App. Importiert wird das Blatt **Produkt**. Die anderen Blätter sind leere Vorlagen.

Die Choice-Texte müssen exakt den Spaltenwerten entsprechen, sonst bleibt das Feld leer. Zahlungsmodell heisst **Monthly Commitment**, nicht Monthly. Eine leere Zelle bei Zahlungsmodell ist erlaubt (Azure monatlich). Verkaufspreis ist eine Zahl, kein Text. Managed-Service-Preis bleibt leer.
