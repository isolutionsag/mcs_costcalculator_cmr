import { ChevronDown, Minus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  AuswahlListe,
  Button,
  Dialog,
  DialogContent,
  NumberInput,
  PriceDisplay,
  SegmentedControl,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { DiscountField } from "@/components/kalkulation/discount-field";
import { ProductLogo } from "@/components/ui/product-logo";
import { resolveProductLogo } from "@/lib/data/produkt-logos";
import { SeppmailCloudConfigurator } from "@/components/kalkulation/seppmail-cloud-configurator";
import { listBausteineForStep } from "@/lib/api";
import { cn } from "@/lib/cn";
import { defaultSeppmailCloudState } from "@/lib/data/seppmail-cloud";
import {
  ADDON_UNTERGRUPPEN,
  AZURE_SERVICE_UNTERGRUPPEN,
  CYBER_SERVICE_UNTERGRUPPEN,
  LIZENZ_UNTERGRUPPEN,
  SERVICE_UNTERGRUPPEN,
  groupByUntergruppe,
  resolveAddonUntergruppe,
  resolveAzureServiceUntergruppe,
  resolveCyberServiceUntergruppe,
  resolveLizenzUntergruppe,
  resolveServiceUntergruppe,
  type ProduktUntergruppe,
} from "@/lib/data/produkt-kategorien";
import {
  allowsDiscount,
  hasNpoBookingPrice,
  isPerUserBaustein,
  resolveLicenseBookingPrice,
  resolveSelectedOptionId,
  resolveUnitPrice,
  type LicenseBookingType,
} from "@/lib/calc";
import {
  BOOKING_TYPE_LABELS,
  type LicenseBookingType as CatalogBookingType,
} from "@/lib/data/produkte";
import type {
  Baustein,
  Calculation,
  LineState,
  PricingModel,
  StepDefinition,
} from "@/lib/data/types";
import { formatChf } from "@/lib/format";
import { cyberDefensePreis, CYBER_DEFENSE_VORAUSSETZUNG } from "@/lib/preise";
import { ICON_STROKE } from "@/lib/icons";
import { useCalculationStore } from "@/lib/store/calculation-store";
import { computeLine } from "@/lib/totals";

function untergruppenForStep(
  step: StepDefinition,
): {
  defs: ProduktUntergruppe[];
  resolve: (id: string) => string;
} | null {
  if (step.productFilter === "Services" && step.sectorId === "waas") {
    return { defs: SERVICE_UNTERGRUPPEN, resolve: resolveServiceUntergruppe };
  }
  if (step.productFilter === "Services" && step.sectorId === "aoaas") {
    return {
      defs: AZURE_SERVICE_UNTERGRUPPEN,
      resolve: resolveAzureServiceUntergruppe,
    };
  }
  if (step.productFilter === "Services" && step.sectorId === "cybersecurity") {
    return {
      defs: CYBER_SERVICE_UNTERGRUPPEN,
      resolve: resolveCyberServiceUntergruppe,
    };
  }
  if (step.productFilter === "Lizenzen") {
    return { defs: LIZENZ_UNTERGRUPPEN, resolve: resolveLizenzUntergruppe };
  }
  if (step.productFilter === "Addons") {
    return { defs: ADDON_UNTERGRUPPEN, resolve: resolveAddonUntergruppe };
  }
  return null;
}

function hasNpoPrice(baustein: Baustein): boolean {
  return hasNpoBookingPrice(baustein) || baustein.priceNpo != null;
}

function bookingBaustein(baustein: Baustein, optionId: string | null): Baustein {
  const option = baustein.auspraegungen?.find((item) => item.id === optionId);
  if (!option?.bookingPrices) return baustein;
  return { ...baustein, bookingPrices: option.bookingPrices };
}

function preferredBookingOf(calculation: Calculation): CatalogBookingType {
  const value = calculation.defaultBookingType;
  if (
    value === "jaehrlichVorauszahlung" ||
    value === "jaehrlichVerpflichtung" ||
    value === "monatlichVerpflichtung"
  ) {
    return value;
  }
  return "jaehrlichVorauszahlung";
}

function availableBookingTypes(
  baustein: Baustein,
  optionId: string | null = null,
): LicenseBookingType[] {
  const source = bookingBaustein(baustein, optionId);
  const bucket =
    source.bookingPrices?.kommerziell ?? source.bookingPrices?.npo;
  if (!bucket) return [];
  return (Object.keys(bucket) as LicenseBookingType[]).filter(
    (key) => key in bucket,
  );
}

export function AuswahlView({
  calculation,
  step,
  addonTab,
  onAddonTabChange,
  onPatchLine,
}: {
  calculation: Calculation;
  step: StepDefinition;
  addonTab: string;
  onAddonTabChange: (tab: string) => void;
  onPatchLine?: (bausteinId: string, patch: Partial<LineState>) => void;
}) {
  const storeSetLine = useCalculationStore((s) => s.setLine);
  const showDiscount = useCalculationStore(
    (s) => s.settings.showDiscountByDefault,
  );

  function patch(bausteinId: string, next: Partial<LineState>) {
    if (onPatchLine) onPatchLine(bausteinId, next);
    else storeSetLine(calculation.id, bausteinId, next);
  }

  const allForStep = listBausteineForStep(step);
  const catalog = useMemo(() => {
    if (!step.tabs) return allForStep;
    const tab = addonTab || step.tabs[0]?.id;
    return listBausteineForStep(step, { addonArea: tab });
  }, [allForStep, step, addonTab]);

  const grouping = untergruppenForStep(step);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const searchLabel =
    step.productFilter === "Lizenzen"
      ? "Lizenzen suchen"
      : step.productFilter === "Addons"
        ? "Addons suchen"
        : "Services suchen";

  useEffect(() => {
    setCatalogQuery("");
  }, [step.nummer]);
  const preferredBooking = preferredBookingOf(calculation);
  const [sharedBooking, setSharedBooking] = useState<CatalogBookingType>(
    preferredBooking,
  );
  const [keepBooking, setKeepBooking] = useState(false);
  const [pending, setPending] = useState<Baustein | null>(null);
  const [pendingOption, setPendingOption] = useState<string | null>(null);
  const [pendingBooking, setPendingBooking] = useState<CatalogBookingType>(
    preferredBooking,
  );
  const [pendingKeep, setPendingKeep] = useState(false);

  function applyBookingToIncluded(next: CatalogBookingType) {
    for (const baustein of allForStep) {
      const line = calculation.lines[baustein.id];
      if (!line?.included) continue;
      if (!availableBookingTypes(baustein).includes(next)) continue;
      patch(baustein.id, { bookingType: next });
    }
  }

  function includeProduct(
    baustein: Baustein,
    bookingType: CatalogBookingType | null,
    optionId: string | null = null,
  ) {
    const current = calculation.lines[baustein.id];
    const userCount = Math.max(1, calculation.userCount ?? 1);
    const selectedOption =
      optionId ??
      resolveSelectedOptionId(baustein, current) ??
      baustein.defaultOptionId ??
      null;
    const bookings = availableBookingTypes(baustein, selectedOption);
    patch(baustein.id, {
      included: true,
      quantity: isPerUserBaustein(baustein)
        ? userCount
        : current?.quantity || baustein.defaultQuantity || 1,
      discountPercent: current?.discountPercent ?? null,
      selectedOptionId: selectedOption,
      bookingType:
        bookingType && bookings.includes(bookingType)
          ? bookingType
          : (current?.bookingType ??
            (calculation.defaultBookingType &&
            bookings.includes(calculation.defaultBookingType)
              ? calculation.defaultBookingType
              : baustein.defaultBookingType ?? null)),
      pricingModel:
        current?.pricingModel ??
        (baustein.pricingModelSwitch ? baustein.pricingModel : undefined),
      seppmailCloud:
        baustein.serviceConfigurator === "seppmail-cloud"
          ? (current?.seppmailCloud ?? defaultSeppmailCloudState())
          : current?.seppmailCloud,
    });
  }

  const groupedCatalog = useMemo(() => {
    if (!grouping) return null;
    const groups = groupByUntergruppe(catalog, grouping.resolve, grouping.defs);
    const query = catalogQuery.trim().toLocaleLowerCase("de-CH");
    if (!query) return groups;
    return groups
      .map(({ def, products }) => ({
        def,
        products: products.filter((item) =>
          item.name.toLocaleLowerCase("de-CH").includes(query),
        ),
      }))
      .filter((group) => group.products.length > 0);
  }, [catalog, grouping, catalogQuery]);

  const selected = allForStep
    .map((baustein) => computeLine(calculation, baustein))
    .filter((item) => item.line.included);

  function handleToggle(id: string) {
    const current = calculation.lines[id];
    const selecting = !current?.included;
    const baustein = allForStep.find((item) => item.id === id);
    if (selecting) {
      if (
        step.hasProfitNpoSwitch &&
        calculation.licenseMode === "npo" &&
        baustein &&
        !hasNpoPrice(baustein)
      ) {
        return;
      }
      const optionId = baustein
        ? resolveSelectedOptionId(baustein, null)
        : null;
      const options = baustein?.auspraegungen ?? [];
      const bookings = baustein
        ? availableBookingTypes(baustein, optionId)
        : [];
      const needsChoice =
        options.length >= 2 ||
        (bookings.length >= 2 &&
          !(keepBooking && bookings.includes(sharedBooking)));
      if (baustein && needsChoice) {
        setPending(baustein);
        setPendingOption(optionId);
        setPendingBooking(
          bookings.includes(sharedBooking) ? sharedBooking : bookings[0],
        );
        setPendingKeep(keepBooking);
        return;
      }
      if (baustein) {
        includeProduct(
          baustein,
          keepBooking && bookings.includes(sharedBooking) ? sharedBooking : null,
        );
      }
      return;
    }
    patch(id, { included: false });
  }

  function toListItem(baustein: Baustein) {
    const computed = computeLine(calculation, baustein);
    const npoMissing =
      Boolean(step.hasProfitNpoSwitch) &&
      calculation.licenseMode === "npo" &&
      !hasNpoPrice(baustein);
    const open = Boolean(baustein.preisOffen);
    return {
      id: baustein.id,
      name: baustein.name,
      logo: resolveProductLogo(baustein.id) ? (
        <ProductLogo productId={baustein.id} className="size-6" />
      ) : undefined,
      description:
        baustein.minimumQuantity != null ? baustein.description : "",
      price:
        npoMissing || open
          ? null
          : computed.line.included
            ? computed.unitPrice
            : resolveUnitPrice(baustein, calculation.licenseMode),
      selected: computed.line.included,
      disabled: npoMissing,
      disabledReason: npoMissing ? "Kein NPO-Preis" : undefined,
    };
  }

  const queryActive = catalogQuery.trim().length > 0;
  const list = groupedCatalog ? (
    <div className="flex flex-col gap-2">
      <div className="relative mb-2 max-w-md">
        <label htmlFor="katalog-suche" className="sr-only">
          {searchLabel}
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-muted"
          strokeWidth={ICON_STROKE}
          aria-hidden
        />
        <input
          id="katalog-suche"
          type="search"
          value={catalogQuery}
          placeholder={searchLabel}
          onChange={(event) => setCatalogQuery(event.target.value)}
          className="min-control w-full rounded-sm border border-line-strong bg-surface py-2 pr-3 pl-10 text-body text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
        />
      </div>
      {groupedCatalog.length === 0 ? (
        <p className="text-body-sm text-ink-muted">Nichts gefunden.</p>
      ) : null}
      {groupedCatalog.map(({ def, products }) => {
        const open = queryActive || (openGroups[def.id] ?? true);
        const panelId = `auswahl-group-${def.id}`;
        const selectedCount = products.filter(
          (baustein) => calculation.lines[baustein.id]?.included,
        ).length;
        return (
          <section
            key={def.id}
            className="overflow-hidden rounded-md border border-line bg-surface"
          >
            <h3 className="m-0">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() =>
                  setOpenGroups((prev) => ({
                    ...prev,
                    [def.id]: !(prev[def.id] ?? true),
                  }))
                }
                className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <span className="text-body font-medium text-ink">
                  {def.label}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-caption text-ink-muted tabular-nums">
                    {selectedCount}/{products.length}
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-ink-muted transition-transform",
                      open && "rotate-180",
                    )}
                    strokeWidth={ICON_STROKE}
                    aria-hidden
                  />
                </span>
              </button>
            </h3>
            {open ? (
              <div id={panelId} className="border-t border-line px-3">
                <AuswahlListe
                  items={products.map(toListItem)}
                  onToggle={handleToggle}
                />
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  ) : (
    <AuswahlListe
      searchable
      searchPlaceholder="Bausteine suchen"
      items={catalog.map(toListItem)}
      onToggle={handleToggle}
    />
  );

  const selectedColumn = (
    <div>
      <h3 className="text-h2 text-ink">Ausgewählt</h3>
      {selected.length === 0 ? (
        <p className="mt-4 text-body-sm text-ink-muted">
          Noch nichts ausgewählt.
        </p>
      ) : (
        <ul
          className="mt-4 max-h-[min(70vh,40rem)] divide-y divide-line overflow-y-auto"
          role="list"
        >
          {selected.map((item) => {
            const open = Boolean(item.baustein.preisOffen);
            const isSeppmailCloud =
              item.baustein.serviceConfigurator === "seppmail-cloud";
            const canDiscount =
              showDiscount && !open && allowsDiscount(item.baustein);
            return (
              <li key={item.baustein.id} className="py-2.5">
                <div className="flex min-h-control items-center gap-3">
                  {resolveProductLogo(item.baustein.id) ? (
                    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-surface-muted">
                      <ProductLogo
                        productId={item.baustein.id}
                        className="size-6"
                      />
                    </span>
                  ) : null}
                  <p className="min-w-0 flex-1 truncate text-body text-ink">
                    {item.baustein.name}
                  </p>

                  {item.baustein.pricingModelSwitch ? (
                    <SegmentedControl
                      size="sm"
                      ariaLabel={`${item.baustein.name} Preismodell`}
                      value={item.pricingModel}
                      onChange={(value) =>
                        patch(item.baustein.id, {
                          pricingModel: value as PricingModel,
                        })
                      }
                      options={[
                        { value: "pro-einheit", label: "pro User" },
                        { value: "pauschal", label: "Pauschal" },
                      ]}
                    />
                  ) : null}

                  {!isSeppmailCloud ? (
                    <NumberInput
                      id={`qty-${item.baustein.id}`}
                      className="w-28 shrink-0"
                      value={item.line.quantity}
                      min={0}
                      step={1}
                      aria-label={`Anzahl ${item.baustein.name}`}
                      onChange={(event) =>
                        patch(item.baustein.id, {
                          quantity: Number(event.target.value) || 0,
                        })
                      }
                    />
                  ) : null}

                  {canDiscount ? (
                    <DiscountField
                      id={`disc-${item.baustein.id}`}
                      className="w-28 shrink-0"
                      baustein={item.baustein}
                      value={item.line.discountPercent}
                      onChange={(discountPercent) =>
                        patch(item.baustein.id, { discountPercent })
                      }
                    />
                  ) : null}

                  {item.baustein.auspraegungen &&
                  item.baustein.auspraegungen.length > 1 ? (
                    <select
                      aria-label={`Variante ${item.baustein.name}`}
                      className="w-44 shrink-0 rounded-md border border-line bg-surface px-2 text-body-sm text-ink min-h-control"
                      value={
                        resolveSelectedOptionId(item.baustein, item.line) ?? ""
                      }
                      onChange={(event) =>
                        patch(item.baustein.id, {
                          selectedOptionId: event.target.value,
                        })
                      }
                    >
                      {item.baustein.auspraegungen.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.name}
                        </option>
                      ))}
                    </select>
                  ) : null}

                  {open && !isSeppmailCloud ? (
                    <span className="w-24 shrink-0 text-right text-body text-ink-muted">
                      —
                    </span>
                  ) : (
                    <PriceDisplay
                      className="w-28 shrink-0 [&_.text-figure]:text-body"
                      amount={item.total}
                      originalAmount={
                        item.savings > 0 ? item.fullTotal : undefined
                      }
                    />
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    className="min-control shrink-0 px-2"
                    aria-label={`${item.baustein.name} entfernen`}
                    onClick={() =>
                      patch(item.baustein.id, { included: false })
                    }
                  >
                    <span className="inline-flex [&_svg]:size-5" aria-hidden>
                      <Minus strokeWidth={ICON_STROKE} />
                    </span>
                  </Button>
                </div>

                {isSeppmailCloud ? (
                  <div className="mt-3">
                    <SeppmailCloudConfigurator
                      value={item.line.seppmailCloud}
                      onChange={(seppmailCloud) =>
                        patch(item.baustein.id, { seppmailCloud })
                      }
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  const activeTab = addonTab || step.tabs?.[0]?.id || "";
  const cyberWarnung = catalog.some((baustein) => {
    if (!baustein.id.startsWith("cyber-defense-") && !baustein.name.startsWith("Cyber Defense")) {
      return false;
    }
    const line = calculation.lines[baustein.id];
    return Boolean(line?.included) && cyberDefensePreis(line?.quantity ?? 0).warnung;
  });

  return (
    <div className="flex flex-col gap-6">
      {cyberWarnung ? (
        <p className="text-body text-ink">
          {`Unter 50 Mitarbeitenden ist Cyber Defense noch nicht die vorgesehene Staffel. ${CYBER_DEFENSE_VORAUSSETZUNG}. Der Preis wird trotzdem gerechnet.`}
        </p>
      ) : null}
      {step.tabs ? (
        <Tabs value={activeTab} onValueChange={onAddonTabChange}>
          <TabsList>
            {step.tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-2">
        <div>{list}</div>
        <div className="lg:border-l lg:border-line lg:pl-8">{selectedColumn}</div>
      </div>

      <Dialog
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        {pending ? (
          <DialogContent
            title={pending.name}
            description={
              (pending.auspraegungen?.length ?? 0) > 1
                ? "Variante wählen."
                : "Buchungsart wählen."
            }
          >
            <div className="flex w-full flex-col gap-4">
              {(pending.auspraegungen?.length ?? 0) > 1 ? (
                <div
                  role="radiogroup"
                  aria-label={`Variante ${pending.name}`}
                  className="flex w-full flex-col gap-2"
                >
                  {pending.auspraegungen?.map((option) => {
                    const selected = pendingOption === option.id;
                    const price = option.bookingPrices
                      ? resolveLicenseBookingPrice(
                          bookingBaustein(pending, option.id),
                          calculation.licenseMode,
                          pendingBooking,
                        )
                      : option.price;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setPendingOption(option.id);
                          const nextBookings = availableBookingTypes(
                            pending,
                            option.id,
                          );
                          if (
                            nextBookings.length > 0 &&
                            !nextBookings.includes(pendingBooking)
                          ) {
                            setPendingBooking(nextBookings[0]);
                          }
                        }}
                        className={cn(
                          "flex min-control w-full items-center justify-between gap-3 rounded-md border px-3 text-left text-body transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet",
                          selected
                            ? "border-ink bg-surface-muted font-medium text-ink"
                            : "border-line text-ink hover:bg-surface-muted",
                        )}
                      >
                        <span>{option.name}</span>
                        <span className="shrink-0 tabular-nums">
                          {formatChf(price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
              {availableBookingTypes(pending, pendingOption).length >= 2 ? (
              <div
                role="radiogroup"
                aria-label={`Buchungsart ${pending.name}`}
                className="flex w-full flex-col gap-2"
              >
                {availableBookingTypes(pending, pendingOption).map((key) => {
                  const selected = pendingBooking === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPendingBooking(key)}
                      className={cn(
                        "flex min-control w-full items-center justify-between gap-3 rounded-md border px-3 text-left text-body transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet",
                        selected
                          ? "border-ink bg-surface-muted font-medium text-ink"
                          : "border-line text-ink hover:bg-surface-muted",
                      )}
                    >
                      <span>{BOOKING_TYPE_LABELS[key]}</span>
                      <span className="shrink-0 tabular-nums">
                        {formatChf(
                          resolveLicenseBookingPrice(
                            bookingBaustein(pending, pendingOption),
                            calculation.licenseMode,
                            key,
                          ),
                        )}
                        <span className="ml-1 text-caption font-normal text-ink-muted">
                          pro User
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              ) : null}
              <label className="flex items-center gap-2 text-body text-ink">
                <input
                  type="checkbox"
                  className="size-4 accent-violet"
                  checked={pendingKeep}
                  onChange={(event) => setPendingKeep(event.target.checked)}
                />
                Für alle behalten
              </label>
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => {
                  setSharedBooking(pendingBooking);
                  setKeepBooking(pendingKeep);
                  if (pendingKeep) applyBookingToIncluded(pendingBooking);
                  includeProduct(pending, pendingBooking, pendingOption);
                  setPending(null);
                }}
              >
                Hinzufügen
              </Button>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
