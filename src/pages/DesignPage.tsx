
import {
  AuswahlListe,
  BrandMark,
  Button,
  Card,
  Composer,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  EmptyState,
  ExportMenu,
  Nav,
  NumberField,
  NumberInput,
  Pager,
  PriceDisplay,
  SearchField,
  SegmentedControl,
  SelectField,
  SidePanel,
  Status,
  Stepper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextField,
} from "@/components/ui";
import type { NavItemId } from "@/components/ui";
import { contrastRatio, formatContrast } from "@/lib/contrast";
import { formatChf } from "@/lib/format";
import { ICON_STROKE } from "@/lib/icons";
import { Cloud, Download, Plus, Shield } from "lucide-react";
import { useState } from "react";

const colorTokens = [
  { name: "surface", hex: "#ffffff", usage: "Seitenhintergrund" },
  { name: "surface-muted", hex: "#f5f7fa", usage: "Sidebar, ruhige Flächen" },
  { name: "surface-sunken", hex: "#e9eef2", usage: "Hover, aktive Nav" },
  { name: "line", hex: "#e3e9ee", usage: "Haarlinien, Trenner" },
  { name: "line-strong", hex: "#7a8f9d", usage: "Rahmen Bedienung (≥3:1)" },
  { name: "ink", hex: "#002131", usage: "Haupttext, Primärbutton" },
  { name: "ink-muted", hex: "#4b6372", usage: "Sekundärtext" },
  { name: "brand", hex: "#002131", usage: "Primärbutton" },
  { name: "on-brand", hex: "#ffffff", usage: "Text auf Brand" },
  { name: "accent", hex: "#e83181", usage: "nur Dekoration" },
  { name: "accent-text", hex: "#d22560", usage: "Pink als Text" },
  { name: "violet", hex: "#554596", usage: "Fokus, Tabs, Links" },
  { name: "orange", hex: "#ef8c02", usage: "Zusatzfarbe" },
  { name: "status-ok", hex: "#1f6f4a", usage: "Status Fertig" },
  { name: "status-warn", hex: "#8a5200", usage: "Status In Prüfung" },
  { name: "status-danger", hex: "#b01e4f", usage: "Status Fehler" },
  { name: "status-info", hex: "#554596", usage: "Status Entwurf" },
  { name: "aurora-violet", hex: "#e6e1fa", usage: "Aurora-Verlauf" },
  { name: "aurora-pink", hex: "#fbd9e8", usage: "Aurora-Verlauf" },
  { name: "aurora-peach", hex: "#fde8cc", usage: "Aurora-Verlauf" },
] as const;

const typeSamples = [
  { className: "text-display", label: "display 44/48 Bold", sample: "MCS Cost Calculator" },
  { className: "text-title", label: "title 28/34 Bold", sample: "Neue Kalkulation" },
  { className: "text-h2", label: "h2 18/26 Semibold", sample: "Lizenzen und Produkte" },
  { className: "text-body", label: "body 15/22", sample: "Preiskalkulation für Managed Services." },
  { className: "text-body-sm", label: "body-sm 13/20", sample: "Hilfetext und Sekundärinformationen." },
  { className: "text-caption", label: "caption 12/16 Medium", sample: "Tabellenkopf und Meta" },
  { className: "text-figure", label: "figure 14/20 Semibold", sample: formatChf(12480) },
] as const;

const radii = [
  { name: "sm", value: "6px", className: "rounded-sm" },
  { name: "md", value: "10px", className: "rounded-md" },
  { name: "lg", value: "16px", className: "rounded-lg" },
  { name: "pill", value: "999px", className: "rounded-pill" },
] as const;

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-8 border-t border-line pt-10">
      <h2 className="text-title text-ink">{title}</h2>
      <div className="mt-6 flex flex-col gap-8">{children}</div>
    </section>
  );
}

function Subsection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="text-h2 text-ink">{title}</h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}

