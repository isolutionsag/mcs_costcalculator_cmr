# Dataverse-Sicherheitsrollen — MCS Cost Calculator

Entra-Gruppen (bestehend): `cc-creator`, `cc-reviewer`, `cc-approver`, `cc-product-owner`, `cc-admin`.

In dieser Phase wird **nur die Rolle Creator** gebaut und der Gruppe `cc-creator` zugeordnet. Die übrigen Rollen sind Ausbaustufen.

Rechteebenen: **Organisation** = alle Datensätze der Organisation; **Basic (Benutzer)** = nur eigene Datensätze (Owner).

---

## Creator (jetzt bauen)

Dataverse-Sicherheitsrolle z. B. `MCS Cost Calculator – Creator`.

| Tabelle | Erstellen | Lesen | Schreiben | Löschen | Anhängen / Anhängen an |
|---|---|---|---|---|---|
| Sektor | — | Organisation | — | — | — |
| Schritt | — | Organisation | — | — | — |
| Baustein | — | Organisation | — | — | — |
| Kalkulation | Basic | Basic | Basic | Basic | Basic |
| Kalkulationszeile | Basic | Basic | Basic | Basic | Basic |

Zusätzlich typisch nötig (Standard-Tabellen, falls die App sie indirekt braucht): Lesen auf `systemuser` (Basic/Organisation je nach Tenant-Policy).

Zuordnung: Sicherheitsrolle der Entra-Gruppe `cc-creator` (bzw. Team mit dieser Gruppe) zuweisen.

Wirkung: Jeder Creator sieht und bearbeitet **nur eigene** Kalkulationen und Zeilen. Stammdaten (Sektor, Schritt, Baustein) sind organisationsweit lesbar.

---

## Spätere Ausbaustufen (nur Beschreibung, nicht anlegen)

### Reviewer (`cc-reviewer`)

- Sektor / Schritt / Baustein: Lesen Organisation  
- Kalkulation / Kalkulationszeile: **Lesen Organisation** (alle Kalkulationen), kein Schreiben/Löschen (oder Schreiben nur Status je nach Prozess)

### Approver (`cc-approver`)

- Wie Reviewer, plus Schreiben auf Status-Felder der Kalkulation (Freigabe «Fertig») — Details im Freigabeprozess festlegen

### Product Owner (`cc-product-owner`)

- Sektor / Schritt / Baustein: Erstellen, Lesen, Schreiben, Löschen Organisation  
- Kalkulationen: Lesen Organisation (optional)

### Admin (`cc-admin`)

- Volle Rechte auf alle MCS-Tabellen (Organisation)

---

## Schreibschutz eingereichter Kalkulationen

**Nicht** über Sicherheitsrollen abbildbar (derselbe Benutzer bleibt Owner und hätte weiter Schreibrechte).

In der App:

- Status ≠ Entwurf → Eingaben deaktiviert, Layout bleibt stabil  
- `lib/api.dataverse.ts` wirft bei Schreibversuchen einen Fehler, wenn Status nicht Entwurf ist  

**Später serverseitig** (empfohlen): Power Automate-Flow oder Business Rule / Plugin, der Updates auf Kalkulation und Zeilen blockiert, sobald Status «In Prüfung» oder «Fertig» ist. Das gehört in die nächste Härtungsphase und ist hier nur dokumentiert.
