import type { Baustein, BausteinAuspraegung } from "@/lib/data/types";
import { isDiscountableLicense } from "@/lib/data/lizenz-rabatt";
import { seppmailCloudOptions } from "@/lib/data/seppmail-cloud";
import {
  ARTEN,
  CYBER_DEFENSE_VORAUSSETZUNG,
  EINHEITEN,
  JA_NEIN,
  KUNDENTYPEN,
  SEKTOREN,
  ZAHLUNGSMODELLE,
  type Art,
  type Einheit,
  type JaNein,
  type Kundentyp,
  type Sektor,
  type Zahlungsmodell,
} from "./choices.ts";

export interface ProduktRow {
  Name: string;
  Sektor: Sektor;
  Art: Art;
  Einheit: Einheit;
  Verkaufspreis: number | null;
  "Managed-Service-Preis": null;
  Kundentyp: Kundentyp;
  Zahlungsmodell: Zahlungsmodell;
  Rabattfaehig: JaNein;
  Mindestmenge: number | null;
  Mindestpreis: number | null;
  Voraussetzung: string;
  Aktiv: JaNein;
  Bemerkung: string;
}

export interface ProduktExport {
  rows: ProduktRow[];
  /** Katalog-Id je Zeile, gleiche Reihenfolge wie rows. Varianten: «parent::option». */
  ids: string[];
  warnings: string[];
}

type BookingSide = NonNullable<
  NonNullable<Baustein["bookingPrices"]>["kommerziell"]
>;

const BOOKING_MODELS: Array<[keyof BookingSide, Zahlungsmodell]> = [
  ["jaehrlichVorauszahlung", "Yearly Prepaid"],
  ["jaehrlichVerpflichtung", "Yearly Commitment"],
  ["monatlichVerpflichtung", "Monthly Commitment"],
  ["azureMonatlich", ""],
];

const SKIP_DUPLICATE_IDS = new Set(["advanced-business-hours"]);

/** Intune und Endpoint sind ein Baustein. Die Einzelzeilen legt der Import still. */
const MERGE_MANAGEMENT_IDS = new Set(["intune-management", "endpoint-management"]);

export function money(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function note(...parts: Array<string | null | undefined>): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const text = (part ?? "").replace(/\s+/g, " ").trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
  }
  return out.join(" ");
}

function isHourly(item: Baustein): boolean {
  const unit = `${item.unitLabel} ${item.billing}`.toLowerCase();
  return unit.includes("stunde") || unit.includes("hour");
}

function isEinmalig(item: Baustein): boolean {
  const unit = `${item.unitLabel} ${item.billing}`.toLowerCase();
  return unit.includes("einmalig");
}

function isBasisService(item: Baustein): boolean {
  return (
    item.id.startsWith("aoaas-basis-service") ||
    item.name.toLowerCase().startsWith("aoaas basis service")
  );
}

function isPauschalAddonOrService(item: Baustein): boolean {
  const hay = `${item.id} ${item.name}`.toLowerCase();
  if (hay.includes("managed service") || hay.includes("managed-service")) return true;
  if (hay.includes("pikett")) return true;
  if (
    hay.includes("oeffnungszeiten") ||
    hay.includes("öffnungszeiten") ||
    hay.includes("business hours")
  ) {
    return true;
  }
  if (hay.includes("itsm")) return true;
  return false;
}

export function artOf(item: Baustein): Art {
  if (item.product === "Lizenzen") return "Lizenz";
  if (item.product === "Addons") return "Addon";
  if (item.product === "Betrieb") return "Baustein";
  if (item.product === "Positionen") {
    return item.sectorId === "aoaas" ? "Azure-Position" : "Service";
  }
  if (item.sectorId === "aoaas" || item.product === "Azure Consumption") {
    return "Azure-Position";
  }
  return "Service";
}

function sektorOf(item: Baustein, art: Art): Sektor {
  if (art === "Lizenz") return "Lizenzen";
  if (art === "Baustein") return "WaaS Management";
  if (art === "Azure-Position") return "AOaaS Azure";
  if (item.sectorId === "cybersecurity") return "Cybersecurity";
  return "WaaS";
}

