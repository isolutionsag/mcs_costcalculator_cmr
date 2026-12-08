# Dataverse-Daten: AOaaS (Services und Positionen)

Quellen: `docs/quellen/aoaas/azure-services.json` (OC-License Azure Services) und `MCS Cost Calculator.xlsx` Blatt **CT-Azure** / CT-Sales Stundensatz.

- Services gefunden/übernommen: **29**
- Positionen gefunden/übernommen: **16**

CSV: `docs/import/aoaas-services.csv`, `aoaas-positionen.csv`.

## Services

| cc_baustein | cc_beschreibung | cc_einheit | cc_preis | cc_abrechnung | cc_maxrabattprozent |
|---|---|---|---|---|---|
| AOaaS Basis Service ohne WaaS | AOaaS-Variante | pro Tenant / Monat | 800.00 | monatlich | (leer) |
| AOaaS Basis Service mit WaaS | AOaaS-Variante | pro Tenant / Monat | 400.00 | monatlich | (leer) |
| Landingzone | Preis auf Anfrage | pro Tenant / Monat | (leer) | monatlich | (leer) |
| Weitere Workloads | Preis auf Anfrage | pro Tenant / Monat | (leer) | monatlich | (leer) |
| Virtueller Server | Preis auf Anfrage | pro Tenant / Monat | (leer) | monatlich | (leer) |
| Backup für Azure SQL Managed Instance | (leer) | pro Instanz / Monat | 105.00 | monatlich | (leer) |
| Backup für Datenbanken | (leer) | pro Instanz / Monat | 35.00 | monatlich | (leer) |
| Backup für Fileshares | (leer) | pro Instanz / Monat | 35.00 | monatlich | (leer) |
| Backup für Blob-Container | (leer) | pro Instanz / Monat | 35.00 | monatlich | (leer) |
| Backup für virtuelle Maschinen | (leer) | pro Instanz / Monat | 35.00 | monatlich | (leer) |
| Backup für SQL auf virtuelle Maschine | (leer) | pro Instanz / Monat | 35.00 | monatlich | (leer) |
| Update Management für virtuelle Maschinen | (leer) | pro Instanz / Monat | 45.00 | monatlich | (leer) |
| Update Management für hybrid Identity | (leer) | pro Monat | 90.00 | monatlich | (leer) |
| AOaaS Monitoring für App Services | (leer) | pro Instanz / Monat | 35.00 | monatlich | (leer) |
| AOaaS Monitoring für Datenbanken | (leer) | pro Instanz / Monat | 35.00 | monatlich | (leer) |
| AOaaS Monitoring für virtuelle Maschinen | (leer) | pro Instanz / Monat | 45.00 | monatlich | (leer) |
| Monitoring für Network Security Groups | (leer) | pro Tenant / Monat | 90.00 | monatlich | (leer) |
| Monitoring für virtuelle Netzwerke | (leer) | pro Tenant / Monat | 90.00 | monatlich | (leer) |
| Monitoring Hybrid Connectivity | (leer) | pro Tenant / Monat | 80.00 | monatlich | (leer) |
| Monitoring Hybrid Identity | (leer) | pro Tenant / Monat | 115.00 | monatlich | (leer) |
| Monitoring für SQL Managed Instances | (leer) | pro Monat | 150.00 | monatlich | (leer) |
| Benutzerdefinierte Monitoring Regeln, mit Basispaket | (leer) | pro Regel / Monat | 5.00 | monatlich | (leer) |
| Benutzerdefinierte Monitoring Regeln, ohne Basispaket | (leer) | pro Regel / Monat | 25.00 | monatlich | (leer) |
| Azure Firewall Managed Service | (leer) | pro Monat | 400.00 | monatlich | (leer) |
| Azure Web Application Firewall | (leer) | pro Monat | 500.00 | monatlich | (leer) |
| Azure Virtual Desktop bis 99 Concurrent User | (leer) | pro Single-Host / Monat | 180.00 | monatlich | (leer) |
| Azure Virtual Desktop bis 149 Concurrent User | (leer) | pro Single-Host / Monat | 280.00 | monatlich | (leer) |
| Azure Virtual Desktop 150+ Concurrent User | Single-Host oder Host-Pool; Preis auf Anfrage | pro Single-Host / Monat | (leer) | monatlich | (leer) |
| Desktop Virtualization (Windows 365) Basis Service | (leer) | pro Monat | 400.00 | monatlich | (leer) |

