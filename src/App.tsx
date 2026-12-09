import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { AiPage } from "@/src/pages/AiPage";
import { DesignPage } from "@/src/pages/DesignPage";
import { EinstellungenPage } from "@/src/pages/EinstellungenPage";
import { KalkulationDetailPage } from "@/src/pages/KalkulationDetailPage";
import { KalkulationenPage } from "@/src/pages/KalkulationenPage";
import { ProduktePage } from "@/src/pages/ProduktePage";
import { ProduktImportPage } from "@/src/pages/ProduktImportPage";
import { ProfilPage } from "@/src/pages/ProfilPage";

function ShellLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/kalkulation" replace />} />
        <Route path="/design" element={<DesignPage />} />
        {import.meta.env.DEV ? (
          <Route path="/admin/import" element={<ProduktImportPage />} />
        ) : null}
        <Route
          path="/kalkulation"
          element={
            <ShellLayout>
              <KalkulationenPage />
            </ShellLayout>
          }
        />
        <Route
          path="/kalkulation/:id"
          element={
            <ShellLayout>
              <KalkulationDetailPage />
            </ShellLayout>
          }
        />
        <Route
          path="/ai"
          element={
            <ShellLayout>
              <AiPage />
            </ShellLayout>
          }
        />
        <Route
          path="/produkte"
          element={
            <ShellLayout>
              <ProduktePage />
            </ShellLayout>
          }
        />
        <Route
          path="/profil"
          element={
            <ShellLayout>
              <ProfilPage />
            </ShellLayout>
          }
        />
        <Route
          path="/einstellungen"
          element={
            <ShellLayout>
              <EinstellungenPage />
            </ShellLayout>
          }
        />
        <Route path="*" element={<Navigate to="/kalkulation" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