function einheitOf(item: Baustein, art: Art): Einheit | null {
  if (isHourly(item)) return null;
  if (art === "Lizenz") return "pro User und Monat";
  if (art === "Azure-Position") {
    if (isEinmalig(item)) return "einmalig";
    if (item.product === "Azure Consumption") return "pauschal pro Monat";
    if (isBasisService(item)) return "pauschal pro Monat";
    return "pro Instanz und Monat";
  }
  if (isEinmalig(item)) return "einmalig";
  if (
    item.pricingModel === "pauschal" ||
    item.unitLabel.toLowerCase().includes("pauschal") ||
    ((art === "Service" || art === "Addon") && isPauschalAddonOrService(item))
  ) {
    return "pauschal pro Monat";
  }
  return "pro User und Monat";
}

function licenseDiscountable(id: string, name: string): boolean {
  const hay = `${id} ${name}`.toLowerCase();
  if (hay.includes("copilot")) return false;
  if (hay.includes("audio conferencing") || hay.includes("audio-conferencing")) return false;
  if (hay.includes("teams phone") || hay.includes("teams-phone")) return false;
  if (hay.includes("calling plan") || hay.includes("calling-plan")) return false;
  if (
    hay.includes("defender für server") ||
    hay.includes("defender fuer server") ||
    hay.includes("defender fur server") ||
    hay.includes("defender-fuer-server")
  ) {
    return false;
  }
  if (/(^|[^a-z])edu([^a-z]|$)/.test(hay)) return false;
  return isDiscountableLicense(id);
}

function rabatt(art: Art, id: string, name: string): JaNein {
  if (art !== "Lizenz") return "Nein";
  return licenseDiscountable(id, name) ? "Ja" : "Nein";
}

function sellingPrice(item: Baustein, einheit: Einheit): number | null {
  if (item.serviceConfigurator === "seppmail-cloud") return null;
  if (item.minimumQuantity != null) return money(item.price);
  if (einheit === "pauschal pro Monat" && item.flatPrice != null) return money(item.flatPrice);
  if (item.preisOffen && item.price == null) return null;
  return money(item.price);
}

function priceNote(item: Baustein, art: Art, price: number | null): string {
  if (price != null) return "";
  if (item.serviceConfigurator === "seppmail-cloud") {
    return "Partnerpreise der SEPPmail.cloud-Optionen sind in der Quelle leer.";
  }
  if (item.relativePercent != null) {
    return `${item.relativePercent} % der Kernbausteine, kein fester Listenpreis.`;
  }
  if (art === "Azure-Position" || item.preisOffen) return "Preis auf Anfrage";
  return "Kein Listenpreis in der Quelle.";
}

function flatAlternative(item: Baustein, einheit: Einheit, price: number | null): string {
  if (einheit !== "pauschal pro Monat" || item.flatPrice == null || item.price == null) return "";
  if (money(item.price) === price) return "";
  return `Pro User und Monat ${money(item.price)?.toFixed(2)}.`;
}

function blankRow(
  item: Baustein,
  art: Art,
  einheit: Einheit,
  fields: Pick<ProduktRow, "Name" | "Kundentyp" | "Zahlungsmodell" | "Verkaufspreis" | "Mindestmenge" | "Mindestpreis" | "Voraussetzung" | "Bemerkung"> & {
    discountId?: string;
  },
): ProduktRow {
  return {
    Name: fields.Name,
    Sektor: sektorOf(item, art),
    Art: art,
    Einheit: einheit,
    Verkaufspreis: fields.Verkaufspreis,
    "Managed-Service-Preis": null,
    Kundentyp: fields.Kundentyp,
    Zahlungsmodell: fields.Zahlungsmodell,
    Rabattfaehig: rabatt(art, fields.discountId ?? item.id, fields.Name),
    Mindestmenge: fields.Mindestmenge,
    Mindestpreis: fields.Mindestpreis,
    Voraussetzung: fields.Voraussetzung,
    Aktiv: "Ja",
    Bemerkung: fields.Bemerkung,
  };
}

