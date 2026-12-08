import {
  Building2,
  ChevronDown,
  Cloud,
  Package,
  Shield,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import {
  Card,
  EmptyState,
  SearchField,
  SidePanel,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { filterProducts, getStep } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatChf } from "@/lib/format";
import { ProductLogo } from "@/components/ui/product-logo";
import { resolveProductLogo } from "@/lib/data/produkt-logos";
import { ICON_STROKE } from "@/lib/icons";
import {
  ADDON_UNTERGRUPPEN,
  AZURE_SERVICES_ORDER,
  AZURE_SERVICE_UNTERGRUPPEN,
  AZURE_UNTERKATEGORIE_LABELS,
  AZURE_UNTERKATEGORIE_TABS,
  CYBER_SERVICES_ORDER,
  CYBER_SERVICE_UNTERGRUPPEN,
  CYBER_UNTERKATEGORIE_LABELS,
  CYBER_UNTERKATEGORIE_TABS,
  LIZENZ_MODUS_LABELS,
  LIZENZ_MODUS_TABS,
  LIZENZ_UNTERGRUPPEN,
  NCC_BAUSTEINE_ORDER,
  NCC_INCIDENT_MODUS_LABELS,
  NCC_INCIDENT_MODUS_TABS,
  PRODUCT_KATEGORIE_LABELS,
  PRODUCT_KATEGORIE_TABS,
  SERVICE_UNTERGRUPPEN,
  WAAS_ADDONS_ORDER,
  WAAS_LIZENZEN_NPO_ORDER,
  WAAS_LIZENZEN_PROFIT_ORDER,
  WAAS_SERVICES_ORDER,
  WAAS_UNTERKATEGORIE_LABELS,
  WAAS_UNTERKATEGORIE_TABS,
  groupByUntergruppe,
  resolveAddonUntergruppe,
  resolveAzureServiceUntergruppe,
  resolveCyberServiceUntergruppe,
  resolveLizenzUntergruppe,
  resolveProduktAnbieter,
  resolveProductKategorie,
  resolveServiceUntergruppe,
  resolveWaasUnterkategorie,
  type AzureUnterkategorie,
  type CyberUnterkategorie,
  type LizenzModus,
  type NccIncidentModus,
  type ProductKategorie,
  type ProduktUntergruppe,
  type WaasUnterkategorie,
} from "@/lib/data/produkt-kategorien";
import { CYBER_DEFENSE_PRODUCTS } from "@/lib/data/cyber-defense-produkte";
import { waasCatalogProducts } from "@/lib/data/waas-katalog";
import {
  catalogProducts,
  SEKTOR_LABELS,
  type CatalogProduct,
} from "@/lib/data/produkte";

function productIcon(productId: string, kategorie: ProductKategorie | null) {
  if (resolveProductLogo(productId)) return <ProductLogo productId={productId} />;
  return bereichIcon(kategorie);
}

function bereichIcon(kategorie: ProductKategorie | null) {
  if (kategorie === "azure") return <Cloud strokeWidth={ICON_STROKE} />;
  if (kategorie === "cybersecurity") return <Shield strokeWidth={ICON_STROKE} />;
  if (kategorie === "ncc") return <Building2 strokeWidth={ICON_STROKE} />;
  return <Package strokeWidth={ICON_STROKE} />;
}

function UntergruppeSections({
  products,
  defs,
  resolve,
  idPrefix,
  openMap,
  onToggle,
  cardRefs,
  onSelect,
  priceMode,
}: {
  products: CatalogProduct[];
  defs: ProduktUntergruppe[];
  resolve: (id: string) => string;
  idPrefix: string;
  openMap: Record<string, boolean>;
  onToggle: (id: string) => void;
  cardRefs: MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onSelect: (product: CatalogProduct, button: HTMLButtonElement | null) => void;
  priceMode?: "list" | "npo";
}) {
  const groups = groupByUntergruppe(products, resolve, defs);

  if (groups.length === 0) {
    return (
      <EmptyState
        className="py-6"
        title="Noch keine Produkte."
        description="Der Katalog ist vorbereitet — Einträge folgen."
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {groups.map(({ def, products: items }) => {
        const open = openMap[def.id] ?? false;
        const panelId = `${idPrefix}-${def.id}`;
        return (
          <section
            key={def.id}
            className="rounded-md border border-line bg-surface"
          >
            <h4>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => onToggle(def.id)}
                className="flex min-control w-full items-center justify-between gap-3 px-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
              >
                <span className="text-body-sm font-medium text-ink">
                  {def.label}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-caption text-ink-muted">
                    {items.length} Produkte
                  </span>
                  <ChevronDown
                    strokeWidth={ICON_STROKE}
                    className={cn(
                      "size-5 shrink-0 text-ink-muted transition-transform duration-[var(--segmented-motion)] motion-reduce:transition-none",
                      open && "rotate-180",
                    )}
                    aria-hidden
                  />
                </span>
              </button>
            </h4>
            {open ? (
              <div
                id={panelId}
                className="border-t border-line px-3 pb-3 pt-3"
              >
                <ProductGrid
                  products={items}
                  cardRefs={cardRefs}
                  onSelect={onSelect}
                  priceMode={priceMode}
                />
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

function ProductGrid({
  products,
  cardRefs,
  onSelect,
  priceMode = "list",
  emptyPriceLabel = "Preis offen",
}: {
  products: CatalogProduct[];
  cardRefs: MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onSelect: (product: CatalogProduct, button: HTMLButtonElement | null) => void;
  /** `npo` zeigt priceNpo (NPO-Lizenzen bzw. Ohne Incident). */
  priceMode?: "list" | "npo";
  /** Label wenn kein Preis angezeigt wird (z. B. «Nicht verfügbar»). */
  emptyPriceLabel?: string;
}) {
  if (products.length === 0) {
    return (
      <EmptyState
        className="py-6"
        title="Noch keine Produkte."
        description="Der Katalog ist vorbereitet — Einträge folgen."
      />
    );
  }

  return (
    <div
      className="grid auto-rows-fr gap-4"
      style={{
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
      }}
    >
      {products.map((product) => {
        const kategorie = resolveProductKategorie(product.id);
        const anbieter = resolveProduktAnbieter(product.id, {
          kategorie,
          addonArea: product.addonArea,
        });
        const displayPrice =
          priceMode === "npo"
            ? product.priceNpo
            : product.preisOffen
              ? null
              : product.price;
        const priceSuffix =
          displayPrice == null
            ? emptyPriceLabel
            : product.unitLabel?.toLowerCase().includes("pauschal")
              ? "Pauschal"
              : product.unitLabel === "-"
                ? ""
                : product.unitLabel?.includes("User") ||
                    product.typ === "microsoftLizenz"
                  ? "Pro User"
                  : "Pro Einheit";
        return (
          <button
            key={product.id}
            type="button"
            ref={(node) => {
              cardRefs.current[product.id] = node;
            }}
            className="h-full rounded-md text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
            onClick={(event) => onSelect(product, event.currentTarget)}
          >
            <Card
              className={cn("h-full", anbieter?.colors.border)}
              icon={productIcon(product.id, kategorie)}
              name={product.name}
              description={product.hinweis || anbieter?.label || ""}
              price={displayPrice}
              priceSuffix={priceSuffix}
            />
          </button>
        );
      })}
    </div>
  );
}

export function ProduktePage() {
  const [query, setQuery] = useState("");
  const [line, setLine] = useState<ProductKategorie>("waas");
  const [openWaas, setOpenWaas] = useState<
    Record<WaasUnterkategorie, boolean>
  >({
    services: true,
    lizenzen: true,
    addons: true,
  });
  const [openAzure, setOpenAzure] = useState<
    Record<AzureUnterkategorie, boolean>
  >({
    services: true,
  });
  const [openCyber, setOpenCyber] = useState<
    Record<CyberUnterkategorie, boolean>
  >({
    services: true,
  });
  const [openLizenz, setOpenLizenz] = useState<Record<LizenzModus, boolean>>({
    profit: true,
    npo: true,
  });
  const [openNcc, setOpenNcc] = useState<Record<NccIncidentModus, boolean>>({
    mit: true,
    ohne: true,
  });
  const [openUntergruppe, setOpenUntergruppe] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CatalogProduct | null>(null);
  const [selectedPriceMode, setSelectedPriceMode] = useState<"list" | "npo">(
    "list",
  );
  const lastCardRef = useRef<HTMLButtonElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    // Freigegeben: WaaS + Azure + Cyber Defense + NCC Bausteine.
    const allowed = new Set([
      ...WAAS_SERVICES_ORDER,
      ...WAAS_LIZENZEN_PROFIT_ORDER,
      ...WAAS_LIZENZEN_NPO_ORDER,
      ...WAAS_ADDONS_ORDER,
      ...AZURE_SERVICES_ORDER,
      ...CYBER_SERVICES_ORDER,
      ...NCC_BAUSTEINE_ORDER,
    ]);
    const merged = [
      ...catalogProducts,
      ...CYBER_DEFENSE_PRODUCTS,
      ...waasCatalogProducts,
    ];
    setCatalog(merged.filter((product) => allowed.has(product.id)));
    setLoadError(null);
  }, []);

  const areaProducts = useMemo(
    () => filterProducts(catalog, { query, line }),
    [catalog, query, line],
  );

  const waasByUnter = useMemo(() => {
    const groups: Record<WaasUnterkategorie, CatalogProduct[]> = {
      services: [],
      lizenzen: [],
      addons: [],
    };
    for (const product of areaProducts) {
      const unter = resolveWaasUnterkategorie(product.id);
      if (unter) groups[unter].push(product);
    }
    const serviceOrder = new Map(
      WAAS_SERVICES_ORDER.map((id, index) => [id, index]),
    );
    groups.services.sort(
      (a, b) =>
        (serviceOrder.get(a.id) ?? 999) - (serviceOrder.get(b.id) ?? 999),
    );
    const addonOrder = new Map(
      WAAS_ADDONS_ORDER.map((id, index) => [id, index]),
    );
    groups.addons.sort(
      (a, b) => (addonOrder.get(a.id) ?? 999) - (addonOrder.get(b.id) ?? 999),
    );
    return groups;
  }, [areaProducts]);

  const lizenzenByModus = useMemo(() => {
    const byId = new Map(areaProducts.map((p) => [p.id, p]));
    const pick = (order: string[]) =>
      order
        .map((id) => byId.get(id))
        .filter((p): p is CatalogProduct => Boolean(p));
    return {
      profit: pick(WAAS_LIZENZEN_PROFIT_ORDER),
      npo: pick(WAAS_LIZENZEN_NPO_ORDER),
    } satisfies Record<LizenzModus, CatalogProduct[]>;
  }, [areaProducts]);

  const azureServices = useMemo(() => {
    const byId = new Map(areaProducts.map((p) => [p.id, p]));
    return AZURE_SERVICES_ORDER.map((id) => byId.get(id)).filter(
      (p): p is CatalogProduct => Boolean(p),
    );
  }, [areaProducts]);

  const cyberServices = useMemo(() => {
    const byId = new Map(areaProducts.map((p) => [p.id, p]));
    return CYBER_SERVICES_ORDER.map((id) => byId.get(id)).filter(
      (p): p is CatalogProduct => Boolean(p),
    );
  }, [areaProducts]);

  const nccBausteine = useMemo(() => {
    const byId = new Map(areaProducts.map((p) => [p.id, p]));
    return NCC_BAUSTEINE_ORDER.map((id) => byId.get(id)).filter(
      (p): p is CatalogProduct => Boolean(p),
    );
  }, [areaProducts]);

  function toggleWaas(unter: WaasUnterkategorie) {
    setOpenWaas((prev) => ({ ...prev, [unter]: !prev[unter] }));
  }

  function toggleAzure(unter: AzureUnterkategorie) {
    setOpenAzure((prev) => ({ ...prev, [unter]: !prev[unter] }));
  }

  function toggleCyber(unter: CyberUnterkategorie) {
    setOpenCyber((prev) => ({ ...prev, [unter]: !prev[unter] }));
  }

  function toggleNcc(modus: NccIncidentModus) {
    setOpenNcc((prev) => ({ ...prev, [modus]: !prev[modus] }));
  }

  function toggleLizenz(modus: LizenzModus) {
    setOpenLizenz((prev) => ({ ...prev, [modus]: !prev[modus] }));
  }

  function untergruppeOpenMap(scope: string): Record<string, boolean> {
    return openUntergruppe[scope] ?? {};
  }

  function toggleUntergruppe(scope: string, id: string) {
    setOpenUntergruppe((prev) => {
      const current = prev[scope] ?? {};
      return {
        ...prev,
        [scope]: { ...current, [id]: !current[id] },
      };
    });
  }

  function selectProduct(
    product: CatalogProduct,
    button: HTMLButtonElement | null,
    priceMode: "list" | "npo" = "list",
  ) {
    lastCardRef.current = button;
    setSelected(product);
    setSelectedPriceMode(priceMode);
  }

  return (
    <div className="px-8 py-8">
      <h1 className="text-title text-ink">Produkte</h1>

      <div className="mt-6 max-w-xl">
        <SearchField
          id="product-search"
          label="Suche"
          placeholder="Produkt suchen"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="mt-6">
        <Tabs
          value={line}
          onValueChange={(value) => setLine(value as ProductKategorie)}
        >
          <TabsList>
            {PRODUCT_KATEGORIE_TABS.map((tab) => (
              <TabsTrigger key={tab} value={tab}>
                {PRODUCT_KATEGORIE_LABELS[tab]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {loadError ? (
        <p className="mt-6 text-body text-status-danger">{loadError}</p>
      ) : null}

      {line === "waas" ? (
        <div className="mt-6 flex flex-col gap-3">
          {WAAS_UNTERKATEGORIE_TABS.map((unter) => {
            const open = openWaas[unter];
            const items = waasByUnter[unter];
            const count =
              unter === "lizenzen"
                ? lizenzenByModus.profit.length + lizenzenByModus.npo.length
                : items.length;
            const panelId = `waas-panel-${unter}`;
            return (
              <section
                key={unter}
                className="rounded-md border border-line bg-surface"
              >
                <h2>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggleWaas(unter)}
                    className="flex min-control w-full items-center justify-between gap-3 px-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
                  >
                    <span className="text-h2 text-ink">
                      {WAAS_UNTERKATEGORIE_LABELS[unter]}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="text-caption text-ink-muted">
                        {count} Produkte
                      </span>
                      <ChevronDown
                        strokeWidth={ICON_STROKE}
                        className={cn(
                          "size-5 shrink-0 text-ink-muted transition-transform duration-[var(--segmented-motion)] motion-reduce:transition-none",
                          open && "rotate-180",
                        )}
                        aria-hidden
                      />
                    </span>
                  </button>
                </h2>
                {open ? (
                  <div id={panelId} className="border-t border-line px-4 pb-4 pt-3">
                    {unter === "lizenzen" ? (
                      <div className="flex flex-col gap-2">
                        {LIZENZ_MODUS_TABS.map((modus) => {
                          const lizenzOpen = openLizenz[modus];
                          const lizenzItems = lizenzenByModus[modus];
                          const lizenzPanelId = `waas-lizenzen-${modus}`;
                          return (
                            <section
                              key={modus}
                              className="rounded-md border border-line bg-surface-muted/40"
                            >
                              <h3>
                                <button
                                  type="button"
                                  aria-expanded={lizenzOpen}
                                  aria-controls={lizenzPanelId}
                                  onClick={() => toggleLizenz(modus)}
                                  className="flex min-control w-full items-center justify-between gap-3 px-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
                                >
                                  <span className="text-body font-medium text-ink">
                                    {LIZENZ_MODUS_LABELS[modus]}
                                  </span>
                                  <span className="flex items-center gap-3">
                                    <span className="text-caption text-ink-muted">
                                      {lizenzItems.length} Produkte
                                    </span>
                                    <ChevronDown
                                      strokeWidth={ICON_STROKE}
                                      className={cn(
                                        "size-5 shrink-0 text-ink-muted transition-transform duration-[var(--segmented-motion)] motion-reduce:transition-none",
                                        lizenzOpen && "rotate-180",
                                      )}
                                      aria-hidden
                                    />
                                  </span>
                                </button>
                              </h3>
                              {lizenzOpen ? (
                                <div
                                  id={lizenzPanelId}
                                  className="border-t border-line px-3 pb-3 pt-3"
                                >
                                  <UntergruppeSections
                                    products={lizenzItems}
                                    defs={LIZENZ_UNTERGRUPPEN}
                                    resolve={resolveLizenzUntergruppe}
                                    idPrefix={`waas-lizenzen-${modus}`}
                                    openMap={untergruppeOpenMap(
                                      `lizenzen-${modus}`,
                                    )}
                                    onToggle={(id) =>
                                      toggleUntergruppe(
                                        `lizenzen-${modus}`,
                                        id,
                                      )
                                    }
                                    cardRefs={cardRefs}
                                    onSelect={selectProduct}
                                    priceMode={
                                      modus === "npo" ? "npo" : "list"
                                    }
                                  />
                                </div>
                              ) : null}
                            </section>
                          );
                        })}
                      </div>
                    ) : (
                      <UntergruppeSections
                        products={items}
                        defs={
                          unter === "addons"
                            ? ADDON_UNTERGRUPPEN
                            : SERVICE_UNTERGRUPPEN
                        }
                        resolve={
                          unter === "addons"
                            ? resolveAddonUntergruppe
                            : resolveServiceUntergruppe
                        }
                        idPrefix={`waas-${unter}`}
                        openMap={untergruppeOpenMap(unter)}
                        onToggle={(id) => toggleUntergruppe(unter, id)}
                        cardRefs={cardRefs}
                        onSelect={selectProduct}
                      />
                    )}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : line === "azure" ? (
        <div className="mt-6 flex flex-col gap-3">
          {AZURE_UNTERKATEGORIE_TABS.map((unter) => {
            const open = openAzure[unter];
            const panelId = `azure-${unter}-panel`;
            return (
              <section
                key={unter}
                className="overflow-hidden rounded-md border border-line bg-surface"
              >
                <h2 className="m-0">
                  <button
                    type="button"
                    id={`azure-${unter}-trigger`}
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggleAzure(unter)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    <span className="text-label text-ink">
                      {AZURE_UNTERKATEGORIE_LABELS[unter]}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-caption text-ink-muted tabular-nums">
                        {azureServices.length}
                      </span>
                      <ChevronDown
                        className={`size-4 shrink-0 text-ink-muted transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                        strokeWidth={ICON_STROKE}
                        aria-hidden
                      />
                    </span>
                  </button>
                </h2>
                {open ? (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={`azure-${unter}-trigger`}
                    className="border-t border-line px-4 pb-4 pt-3"
                  >
                    <UntergruppeSections
                      products={azureServices}
                      defs={AZURE_SERVICE_UNTERGRUPPEN}
                      resolve={resolveAzureServiceUntergruppe}
                      idPrefix={`azure-${unter}`}
                      openMap={untergruppeOpenMap(`azure-${unter}`)}
                      onToggle={(id) => toggleUntergruppe(`azure-${unter}`, id)}
                      cardRefs={cardRefs}
                      onSelect={selectProduct}
                    />
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : line === "cybersecurity" ? (
        <div className="mt-6 flex flex-col gap-3">
          {CYBER_UNTERKATEGORIE_TABS.map((unter) => {
            const open = openCyber[unter];
            const panelId = `cyber-${unter}-panel`;
            return (
              <section
                key={unter}
                className="overflow-hidden rounded-md border border-line bg-surface"
              >
                <h2 className="m-0">
                  <button
                    type="button"
                    id={`cyber-${unter}-trigger`}
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggleCyber(unter)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    <span className="text-label text-ink">
                      {CYBER_UNTERKATEGORIE_LABELS[unter]}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-caption text-ink-muted tabular-nums">
                        {cyberServices.length}
                      </span>
                      <ChevronDown
                        className={`size-4 shrink-0 text-ink-muted transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                        strokeWidth={ICON_STROKE}
                        aria-hidden
                      />
                    </span>
                  </button>
                </h2>
                {open ? (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={`cyber-${unter}-trigger`}
                    className="border-t border-line px-4 pb-4 pt-3"
                  >
                    <UntergruppeSections
                      products={cyberServices}
                      defs={CYBER_SERVICE_UNTERGRUPPEN}
                      resolve={resolveCyberServiceUntergruppe}
                      idPrefix={`cyber-${unter}`}
                      openMap={untergruppeOpenMap(`cyber-${unter}`)}
                      onToggle={(id) => toggleUntergruppe(`cyber-${unter}`, id)}
                      cardRefs={cardRefs}
                      onSelect={selectProduct}
                    />
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : line === "ncc" ? (
        <div className="mt-6 flex flex-col gap-3">
          {NCC_INCIDENT_MODUS_TABS.map((modus) => {
            const open = openNcc[modus];
            const panelId = `ncc-${modus}-panel`;
            const priceMode = modus === "ohne" ? "npo" : "list";
            return (
              <section
                key={modus}
                className="overflow-hidden rounded-md border border-line bg-surface"
              >
                <h2 className="m-0">
                  <button
                    type="button"
                    id={`ncc-${modus}-trigger`}
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggleNcc(modus)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    <span className="text-label text-ink">
                      {NCC_INCIDENT_MODUS_LABELS[modus]}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-caption text-ink-muted tabular-nums">
                        {nccBausteine.length}
                      </span>
                      <ChevronDown
                        className={`size-4 shrink-0 text-ink-muted transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                        strokeWidth={ICON_STROKE}
                        aria-hidden
                      />
                    </span>
                  </button>
                </h2>
                {open ? (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={`ncc-${modus}-trigger`}
                    className="border-t border-line px-4 pb-4 pt-3"
                  >
                    <ProductGrid
                      products={nccBausteine}
                      cardRefs={cardRefs}
                      onSelect={(product, button) =>
                        selectProduct(product, button, priceMode)
                      }
                      priceMode={priceMode}
                      emptyPriceLabel={
                        modus === "ohne" ? "Nicht verfügbar" : "Preis offen"
                      }
                    />
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="mt-6">
          <p className="mb-4 text-caption text-ink-muted">
            {areaProducts.length} Produkte
            {areaProducts.length === 0
              ? ` · Liste für «${PRODUCT_KATEGORIE_LABELS[line]}» noch offen`
              : ""}
          </p>
          <ProductGrid
            products={areaProducts}
            cardRefs={cardRefs}
            onSelect={selectProduct}
          />
        </div>
      )}

      <SidePanel
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
            setSelectedPriceMode("list");
            queueMicrotask(() => lastCardRef.current?.focus());
          }
        }}
        title={selected?.name ?? "Produkt"}
        description={
          selected
            ? (() => {
                const k = resolveProductKategorie(selected.id);
                if (k === "waas") {
                  const unter = resolveWaasUnterkategorie(selected.id);
                  if (unter) {
                    return `${PRODUCT_KATEGORIE_LABELS[k]} · ${WAAS_UNTERKATEGORIE_LABELS[unter]}`;
                  }
                }
                if (k === "azure") {
                  return `${PRODUCT_KATEGORIE_LABELS[k]} · ${AZURE_UNTERKATEGORIE_LABELS.services}`;
                }
                if (k === "cybersecurity") {
                  return `${PRODUCT_KATEGORIE_LABELS[k]} · ${CYBER_UNTERKATEGORIE_LABELS.services}`;
                }
                if (k === "ncc") {
                  return `${PRODUCT_KATEGORIE_LABELS[k]} · ${
                    selectedPriceMode === "npo"
                      ? NCC_INCIDENT_MODUS_LABELS.ohne
                      : NCC_INCIDENT_MODUS_LABELS.mit
                  }`;
                }
                return k
                  ? PRODUCT_KATEGORIE_LABELS[k]
                  : SEKTOR_LABELS[selected.sektor];
              })()
            : undefined
        }
      >
        {selected ? (
          <div className="flex flex-col gap-6">
            <div className="flex size-12 items-center justify-center overflow-hidden rounded-sm bg-surface-muted text-ink [&_img]:max-h-10 [&_img]:max-w-10 [&_img]:object-contain [&_svg]:size-6">
              {productIcon(selected.id, resolveProductKategorie(selected.id))}
            </div>
            <p className="text-body text-ink-muted">
              {selected.hinweis || "Kein Hinweis in der Quelle."}
            </p>
            <div>
              <p className="text-caption text-ink-muted">Preis</p>
              <p className="text-figure text-ink tabular-nums">
                {(() => {
                  const panelPrice =
                    selectedPriceMode === "npo"
                      ? selected.priceNpo
                      : selected.preisOffen
                        ? null
                        : selected.price;
                  if (panelPrice == null) {
                    return selectedPriceMode === "npo" &&
                      resolveProductKategorie(selected.id) === "ncc"
                      ? "Nicht verfügbar"
                      : "Preis offen";
                  }
                  return (
                    <>
                      {formatChf(panelPrice)}{" "}
                      <span className="text-caption font-medium text-ink-muted">
                        {selected.unitLabel?.toLowerCase().includes("pauschal")
                          ? "Pauschal / Monat"
                          : selected.unitLabel === "-"
                            ? ""
                            : selected.unitLabel || "Pro Einheit / Monat"}
                      </span>
                    </>
                  );
                })()}
              </p>
            </div>
            <div>
              <p className="text-caption text-ink-muted">Bereich</p>
              <p className="text-body text-ink">
                {(() => {
                  const k = resolveProductKategorie(selected.id);
                  const unter = resolveWaasUnterkategorie(selected.id);
                  if (k === "waas" && unter) {
                    return `${PRODUCT_KATEGORIE_LABELS[k]} · ${WAAS_UNTERKATEGORIE_LABELS[unter]}`;
                  }
                  if (k === "ncc") {
                    return `${PRODUCT_KATEGORIE_LABELS[k]} · ${
                      selectedPriceMode === "npo"
                        ? NCC_INCIDENT_MODUS_LABELS.ohne
                        : NCC_INCIDENT_MODUS_LABELS.mit
                    }`;
                  }
                  return k
                    ? PRODUCT_KATEGORIE_LABELS[k]
                    : "Noch nicht zugeordnet";
                })()}
              </p>
            </div>
            <div>
              <p className="text-caption text-ink-muted">
                In der Kalkulation
              </p>
              <ul className="mt-2 list-disc pl-5 text-body text-ink">
                {selected.relatedSteps.map((nummer) => {
                  const step = getStep(nummer);
                  return (
                    <li key={nummer}>
                      Schritt {nummer}
                      {step ? `: ${step.label}` : ""}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        ) : null}
      </SidePanel>
    </div>
  );
}
