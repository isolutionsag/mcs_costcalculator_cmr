import { useEffect, useState } from "react";
import { TextField } from "@/components/ui";
import { ApiError, getApi, type CurrentUser } from "@/lib/api";

export function ProfilPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setUser(await getApi().getCurrentUser());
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

  return (
    <div className="mx-auto max-w-xl px-8 py-8">
      <h1 className="text-title text-ink">Profil</h1>
      <p className="mt-2 text-body text-ink-muted">
        Persönliche Angaben aus dem Power Apps Player — schreibgeschützt.
      </p>
      {error ? (
        <p className="mt-6 text-body text-status-danger">{error}</p>
      ) : (
        <div className="mt-8 flex flex-col gap-5">
          <TextField
            id="profile-name"
            label="Name"
            value={user?.fullName ?? ""}
            readOnly
          />
          <TextField
            id="profile-email"
            label="E-Mail"
            type="email"
            value={user?.email ?? ""}
            readOnly
          />
          <TextField
            id="profile-object"
            label="Objekt-ID"
            value={user?.objectId ?? ""}
            readOnly
          />
        </div>
      )}
    </div>
  );
}