## Positionen

| cc_baustein | cc_beschreibung | cc_einheit | cc_preis | cc_abrechnung | cc_quelleid | cc_maxrabattprozent |
|---|---|---|---|---|---|---|
| Azure Infrastruktur Workshops | Vorbereitung, Durchführung und Dokumentation Infrastruktur Workshop; Vorbereitun | pro Stunde | 210.00 | monatlich | CT-AZ-01 | (leer) |
| Azure Aufbau Basisinfrastruktur | IaC Deployment Landing Zone | einmalig | 7950.00 | einmalig | CT-AZ-02 | (leer) |
| Azure Aufbau Core Services | IaC Deployment Azure Virtual Network Gateway; Support Setup VPN connection; Manu | pro Stunde | 210.00 | monatlich | CT-AZ-03 | (leer) |
| Azure Aufbau Workloads | IaC Deployment Virtual Machine; IaC Deployment WebApp Public; IaC Deployment Web | pro Stunde | 210.00 | monatlich | CT-AZ-04 | (leer) |
| Azure Workshop KnowHow Transfer | Vorbereitung Workshop KnowHow Transfer; Workshop KnowHow Transfer | pro Stunde | 210.00 | monatlich | CT-AZ-05 | (leer) |
| Azure Betriebsübergabe | Übergabe in AOaaS Betrieb; Custom Monitroing Rules implementieren | pro Stunde | 210.00 | monatlich | CT-AZ-06 | (leer) |
| WAF Workshop (Fixpreis) | Vorbereitung, Durchführung und Dokumentation WAF Workshop (12h) | einmalig | 3500.00 | einmalig | CT-AZ-07 | (leer) |
| WAF IAC Deployment (Fixpreis) | IaC Deployment WAF (24h) | einmalig | 6000.00 | einmalig | CT-AZ-08 | (leer) |
| WAF Integration und Publishing | Integration und Publishing von Applikations-Endpoints | pro Stunde | 210.00 | monatlich | CT-AZ-09 | (leer) |
| WAF Exclusions | Aufnahme und Umsetzung von WAF Exclusions | pro Stunde | 210.00 | monatlich | CT-AZ-10 | (leer) |
| WAF Bereitstellung Workbook | Bereitstellung Zugriff auf LogAnalytics Workspace und Workbook | pro Stunde | 210.00 | monatlich | CT-AZ-11 | (leer) |
| WAF Schulung Kunde/Entwickler | Schulung zur Analyse der Logs und der Benutzung des Workbooks | pro Stunde | 210.00 | monatlich | CT-AZ-11 | (leer) |
| Firewall Workshop (Fixpreis) | Vorbereitung, Durchführung und Dokumentation Firewall Workshop (8h) | einmalig | 2500.00 | einmalig | CT-AZ-13 | (leer) |
| Firewall IAC Deployment (Fixpreis) | IaC Deployment Azure Firewall (12h) | einmalig | 3500.00 | einmalig | CT-AZ-14 | (leer) |
| AVD IAC Deployment (Fixpreis) | IaC Deployment Azure Virtual Desktop Intune Integrated Single Host inkl. Intune  | einmalig | 3500.00 | einmalig | CT-AZ-16 | (leer) |
| NAT-Gateway IAC Deployment (Fixpreis) | Azure – IaC deployment NAT-Gateway (4h) | einmalig | 1500.00 | einmalig | CT-AZ-17 | (leer) |
