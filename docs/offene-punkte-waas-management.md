# Offene Punkte: WaaS Management

Alles, was in `NEW-WAAS-COST-CALC.xlsx` fehlt oder nicht eindeutig als übernehmbarer Listenwert bestätigt ist.

| Thema | Leere / offene Angabe | Grund |
|---|---|---|
| Alle Betriebs-Bausteine | Beschreibung | Tabelle1 nennt nur den Zeilennamen, keinen Fliesstext. |
| Alle Betriebs-Bausteine | Standardmenge | D36 = 400 ist Szenario-Eingabe, kein Baustein-Default. |
| Alle Betriebs-Bausteine | Max. Rabatt Prozent | Quelle nennt keinen Rabattsatz. |
| Advanced Business Hours | Preis pro User | Nur Pauschal 900 als Literal; Pro-User = 900/Userzahl (abhängig von D36), kein fester Listenpreis. |
| Security Level Advanced | Fester Listenpreis | Formel `SUM(E38:E42)*0.2` — abhängig von gewählten Kernzeilen; kein CHF-Listenwert in der Quelle. |
| Pakete WaaS / WaaS + UHD / WaaS 4 FSI / WaaS 4 FSI + UHD | Formelverknüpfung | R71–75 enthalten nur Namen, keine Formeln zu D38–D46. Zusammensetzung aus Namen + Kalkulator-Struktur abgeleitet (Benchmark WaaS = M365+Intune+Endpoint; FSI = Security/ISAE). |
| R59 User inkl. Change | Service-Zeile | Abgeleiteter Totalwert `E49+G56`, kein Stundensatz zum Auswählen. |
| Backup (Benchmark R15) | Betriebs-Baustein | Nur im Benchmark, nicht im Kalkulator R38–46. |
| BKB Example | Übernahme | Beispielpreise (13.47 / 12.51 / 3.08) und Softwarepakete S–XL sind ein Kundenbeispiel, kein Listenpreis für den Kalkulator. |
| Identity Management | Zeile | Nur in MCS DoNotUse, nicht in NEW-WAAS Kalkulator. |