function licenseRows(
  item: Baustein,
  art: Art,
  einheit: Einheit,
  name: string,
  discountId: string,
  booking: Baustein["bookingPrices"],
  price: number | null,
  extraNote: string,
): ProduktRow[] {
  const mindest = item.minimumQuantity != null ? item.minimumQuantity : null;
  const mindestpreis = mindest != null ? money(item.flatPrice) : null;
  const voraussetzung = item.id.startsWith("cyber-defense-") ? CYBER_DEFENSE_VORAUSSETZUNG : "";
  const rows: ProduktRow[] = [];

  const push = (
    kundentyp: Kundentyp,
    modell: Zahlungsmodell,
    verkaufspreis: number | null,
    modellNote: string,
  ) => {
    rows.push(
      blankRow(item, art, einheit, {
        Name: name,
        Kundentyp: kundentyp,
        Zahlungsmodell: modell,
        Verkaufspreis: verkaufspreis,
        Mindestmenge: mindest,
        Mindestpreis: mindestpreis,
        Voraussetzung: voraussetzung,
        Bemerkung: note(
          item.description,
          extraNote,
          modellNote,
          verkaufspreis == null ? "Preis offen" : "",
        ),
        discountId,
      }),
    );
  };

  if (!booking) {
    push("Kommerziell", "", price, "Kein Zahlungsmodell in der Quelle.");
    return rows;
  }

  const sides: Array<[Kundentyp, BookingSide | null]> = [
    ["Kommerziell", booking.kommerziell],
    ["NPO", booking.npo],
  ];
  for (const [kundentyp, side] of sides) {
    if (!side) continue;
    for (const [key, modell] of BOOKING_MODELS) {
      if (!(key in side)) continue;
      const value = side[key];
      push(
        kundentyp,
        modell,
        money(value),
        key === "azureMonatlich" ? "Azure monatlich, kein Eintrag in der Choice Zahlungsmodell." : "",
      );
    }
  }
  return rows;
}

function optionRepeatsParent(item: Baustein, option: BausteinAuspraegung): boolean {
  if (option.name.trim() === item.name.trim() && !option.bookingPrices) {
    return money(option.price) === money(item.price);
  }
  if (option.id !== item.defaultOptionId) return false;
  if (option.bookingPrices) {
    return JSON.stringify(option.bookingPrices) === JSON.stringify(item.bookingPrices ?? null);
  }
  return money(option.price) === money(item.price);
}

function variantItem(item: Baustein, option: BausteinAuspraegung): Baustein {
  return {
    ...item,
    id: `${item.id}::${option.id}`,
    name: `${item.name}: ${option.name}`,
    description: item.description,
    price: option.price,
    bookingPrices: option.bookingPrices ?? null,
    auspraegungen: undefined,
    defaultOptionId: undefined,
    preisOffen: option.price == null,
    flatPrice: null,
    minimumQuantity: null,
    serviceConfigurator: undefined,
  };
}

export function validateProduktRows(rows: readonly ProduktRow[]): void {
  const problems: string[] = [];
  const seen = new Set<string>();
  if (rows.length === 0) problems.push("Keine Produktzeilen.");
  rows.forEach((row, index) => {
    const line = index + 2;
    const name = row.Name.trim();
    if (!name) problems.push(`Zeile ${line}: Name fehlt.`);
    else if (name.length > 200) problems.push(`Zeile ${line}: Name ist länger als 200 Zeichen («${name.slice(0, 40)}…»).`);
    if (!SEKTOREN.includes(row.Sektor)) problems.push(`Zeile ${line}: Sektor «${row.Sektor}» ist kein erlaubter Choice.`);
    if (!ARTEN.includes(row.Art)) problems.push(`Zeile ${line}: Art «${row.Art}» ist kein erlaubter Choice.`);
    if (!EINHEITEN.includes(row.Einheit)) problems.push(`Zeile ${line}: Einheit «${row.Einheit}» ist kein erlaubter Choice.`);
    if (!KUNDENTYPEN.includes(row.Kundentyp)) problems.push(`Zeile ${line}: Kundentyp «${row.Kundentyp}» ist kein erlaubter Choice.`);
    if (row.Zahlungsmodell !== "" && !ZAHLUNGSMODELLE.includes(row.Zahlungsmodell)) {
      problems.push(`Zeile ${line}: Zahlungsmodell «${row.Zahlungsmodell}» ist kein erlaubter Choice.`);
    }
    if (!JA_NEIN.includes(row.Rabattfaehig)) problems.push(`Zeile ${line}: Rabattfaehig «${row.Rabattfaehig}» muss Ja oder Nein sein.`);
    if (!JA_NEIN.includes(row.Aktiv)) problems.push(`Zeile ${line}: Aktiv «${row.Aktiv}» muss Ja oder Nein sein.`);
    if (row["Managed-Service-Preis"] != null) {
      problems.push(`Zeile ${line}: Managed-Service-Preis muss leer sein.`);
    }
    for (const [label, value] of [
      ["Verkaufspreis", row.Verkaufspreis],
      ["Mindestpreis", row.Mindestpreis],
    ] as const) {
      if (value == null) continue;
      if (typeof value !== "number" || !Number.isFinite(value) || money(value) !== value) {
        problems.push(`Zeile ${line}: ${label} muss eine Zahl mit höchstens zwei Nachkommastellen sein.`);
      }
    }
    if (row.Mindestmenge != null && (!Number.isInteger(row.Mindestmenge) || row.Mindestmenge < 0)) {
      problems.push(`Zeile ${line}: Mindestmenge muss eine ganze Zahl ab 0 sein.`);
    }
    const key = `${name}\t${row.Kundentyp}\t${row.Zahlungsmodell}`;
    if (name && seen.has(key)) {
      problems.push(
        `Doppelte Kombination «${name}» / ${row.Kundentyp} / ${row.Zahlungsmodell || "(leer)"}.`,
      );
    }
    seen.add(key);
  });
  if (problems.length > 0) {
    throw new Error(`Import ungültig, Datei wird nicht geschrieben:\n${problems.join("\n")}`);
  }
}