export function DesignPage() {
  const [navId, setNavId] = useState<NavItemId>("ai");
  const [yesNo, setYesNo] = useState<"ja" | "nein">("ja");
  const [profit, setProfit] = useState<"profit" | "npo">("profit");
  const [stepId, setStepId] = useState("lizenzen");
  const [segmentAbc, setSegmentAbc] = useState<"a" | "b" | "c">("a");
  const [listItems, setListItems] = useState([
    {
      id: "1",
      name: "Microsoft 365 E3",
      description: "Produktivitätslizenz pro Benutzer",
      price: 36.5,
      selected: false,
    },
    {
      id: "2",
      name: "Cyber Defense Base",
      description: "Grundschutz Managed Detection",
      price: 890,
      selected: true,
    },
    {
      id: "3",
      name: "WaaS Standard",
      description: "Workplace as a Service",
      price: 1240,
      selected: false,
    },
  ]);
  const [pagerPage, setPagerPage] = useState(1);
  const [composerValue, setComposerValue] = useState("");
  const [switchOn, setSwitchOn] = useState(true);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-line px-8 py-6">
        <p className="text-caption text-ink-muted">isolutions AG · MCS</p>
        <h1 className="text-display text-ink">Design System</h1>
        <p className="mt-2 max-w-2xl text-body text-ink-muted">
          Tokens, Basis-Komponenten und Zustände für den Managed Services Cost
          Calculator. Keine Produkt-Screens — nur das Fundament.
        </p>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-12 px-8 py-10">
        <Section id="tokens" title="Tokens">
          <Subsection title="Farben">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {colorTokens.map((token) => {
                const onSurface = contrastRatio(token.hex, "#ffffff");
                const onMuted = contrastRatio(token.hex, "#f5f7fa");
                const showTextContrast =
                  token.name === "ink" ||
                  token.name === "ink-muted" ||
                  token.name === "accent-text" ||
                  token.name === "violet" ||
                  token.name.startsWith("status-");

                return (
                  <div key={token.name} className="flex gap-3">
                    <div
                      className="size-14 shrink-0 rounded-sm border border-line"
                      style={{ background: token.hex }}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="text-body font-medium text-ink">{token.name}</p>
                      <p className="text-caption text-ink-muted">{token.hex}</p>
                      <p className="text-caption text-ink-muted">{token.usage}</p>
                      {showTextContrast ? (
                        <p className="mt-1 text-caption text-ink">
                          Kontrast zu surface: {formatContrast(onSurface)}
                          {onSurface < 4.5 ? " (unter 4.5:1)" : ""}
                        </p>
                      ) : token.name === "line-strong" ? (
                        <p className="mt-1 text-caption text-ink">
                          Rahmen zu surface:{" "}
                          {formatContrast(contrastRatio("#7a8f9d", "#ffffff"))}
                        </p>
                      ) : token.name === "on-brand" ? (
                        <p className="mt-1 text-caption text-ink">
                          auf brand:{" "}
                          {formatContrast(contrastRatio("#ffffff", "#002131"))}
                        </p>
                      ) : (
                        <p className="mt-1 text-caption text-ink-muted">
                          auf muted: {formatContrast(onMuted)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Subsection>

          <Subsection title="Aurora-Verlauf">
            <div className="bg-aurora flex min-h-40 items-end rounded-lg p-6">
              <p className="text-body text-ink">
                Token-Gruppe aurora (violet / pink / peach) — für die AI-Startseite.
              </p>
            </div>
          </Subsection>

          <Subsection title="Typografie">
            <div className="flex flex-col gap-5">
              {typeSamples.map((item) => (
                <div key={item.className} className="border-b border-line pb-4">
                  <p className="text-caption text-ink-muted">{item.label}</p>
                  <p className={`${item.className} text-ink`}>{item.sample}</p>
                </div>
              ))}
            </div>
          </Subsection>

          <Subsection title="Radien & Schatten">
            <div className="flex flex-wrap items-end gap-6">
              {radii.map((radius) => (
                <div key={radius.name} className="flex flex-col items-center gap-2">
                  <div
                    className={`size-16 border border-line-strong bg-surface-muted ${radius.className}`}
                  />
                  <p className="text-caption text-ink">
                    {radius.name} · {radius.value}
                  </p>
                </div>
              ))}
              <div className="flex flex-col items-center gap-2">
                <div className="size-16 rounded-lg border border-line bg-surface shadow-pop" />
                <p className="text-caption text-ink">shadow-pop</p>
              </div>
            </div>
          </Subsection>
        </Section>

        <Section id="buttons" title="Button">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primär</Button>
            <Button variant="secondary">Sekundär</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="primary" iconLeft={<Plus strokeWidth={ICON_STROKE} />}>
              Mit Icon
            </Button>
            <Button variant="secondary" iconRight={<Download strokeWidth={ICON_STROKE} />}>
              Export
            </Button>
            <Button variant="primary" disabled>
              Deaktiviert
            </Button>
            <Button variant="secondary" disabled>
              Deaktiviert
            </Button>
            <Button variant="ghost" disabled>
              Deaktiviert
            </Button>
          </div>
          <p className="text-body-sm text-ink-muted">
            Pro Screen genau ein primärer Button — alles andere sekundär oder Textlink.
          </p>
        </Section>

        <Section id="fields" title="Field">
          <div className="grid max-w-xl gap-6">
            <TextField
              id="kunde"
              label="Kunde"
              placeholder="Firmenname"
              hint="Wird in der Kalkulation gespeichert."
            />
            <TextField
              id="kunde-error"
              label="Kunde"
              defaultValue=""
              error="Bitte einen Kunden wählen."
            />
            <NumberField
              id="anzahl"
              label="Anzahl Benutzer"
              defaultValue={25}
              hint="Ganze Zahlen."
            />
            <SearchField
              id="suche"
              label="Suche"
              placeholder="Produkte durchsuchen"
            />
            <SelectField
              id="umgebung"
              label="Umgebung"
              placeholder="Auswählen"
              options={[
                { value: "prod", label: "Produktion" },
                { value: "test", label: "Test" },
                { value: "dev", label: "Entwicklung", disabled: true },
              ]}
              defaultValue="prod"
            />
            <TextField id="disabled" label="Deaktiviert" defaultValue="Lesen" disabled />
          </div>
        </Section>

        <Section id="status" title="Status">
          <div className="flex flex-wrap gap-6">
            <Status variant="entwurf" />
            <Status variant="in-pruefung" />
            <Status variant="fertig" />
            <Status variant="fehler" />
          </div>
        </Section>

        <Section id="table" title="Table">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Position</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="right">Betrag</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Lizenzen</TableCell>
                <TableCell>
                  <Status variant="fertig" />
                </TableCell>
                <TableCell numeric>{formatChf(12480)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Cyber Defense</TableCell>
                <TableCell>
                  <Status variant="in-pruefung" />
                </TableCell>
                <TableCell numeric>{formatChf(3560.5)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Azure Services</TableCell>
                <TableCell>
                  <Status variant="entwurf" />
                </TableCell>
                <TableCell numeric>{formatChf(890)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Section>

        <Section id="card" title="Card">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card
              icon={<Cloud strokeWidth={ICON_STROKE} />}
              name="Azure Base"
              description="Grundpaket Cloud-Betrieb inkl. Monitoring."
              price={1890}
            />
            <Card
              icon={<Shield strokeWidth={ICON_STROKE} />}
              name="Cyber Defense"
              description="Managed Detection und Response."
              price={2450}
            />
          </div>
        </Section>

        <Section id="nav" title="Nav">
          <div className="h-[420px] overflow-hidden border border-line">
            <Nav activeId={navId} onNavigate={setNavId} />
          </div>
        </Section>

        <Section id="tabs" title="Tabs">
          <Tabs defaultValue="uebersicht">
            <TabsList>
              <TabsTrigger value="uebersicht">Übersicht</TabsTrigger>
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="historie">Historie</TabsTrigger>
            </TabsList>
            <TabsContent value="uebersicht">
              <p className="text-body text-ink-muted">
                Aktiver Tab mit violettem Unterstrich.
              </p>
            </TabsContent>
            <TabsContent value="details">
              <p className="text-body text-ink-muted">Detailinhalt.</p>
            </TabsContent>
            <TabsContent value="historie">
              <p className="text-body text-ink-muted">Historieinhalt.</p>
            </TabsContent>
          </Tabs>
        </Section>

        <Section id="composer" title="Composer">
          <div className="max-w-2xl bg-aurora rounded-lg p-8">
            <Composer
              value={composerValue}
              onChange={setComposerValue}
              onSubmit={() => setComposerValue("")}
            />
          </div>
        </Section>

        <Section id="brand" title="BrandMark">
          <div className="flex items-center gap-4">
            <BrandMark size="lg" />
            <BrandMark size="sm" />
          </div>
        </Section>

        <Section id="switch" title="Switch">
          <Switch
            label="Rabatt-Feld standardmässig anzeigen"
            checked={switchOn}
            onCheckedChange={setSwitchOn}
          />
        </Section>

        <Section id="side-panel" title="SidePanel">
          <Button variant="secondary" onClick={() => setSidePanelOpen(true)}>
            Seitenleiste öffnen
          </Button>
          <SidePanel
            open={sidePanelOpen}
            onOpenChange={setSidePanelOpen}
            title="Produktdetail"
            description="Beispiel für die Produkt-Seitenleiste."
          >
            <p className="text-body text-ink-muted">
              Fokus-Falle, Escape schliesst, Schliessen-Kreuz mit aria-label.
            </p>
          </SidePanel>
        </Section>

        <Section id="dialog" title="Dialog">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Dialog öffnen</Button>
            </DialogTrigger>
            <DialogContent
              title="Kalkulation speichern"
              description="Der Entwurf wird als neue Version abgelegt."
            >
              <p className="mb-6 text-body text-ink-muted">
                Fokus-Falle und Schliessen-Kreuz mit aria-label «Schliessen».
              </p>
              <div className="flex justify-end gap-3">
                <DialogClose asChild>
                  <Button variant="ghost">Abbrechen</Button>
                </DialogClose>
                <Button variant="primary">Speichern</Button>
              </div>
            </DialogContent>
          </Dialog>
        </Section>

        <Section id="segmented" title="SegmentedControl">
          <div className="flex flex-wrap items-end gap-6">
            <SegmentedControl
              ariaLabel="Auswahl Ja oder Nein"
              value={yesNo}
              onChange={setYesNo}
              options={[
                { value: "ja", label: "Ja" },
                { value: "nein", label: "Nein" },
              ]}
            />
            <SegmentedControl
              ariaLabel="Kundenart"
              value={profit}
              onChange={setProfit}
              options={[
                { value: "profit", label: "Profit" },
                { value: "npo", label: "NPO" },
              ]}
            />
            <SegmentedControl
              ariaLabel="Drei Optionen"
              value={segmentAbc}
              onChange={setSegmentAbc}
              options={[
                { value: "a", label: "A" },
                { value: "b", label: "B" },
                { value: "c", label: "C" },
              ]}
            />
            <SegmentedControl
              size="sm"
              ariaLabel="Incident klein"
              value={yesNo === "ja" ? "inkl" : "exkl"}
              onChange={(value) => setYesNo(value === "inkl" ? "ja" : "nein")}
              options={[
                { value: "inkl", label: "inkl. Incident" },
                { value: "exkl", label: "exkl. Incident" },
              ]}
            />
          </div>
        </Section>

        <Section id="stepper" title="Stepper">
          <Stepper
            activeId={stepId}
            steps={[
              { id: "lizenzen", label: "Lizenzen" },
              { id: "cyber", label: "Cyber Defense" },
              { id: "azure", label: "Azure" },
              { id: "summary", label: "Zusammenfassung" },
            ]}
          />
          <div className="mt-4 flex gap-2">
            <Button
              variant="secondary"
              onClick={() => setStepId("lizenzen")}
            >
              Schritt 1
            </Button>
            <Button variant="secondary" onClick={() => setStepId("cyber")}>
              Schritt 2
            </Button>
            <Button variant="secondary" onClick={() => setStepId("azure")}>
              Schritt 3
            </Button>
            <Button variant="primary" onClick={() => setStepId("summary")}>
              Schritt 4
            </Button>
          </div>
        </Section>

        <Section id="auswahl" title="AuswahlListe">
          <AuswahlListe
            searchable
            items={listItems}
            onToggle={(id) =>
              setListItems((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, selected: !item.selected } : item,
                ),
              )
            }
          />
        </Section>

        <Section id="menu" title="Export-Menü">
          <ExportMenu />
        </Section>

        <Section id="empty" title="EmptyState">
          <EmptyState
            title="Nichts gefunden"
            description="Passe Suche oder Filter an."
          />
        </Section>

        <Section id="pager" title="Pager">
          <Pager
            page={pagerPage}
            canGoBack={pagerPage > 1}
            canGoForward={pagerPage < 4}
            onBack={() => setPagerPage((p) => Math.max(1, p - 1))}
            onForward={() => setPagerPage((p) => Math.min(4, p + 1))}
          />
        </Section>

        <Section id="price" title="PriceDisplay & NumberInput">
          <div className="flex flex-wrap items-end gap-8">
            <PriceDisplay amount={11232} originalAmount={12480} />
            <NumberInput
              className="max-w-28"
              defaultValue={120}
              aria-label="Anzahl Beispiel"
            />
            <NumberInput
              className="max-w-28"
              defaultValue={10}
              step={0.5}
              min={0}
              max={100}
              aria-label="Rabatt Beispiel"
            />
          </div>
        </Section>
      </main>
    </div>
  );
}
