import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  SelectField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextField,
} from "@/components/ui";
import { ApiError, getApi, type CurrentUser } from "@/lib/api";
import type { Calculation } from "@/lib/data/types";
import { formatChf } from "@/lib/format";
import {
  canEditRole,
  canPreisabgleich,
  showsApprovals,
  type Benutzerprofil,
  type Rolle,
  type StandardZahlungsmodell,
} from "@/lib/profile/profil";
import { totalForCalculation } from "@/lib/totals";

const ROLLEN: { value: Rolle; label: string }[] = [
  { value: "verkaeufer", label: "Verkäufer" },
  { value: "lead", label: "Lead" },
  { value: "admin", label: "Admin" },
];

const KUNDENTYPEN = [
  { value: "profit", label: "Kommerziell" },
  { value: "npo", label: "NPO" },
];

const ZAHLUNGSMODELLE: { value: StandardZahlungsmodell; label: string }[] = [
  { value: "jaehrlichVorauszahlung", label: "Yearly Prepaid" },
  { value: "jaehrlichVerpflichtung", label: "Yearly Commitment" },
  { value: "monatlichVerpflichtung", label: "Monthly Commitment" },
];

export function ProfilPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [profile, setProfile] = useState<Benutzerprofil | null>(null);
  const [anzeigename, setAnzeigename] = useState("");
  const [kundentyp, setKundentyp] = useState("profit");
  const [zahlung, setZahlung] = useState<StandardZahlungsmodell>("jaehrlichVorauszahlung");
  const [rolle, setRolle] = useState<Rolle>("verkaeufer");
  const [approvals, setApprovals] = useState<Calculation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const api = getApi();
        const current = await api.getCurrentUser();
        const loaded = await api.ensureBenutzerprofil();
        setUser(current);
        setProfile(loaded);
        setAnzeigename(loaded.anzeigename);
        setKundentyp(loaded.standardKundentyp);
        setZahlung(loaded.standardZahlungsmodell);
        setRolle(loaded.rolle);
        if (showsApprovals(loaded.rolle)) {
          const page = await api.listCalculations({
            status: "in-pruefung",
            pageSize: 50,
          });
          setApprovals(page.items);
        }
      } catch (err) {
        console.error(err);
        setError(
          err instanceof ApiError
            ? err.message
            : "Profil konnte nicht geladen werden.",
        );
      }
    })();
  }, []);

  async function save() {
    if (!profile) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const saved = await getApi().saveBenutzerprofil({
        anzeigename,
        standardKundentyp: kundentyp === "npo" ? "npo" : "profit",
        standardZahlungsmodell: zahlung,
        ...(canEditRole(profile.rolle) ? { rolle } : {}),
      });
      setProfile(saved);
      setRolle(saved.rolle);
      setNotice("Profil gespeichert.");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof ApiError ? err.message : "Speichern fehlgeschlagen. Erneut versuchen",
      );
    } finally {
      setSaving(false);
    }
  }

  async function preisabgleich() {
    setNotice(null);
    setError(null);
    try {
      await getApi().requestPreisabgleich();
      const response = await fetch("/api/preisabgleich", { method: "POST" });
      if (!response.ok) {
        setError("Preisabgleich fehlgeschlagen.");
        return;
      }
      setNotice("Preisabgleich ausgelöst.");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof ApiError
          ? err.message
          : "Preisabgleich fehlgeschlagen.",
      );
    }
  }

  const roleEditable = profile ? canEditRole(profile.rolle) : false;

  return (
    <div className="px-8 py-8">
      <h1 className="text-title text-ink">Profil</h1>
      <p className="mt-2 text-body text-ink-muted">
        Name und Tenant kommen aus der Anmeldung. Anzeigename, Kundentyp
        und Zahlungsmodell gelten für neue Kalkulationen und den Export.
      </p>
      {error ? (
        <p className="mt-6 text-body text-status-danger" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="mt-6 text-body text-ink" role="status">
          {notice}
        </p>
      ) : null}
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <TextField id="profile-name" label="Name" value={user?.fullName ?? ""} readOnly />
        <TextField id="profile-tenant" label="Tenant" value={user?.tenantId ?? ""} readOnly />
        <TextField
          id="profile-display"
          label="Anzeigename"
          hint="Steht im Export unter Erstellt von."
          value={anzeigename}
          onChange={(event) => setAnzeigename(event.target.value)}
        />
        <SelectField
          id="profile-role"
          label="Rolle"
          hint={roleEditable ? undefined : "Nur Admin kann die Rolle ändern."}
          value={rolle}
          disabled={!roleEditable}
          options={ROLLEN}
          onValueChange={(value) => setRolle(value as Rolle)}
        />
        <SelectField
          id="profile-customer-type"
          label="Standard-Kundentyp"
          value={kundentyp}
          options={KUNDENTYPEN}
          onValueChange={setKundentyp}
        />
        <SelectField
          id="profile-payment"
          label="Standard-Zahlungsmodell"
          value={zahlung}
          options={ZAHLUNGSMODELLE}
          onValueChange={(value) => setZahlung(value as StandardZahlungsmodell)}
        />
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <Button type="button" variant="primary" disabled={saving || !profile} onClick={() => void save()}>
            {saving ? "Speichern…" : "Speichern"}
          </Button>
          {profile && canPreisabgleich(profile.rolle) ? (
            <Button type="button" variant="secondary" onClick={() => void preisabgleich()}>
              Preisabgleich
            </Button>
          ) : null}
        </div>
      </div>

      {profile && showsApprovals(profile.rolle) ? (
        <section className="mt-12">
          <h2 className="text-h2 text-ink">Freigaben</h2>
          <p className="mt-2 text-body text-ink-muted">
            Kalkulationen mit Status Prüfung offen.
          </p>
          {approvals.length === 0 ? (
            <p className="mt-6 text-body text-ink-muted">Keine offenen Prüfungen.</p>
          ) : (
            <Table className="mt-6">
              <TableHeader>
                <TableRow>
                  <TableHead>Kunde</TableHead>
                  <TableHead>Ersteller</TableHead>
                  <TableHead align="right">Total</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {approvals.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.customer}</TableCell>
                    <TableCell>{item.createdBy}</TableCell>
                    <TableCell align="right">{formatChf(totalForCalculation(item))}</TableCell>
                    <TableCell align="right">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => navigate(`/kalkulation/${item.id}`)}
                      >
                        Öffnen
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      ) : null}
    </div>
  );
}