export function buildProduktRows(catalog: readonly Baustein[]): ProduktExport {
  const rows: ProduktRow[] = [];
  const ids: string[] = [];
  const warnings: string[] = [];

  const push = (id: string, row: ProduktRow) => {
    rows.push(row);
    ids.push(id);
  };

  const emitSimple = (item: Baustein, name: string, id: string) => {
    const art = artOf(item);
    const einheit = einheitOf(item, art);
    if (!einheit) {
      warnings.push(
        `«${name}» hat die Einheit «${item.unitLabel || item.billing}». Dafür gibt es keine Choice. Keine Zeile.`,
      );
      return;
    }
    const price = sellingPrice(item, einheit);
    const mindest = item.minimumQuantity != null ? item.minimumQuantity : null;
    push(
      id,
      blankRow(item, art, einheit, {
        Name: name,
        Kundentyp: "Beide",
        Zahlungsmodell: "",
        Verkaufspreis: price,
        Mindestmenge: mindest,
        Mindestpreis: mindest != null ? money(item.flatPrice) : null,
        Voraussetzung: item.id.startsWith("cyber-defense-") ? CYBER_DEFENSE_VORAUSSETZUNG : "",
        Bemerkung: note(
          item.description,
          priceNote(item, art, price),
          flatAlternative(item, einheit, price),
          mindest != null && item.flatPrice != null
            ? `Unter ${mindest} Einheiten gilt der Mindestpreis.`
            : "",
        ),
      }),
    );
  };

  push(
    "intune-endpoint-management",
    blankRow(
      {
        id: "intune-endpoint-management",
        sectorId: "waas",
        product: "Betrieb",
        name: "Intune und Endpoint Management",
        description: "Intune Management und Endpoint Management, Preise addiert.",
        price: 38.59,
        unitLabel: "pro User",
        billing: "monatlich",
        pricingModel: "pro-einheit",
        maxDiscountPercent: null,
      },
      "Baustein",
      "pro User und Monat",
      {
        Name: "Intune und Endpoint Management mit Incident Management",
        Kundentyp: "Beide",
        Zahlungsmodell: "",
        Verkaufspreis: 38.59,
        Mindestmenge: null,
        Mindestpreis: null,
        Voraussetzung: "",
        Bemerkung: "Addiert aus Intune Management 11.00 und Endpoint Management 27.59.",
      },
    ),
  );
  push(
    "intune-endpoint-management",
    blankRow(
      {
        id: "intune-endpoint-management",
        sectorId: "waas",
        product: "Betrieb",
        name: "Intune und Endpoint Management",
        description: "Intune Management und Endpoint Management, Preise addiert.",
        price: 22.59,
        unitLabel: "pro User",
        billing: "monatlich",
        pricingModel: "pro-einheit",
        maxDiscountPercent: null,
      },
      "Baustein",
      "pro User und Monat",
      {
        Name: "Intune und Endpoint Management ohne Incident Management",
        Kundentyp: "Beide",
        Zahlungsmodell: "",
        Verkaufspreis: 22.59,
        Mindestmenge: null,
        Mindestpreis: null,
        Voraussetzung: "",
        Bemerkung: "Addiert aus Intune Management 6.44 und Endpoint Management 16.15.",
      },
    ),
  );

  for (const item of catalog) {
    if (MERGE_MANAGEMENT_IDS.has(item.id)) continue;
    if (isHourly(item)) {
      warnings.push(
        `«${item.name}» hat die Einheit «${item.unitLabel}». Dafür gibt es keine Choice. Keine Zeile.`,
      );
      continue;
    }
    if (item.id === "cyber-defense-ab-800" || /ab\s*800/i.test(item.name)) {
      warnings.push(`«${item.name}» ist ab 800 Mitarbeitenden offen. Keine Zeile.`);
      continue;
    }
    if (SKIP_DUPLICATE_IDS.has(item.id)) {
      warnings.push(
        "«Advanced Business Hours» aus dem Betrieb ist dieselbe Leistung wie der Service im Katalog. Exportiert wird die Service-Zeile (Pauschale).",
      );
      continue;
    }

    const art = artOf(item);
    const einheit = einheitOf(item, art);
    if (!einheit) {
      warnings.push(
        `«${item.name}» hat die Einheit «${item.unitLabel || item.billing}». Dafür gibt es keine Choice. Keine Zeile.`,
      );
      continue;
    }

    if (item.incidentSwitch) {
      const inkl = money(item.priceInklIncident ?? item.price);
      const exkl = money(item.priceExklIncident);
      for (const [suffix, price] of [
        ["mit Incident Management", inkl],
        ["ohne Incident Management", exkl],
      ] as const) {
        push(
          item.id,
          blankRow(item, art, einheit, {
            Name: `${item.name} ${suffix}`,
            Kundentyp: "Beide",
            Zahlungsmodell: "",
            Verkaufspreis: price,
            Mindestmenge: null,
            Mindestpreis: null,
            Voraussetzung: "",
            Bemerkung: note(item.description, price == null ? "Kein Listenpreis in der Quelle." : ""),
          }),
        );
      }
      continue;
    }

    if (art === "Lizenz") {
      const produced = licenseRows(
        item,
        art,
        einheit,
        item.name,
        item.id,
        item.bookingPrices,
        money(item.price),
        "",
      );
      if (produced.length === 0) {
        warnings.push(`«${item.name}» hat keine Buchungspreise. Keine Zeile.`);
      }
      for (const row of produced) push(item.id, row);
    } else if (item.serviceConfigurator === "seppmail-cloud") {
      emitSimple(item, item.name, item.id);
      const open = seppmailCloudOptions.filter((option) => option.price == null);
      const priced = seppmailCloudOptions.filter((option) => option.price != null);
      if (open.length > 0) {
        warnings.push(
          `SEPPmail.cloud: ${open.length} Optionen ohne Partnerpreis, keine eigenen Zeilen (${open.map((option) => option.name).join(", ")}).`,
        );
      }
      for (const option of priced) {
        emitSimple(variantItem(item, option), `${item.name}: ${option.name}`, `${item.id}::${option.id}`);
      }
    } else {
      emitSimple(item, item.name, item.id);
    }

    for (const option of item.auspraegungen ?? []) {
      if (optionRepeatsParent(item, option)) continue;
      const variant = variantItem(item, option);
      const variantName = `${item.name}: ${option.name}`;
      if (art === "Lizenz") {
        const produced = licenseRows(
          variant,
          art,
          einheit,
          variantName,
          item.id,
          option.bookingPrices ?? null,
          money(option.price),
          "",
        );
        for (const row of produced) push(`${item.id}::${option.id}`, row);
      } else {
        emitSimple(variant, variantName, `${item.id}::${option.id}`);
      }
    }
  }

  validateProduktRows(rows);
  return { rows, ids, warnings };
}
