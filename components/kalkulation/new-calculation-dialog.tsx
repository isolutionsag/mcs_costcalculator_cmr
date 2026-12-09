import { useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  NumberInput,
  SegmentedControl,
  TextField,
} from "@/components/ui";
import { KundenFeld } from "@/components/kalkulation/kunden-feld";
import { ApiError, getApi } from "@/lib/api";
import type { CrmCustomer } from "@/lib/data/repository";
import type { LicenseMode } from "@/lib/data/types";

export function NewCalculationDialog({
  onCreated,
}: {
  onCreated: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [customer, setCustomer] = useState<CrmCustomer | null>(null);
  const [contactPerson, setContactPerson] = useState("");
  const [userCount, setUserCount] = useState("1");
  const [licenseMode, setLicenseMode] = useState<LicenseMode>("profit");
  const [errors, setErrors] = useState<{ name?: string; customer?: string }>(
    {},
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function reset() {
    setName("");
    setCustomer(null);
    setContactPerson("");
    setUserCount("1");
    setLicenseMode("profit");
    setErrors({});
    setFormError(null);
  }

  async function handleCreate() {
    const nextErrors: { name?: string; customer?: string } = {};
    if (!name.trim()) nextErrors.name = "Name ist erforderlich.";
    if (!customer) nextErrors.customer = "Kunde ist erforderlich.";
    setErrors(nextErrors);
    if (!customer || Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const parsedUsers = Math.max(1, Math.floor(Number(userCount)) || 1);
      const calculation = await getApi().createCalculation({
        name,
        customer: customer.name,
        crmId: customer.id,
        contactPerson,
        licenseMode,
        userCount: parsedUsers,
      });
      setOpen(false);
      reset();
      onCreated(calculation.id);
    } catch (error) {
      console.error(error);
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Speichern fehlgeschlagen. Erneut versuchen",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="primary">Neue Kalkulation</Button>
      </DialogTrigger>
      <DialogContent
        title="Neue Kalkulation"
        description="Name, Kunde, Ansprechperson, User und Modell."
      >
        <div className="flex flex-col gap-4">
          <TextField
            id="new-calc-name"
            label="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
            autoFocus
          />
          <KundenFeld
            id="new-calc-customer"
            selected={customer}
            onSelect={setCustomer}
            error={errors.customer}
          />
          <TextField
            id="new-calc-contact"
            label="Ansprechperson"
            value={contactPerson}
            onChange={(event) => setContactPerson(event.target.value)}
          />
          <div className="flex flex-col gap-1">
            <label htmlFor="new-calc-users" className="text-caption text-ink-muted">
              User
            </label>
            <NumberInput
              id="new-calc-users"
              className="w-24"
              min={1}
              step={1}
              value={userCount}
              onChange={(event) => setUserCount(event.target.value)}
            />
          </div>
          <SegmentedControl
            size="sm"
            className="self-start"
            ariaLabel="Lizenzmodell"
            value={licenseMode}
            onChange={setLicenseMode}
            options={[
              { value: "profit", label: "Kommerziell" },
              { value: "npo", label: "NPO" },
            ]}
          />
          {formError ? (
            <p className="text-caption text-status-danger" role="alert">
              {formError}
            </p>
          ) : null}
          <Button
            type="button"
            variant="primary"
            className="w-full"
            disabled={submitting}
            onClick={() => void handleCreate()}
          >
            {submitting ? "Erstellen…" : "Erstellen"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
