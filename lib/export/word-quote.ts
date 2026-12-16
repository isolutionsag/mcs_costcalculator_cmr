import type { Baustein, BillingMode, Calculation } from "@/lib/data/types";
import { listBausteine } from "@/lib/api";
import { resolveQuantity, roundMoney } from "@/lib/calc";
import { computeLine } from "@/lib/totals";

export const PRICE_BLOCKS = [
  { id: "managed", title: "Managed Services" },
  { id: "professional", title: "Professional Services" },
  { id: "azure", title: "AOaaS Azure" },
  { id: "cyber", title: "Cybersecurity" },
] as const;

export type PriceBlockId = (typeof PRICE_BLOCKS)[number]["id"];

export interface WordPriceLine {
  position: string;
  price: string;
  unit: string;
  amount: string;
  year: string;
  yearAmount: number | null;
}

export interface WordPriceBlock {
  title: string;
  lines: WordPriceLine[];
  total: string;
  totalAmount: number | null;
}

export interface WordPrices {
  licenses: string;
  blocks: WordPriceBlock[];
  total: string;
  totalAmount: number | null;
  createdBy: string;
}

export function priceBlockOf(baustein: Baustein): PriceBlockId | "licenses" {
  if (baustein.product === "Lizenzen" || baustein.bookingPrices) return "licenses";
  if (baustein.sectorId === "cybersecurity") return "cyber";
  if (baustein.sectorId === "aoaas") return "azure";
  if (baustein.id.startsWith("waas-mgmt-svc-") || /stunde/i.test(baustein.unitLabel)) {
    return "professional";
  }
  return "managed";
}

/** Wie in der Vorlage: "/user /month", "/month", "Hour", "/Location / month". */
export function unitPeriod(unitLabel: string, billing: BillingMode): string {
  const unit = unitLabel.trim().toLowerCase();
  if (/stunde/.test(unit)) return "Hour";
  if (billing === "einmalig" || /einmalig/.test(unit)) return "once";
  if (/standort|location/.test(unit)) return "/Location / month";
  if (/user/.test(unit)) return "/user /month";
  if (/tenant/.test(unit)) return "/tenant /month";
  if (/objekt/.test(unit)) return "/object /month";
  if (/paket/.test(unit)) return "/package /month";
  if (/\btb\b/.test(unit)) return "/TB /month";
  if (/\bgb\b/.test(unit)) return "/GB";
  if (/pauschal/.test(unit) || unit === "" || unit === "-") return "/month";
  return "/unit /month";
}

export function formatAmount(value: number): string {
  const negative = value < 0;
  const absolute = Math.abs(roundMoney(value));
  const [whole, fraction = "00"] = absolute.toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  return `${negative ? "-" : ""}${grouped}.${fraction}`;
}

function countsMonthly(baustein: Baustein): boolean {
  if (/stunde/i.test(baustein.unitLabel)) return false;
  if (baustein.billing === "einmalig" || /einmalig/i.test(baustein.unitLabel)) return false;
  return true;
}

function formatQuantity(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(roundMoney(value));
}

export function buildWordPrices(calculation: Calculation): WordPrices {
  const catalog = listBausteine();
  const grouped = new Map<PriceBlockId, WordPriceLine[]>();
  const licenses: string[] = [];

  for (const baustein of catalog) {
    const line = calculation.lines[baustein.id];
    if (!line?.included) continue;
    const slot = priceBlockOf(baustein);
    if (slot === "licenses") {
      licenses.push(baustein.name);
      continue;
    }
    const computed = computeLine(calculation, baustein);
    const quantity = resolveQuantity(baustein, computed.line);
    const open = Boolean(baustein.preisOffen) || computed.unitPrice == null;
    const yearAmount = open
      ? null
      : roundMoney(computed.total * (countsMonthly(baustein) ? 12 : 1));
    const unit = quantity > 0 ? computed.total / quantity : computed.unitPrice;
    const rows = grouped.get(slot) ?? [];
    rows.push({
      position: baustein.name,
      price: open || unit == null ? "TBD" : formatAmount(unit),
      unit: unitPeriod(baustein.unitLabel, baustein.billing),
      amount: formatQuantity(quantity),
      year: yearAmount == null ? "TBD" : formatAmount(yearAmount),
      yearAmount,
    });
    grouped.set(slot, rows);
  }

  const blocks: WordPriceBlock[] = [];
  for (const block of PRICE_BLOCKS) {
    const lines = grouped.get(block.id);
    if (!lines?.length) continue;
    lines.sort((a, b) => a.position.localeCompare(b.position, "en"));
    const amounts = lines.map((line) => line.yearAmount);
    const totalAmount = amounts.every((amount) => amount != null)
      ? roundMoney(amounts.reduce((sum, amount) => sum + (amount ?? 0), 0))
      : null;
    blocks.push({
      title: block.title,
      lines,
      total: totalAmount == null ? "TBD" : formatAmount(totalAmount),
      totalAmount,
    });
  }

  const blockAmounts = blocks.map((block) => block.totalAmount);
  const totalAmount = blockAmounts.every((amount) => amount != null)
    ? roundMoney(blockAmounts.reduce((sum, amount) => sum + (amount ?? 0), 0))
    : null;
  const customer = calculation.customer.trim() || "the customer";
  const terms =
    calculation.licenseMode === "npo" ? "Nonprofit licensing." : "Commercial licensing.";
  const licensesText = licenses.length
    ? `Licenses are provided by isolutions. ${licenses.join(", ")}. ${terms}`
    : `Licenses are provided by ${customer}. ${terms}`;

  return {
    licenses: licensesText,
    blocks,
    total: totalAmount == null ? "TBD" : formatAmount(totalAmount),
    totalAmount,
    createdBy: calculation.createdBy.trim(),
  };
}
