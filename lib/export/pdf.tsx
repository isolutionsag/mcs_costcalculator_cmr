import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import type { ExportModel } from "./model";
import { formatMoneyAmount } from "./format-money";
import { formatChf } from "@/lib/format";

const INK = "#002131";
const LINE = "#e3e9ee";
const MUTED = "#5A6B75";

let fontsRegistered = false;

async function ensureFonts(): Promise<void> {
  if (fontsRegistered) return;
  try {
    if (typeof window === "undefined") {
      const path = await import("node:path");
      const regular = path.resolve(
        process.cwd(),
        "public/fonts/Figtree-Regular.ttf",
      );
      Font.register({
        family: "Figtree",
        src: regular,
      });
    } else {
      const base = import.meta.env.BASE_URL ?? "/";
      Font.register({
        family: "Figtree",
        src: `${base}fonts/Figtree-Regular.ttf`,
      });
    }
    fontsRegistered = true;
  } catch (error) {
    console.warn("Figtree konnte nicht geladen werden, Fallback Helvetica.", error);
  }
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 56,
    paddingBottom: 48,
    paddingHorizontal: 40,
    fontFamily: "Figtree",
    fontSize: 10,
    color: INK,
  },
  header: {
    position: "absolute",
    top: 18,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: { width: 100, height: 20 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    fontSize: 8,
    color: MUTED,
    textAlign: "right",
  },
  customer: { fontSize: 16, fontWeight: 700, marginBottom: 2 },
  project: { fontSize: 13, fontWeight: 700, marginBottom: 12 },
  meta: { marginBottom: 3 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 700,
    marginTop: 14,
    marginBottom: 6,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1.5,
    borderBottomColor: LINE,
    paddingBottom: 4,
    marginBottom: 2,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: LINE,
    paddingVertical: 4,
  },
  colName: { width: "28%" },
  colUnit: { width: "18%" },
  colQty: { width: "10%", textAlign: "right" },
  colPrice: { width: "16%", textAlign: "right" },
  colDisc: { width: "12%", textAlign: "right" },
  colTotal: { width: "16%", textAlign: "right" },
  bold: { fontWeight: 700 },
  subtotal: { marginTop: 4, marginBottom: 8, fontWeight: 700 },
  totals: { marginTop: 10 },
  note: { fontSize: 8, color: MUTED, marginTop: 4 },
});

function HeaderBar({ logoSrc }: { logoSrc: string | null }) {
  return (
    <View style={styles.header} fixed>
      {logoSrc ? (
        <Image src={logoSrc} style={styles.logo} />
      ) : (
        <Text style={styles.bold}>isolutions</Text>
      )}
    </View>
  );
}

function PdfDoc({
  model,
  logoSrc,
}: {
  model: ExportModel;
  logoSrc: string | null;
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        <HeaderBar logoSrc={logoSrc} />
        <Text style={styles.customer}>{model.customer}</Text>
        <Text style={styles.project}>{model.projectName}</Text>
        <Text style={styles.meta}>
          Ansprechpartner: {model.contactPerson || "—"}
        </Text>
        <Text style={styles.meta}>Organisation: {model.organizationLabel}</Text>
        <Text style={styles.meta}>Erstellt von: {model.createdBy}</Text>
        <Text style={styles.meta}>Datum: {model.createdAtLabel}</Text>

        {model.sections.map((section) => (
          <View key={section.stepNummer} wrap={false}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.colName, styles.bold]}>Name</Text>
              <Text style={[styles.colUnit, styles.bold]}>Einheit</Text>
              <Text style={[styles.colQty, styles.bold]}>Anzahl</Text>
              <Text style={[styles.colPrice, styles.bold]}>Einzelpreis</Text>
              <Text style={[styles.colDisc, styles.bold]}>Rabatt</Text>
              <Text style={[styles.colTotal, styles.bold]}>Total</Text>
            </View>
            {section.lines.map((line) => (
              <View key={line.bausteinId} style={styles.tableRow} wrap={false}>
                <Text style={styles.colName}>{line.name}</Text>
                <Text style={styles.colUnit}>{line.unitLabel}</Text>
                <Text style={styles.colQty}>{line.quantity}</Text>
                <Text style={styles.colPrice}>
                  {formatMoneyAmount(line.unitPrice)}
                </Text>
                <Text style={styles.colDisc}>
                  {line.discountPercent != null && line.discountPercent > 0
                    ? `${line.discountPercent} %`
                    : "—"}
                </Text>
                <Text style={styles.colTotal}>
                  {formatMoneyAmount(line.total)}
                </Text>
              </View>
            ))}
            <Text style={styles.subtotal}>
              Zwischentotal {formatChf(section.subtotal)}
            </Text>
          </View>
        ))}

        <View style={styles.totals}>
          <Text>Rabatt total {model.formatted.discountTotal}</Text>
          <Text style={styles.bold}>
            Total pro Monat {model.formatted.monthlyTotal}
          </Text>
          {model.hasOneTime ? (
            <Text style={styles.bold}>
              Total einmalig {model.formatted.oneTimeTotal}
            </Text>
          ) : null}
          <Text style={styles.note}>{model.priceNote}</Text>
          <Text style={styles.note}>{model.priceBasisLabel}</Text>
        </View>

        <Text
          style={styles.footer}
          render={({ pageNumber, totalPages }) =>
            `Seite ${pageNumber} von ${totalPages}`
          }
          fixed
        />
      </Page>
    </Document>
  );
}

async function resolveLogoSrc(): Promise<string | null> {
  try {
    if (typeof window === "undefined") {
      const path = await import("node:path");
      const fs = await import("node:fs/promises");
      const file = path.resolve(
        process.cwd(),
        "public/brand/isolutions-logo.png",
      );
      const bytes = await fs.readFile(file);
      return `data:image/png;base64,${bytes.toString("base64")}`;
    }
    const base = import.meta.env.BASE_URL ?? "/";
    return `${base}brand/isolutions-logo.png`;
  } catch {
    return null;
  }
}

export async function buildPdfBlob(model: ExportModel): Promise<Blob> {
  await ensureFonts();
  const logoSrc = await resolveLogoSrc();
  const instance = pdf(<PdfDoc model={model} logoSrc={logoSrc} />);
  return instance.toBlob();
}
