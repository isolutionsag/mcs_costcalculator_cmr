import { describe, expect, it } from "vitest";
import {
  applyMinimumFlat,
  applyWaasPackageLines,
  lineConfiguratorExtras,
  lineFullTotal,
  lineGrandTotal,
  lineSavings,
  lineTotal,
  monthlyTotal,
  normalizeDiscount,
  oneTimeTotal,
  resolveUnitPrice,
  sumLineTotals,
} from "./calc";
import { catalogProducts } from "./data/produkte";
import { waasPackages } from "./data/waas-management";
// resolveUnitPrice / sumLineTotals cover pauschal vs pro-einheit

describe("normalizeDiscount", () => {
  it("behandelt leer als 0", () => {
    expect(normalizeDiscount(null)).toBe(0);
    expect(normalizeDiscount(undefined)).toBe(0);
  });
});

describe("lineTotal", () => {
  it("Rabatt 0", () => {
    expect(
      lineTotal({
        unitPrice: 2.5,
        quantity: 120,
        discountPercent: 0,
        included: true,
      }),
    ).toBe(300);
  });

  it("Rabatt 50", () => {
    expect(
      lineTotal({
        unitPrice: 100,
        quantity: 2,
        discountPercent: 50,
        included: true,
      }),
    ).toBe(100);
  });

  it("Rabatt 100", () => {
    expect(
      lineTotal({
        unitPrice: 36.5,
        quantity: 10,
        discountPercent: 100,
        included: true,
      }),
    ).toBe(0);
  });

  it("Nein-Zeile ergibt CHF 0.00", () => {
    expect(
      lineTotal({
        unitPrice: 2.5,
        quantity: 120,
        discountPercent: 10,
        included: false,
      }),
    ).toBe(0);
  });

  it("leerer Rabatt entspricht 0", () => {
    expect(
      lineTotal({
        unitPrice: 10,
        quantity: 3,
        discountPercent: null,
        included: true,
      }),
    ).toBe(30);
  });
});

describe("NPO-Preis", () => {
  it("verwendet priceNpo bei licenseMode npo", () => {
    const price = resolveUnitPrice(
      { price: 36.5, priceNpo: 22.1, pricingModel: "pro-einheit" },
      "npo",
    );
    expect(price).toBe(22.1);
    expect(
      lineTotal({
        unitPrice: price,
        quantity: 10,
        discountPercent: 0,
        included: true,
      }),
    ).toBe(221);
  });
});

describe("leere Auswahl", () => {
  it("Summe ohne Zeilen ist 0", () => {
    expect(sumLineTotals([], "profit")).toBe(0);
  });

  it("nicht included zählt nicht", () => {
    expect(
      sumLineTotals(
        [
          {
            baustein: {
              id: "x",
              sectorId: "waas",
              product: "Lizenzen",
              name: "Test",
              description: "",
              price: 50,
              unitLabel: "pro User",
              billing: "monatlich",
              pricingModel: "pro-einheit",
              maxDiscountPercent: 20,
            },
            line: { included: false, quantity: 5, discountPercent: null },
          },
        ],
        "profit",
      ),
    ).toBe(0);
  });
});

describe("monatlich vs einmalig", () => {
  const monthly = {
    baustein: {
      id: "m",
      sectorId: "waas" as const,
      product: "Services",
      name: "Monat",
      description: "",
      price: 100,
      unitLabel: "pro Monat",
      billing: "monatlich" as const,
      pricingModel: "pro-einheit" as const,
      maxDiscountPercent: 10,
    },
    line: { included: true, quantity: 1, discountPercent: 10 },
  };
  const once = {
    baustein: {
      id: "o",
      sectorId: "cybersecurity" as const,
      product: "Positionen",
      name: "Einmal",
      description: "",
      price: 1000,
      unitLabel: "einmalig",
      billing: "einmalig" as const,
      pricingModel: "pro-einheit" as const,
      maxDiscountPercent: 10,
    },
    line: { included: true, quantity: 1, discountPercent: 0 },
  };

  it("trennt Totale nach Abrechnung", () => {
    const items = [monthly, once];
    expect(monthlyTotal(items)).toBe(90);
    expect(oneTimeTotal(items)).toBe(1000);
  });
});

describe("Max-Rabatt", () => {
  it("begrenzt Rabatt auf maxDiscountPercent", () => {
    expect(normalizeDiscount(50, 20)).toBe(20);
    expect(
      lineTotal({
        unitPrice: 100,
        quantity: 1,
        discountPercent: 50,
        included: true,
        maxDiscountPercent: 20,
      }),
    ).toBe(80);
  });
});

describe("Savings", () => {
  it("zeigt Differenz zwischen Normal- und Rabattpreis", () => {
    const input = {
      unitPrice: 100,
      quantity: 2,
      discountPercent: 25,
      included: true,
    };
    expect(lineFullTotal(input)).toBe(200);
    expect(lineTotal(input)).toBe(150);
    expect(lineSavings(input)).toBe(50);
  });
});

describe("Preismodell Pauschal vs pro Einheit", () => {
  const abh = {
    id: "advanced-business-hours",
    sectorId: "waas" as const,
    product: "Betrieb",
    name: "Advanced Business Hours",
    description: "",
    price: null,
    unitLabel: "pauschal / Monat",
    billing: "monatlich" as const,
    pricingModel: "pauschal" as const,
    flatPrice: 900,
    pricingModelSwitch: false,
    maxDiscountPercent: null,
  };

  it("Pauschal: flatPrice, Anzahl entfällt", () => {
    expect(
      sumLineTotals([
        {
          baustein: abh,
          line: {
            included: true,
            quantity: 150,
            discountPercent: null,
            pricingModel: "pauschal",
          },
        },
      ]),
    ).toBe(900);
    expect(
      resolveUnitPrice(abh, "profit", {
        line: { pricingModel: "pauschal" },
      }),
    ).toBe(900);
  });

  it("Pauschal mit anderer User-Zahl bleibt flat", () => {
    expect(
      sumLineTotals([
        {
          baustein: abh,
          line: {
            included: true,
            quantity: 400,
            discountPercent: null,
            pricingModel: "pauschal",
          },
        },
      ]),
    ).toBe(900);
  });
});

describe("ahead Internet Lizenz", () => {
  const ahead = {
    id: "ahead-internet-lizenz-pro-monat",
    sectorId: "weitere" as const,
    product: "Addons",
    name: "ahead Internet Lizenz (pro Monat)",
    description: "",
    price: 8,
    unitLabel: "pro User / Monat",
    billing: "monatlich" as const,
    pricingModel: "pro-einheit" as const,
    flatPrice: 400,
    minimumQuantity: 50,
    maxDiscountPercent: null,
  };

  it("unter 50 User pauschal 400", () => {
    expect(applyMinimumFlat(ahead, 8, 1)).toEqual({
      unitPrice: 400,
      quantity: 1,
    });
    expect(applyMinimumFlat(ahead, 8, 49)).toEqual({
      unitPrice: 400,
      quantity: 1,
    });
    expect(
      lineGrandTotal({
        baustein: ahead,
        line: { included: true, quantity: 30, discountPercent: null },
      }),
    ).toBe(400);
  });

  it("ab 50 User 8 pro User", () => {
    expect(applyMinimumFlat(ahead, 8, 50)).toEqual({
      unitPrice: 8,
      quantity: 50,
    });
    expect(
      lineGrandTotal({
        baustein: ahead,
        line: { included: true, quantity: 50, discountPercent: null },
      }),
    ).toBe(400);
    expect(
      lineGrandTotal({
        baustein: ahead,
        line: { included: true, quantity: 80, discountPercent: null },
      }),
    ).toBe(640);
  });
});

describe("Incident Management", () => {
  const telefonie = {
    id: "telefonie",
    sectorId: "waas" as const,
    product: "Betrieb",
    name: "Telefonie",
    description: "",
    price: 6.8,
    priceInklIncident: 6.8,
    priceExklIncident: 3.98,
    incidentSwitch: true,
    unitLabel: "pro User",
    billing: "monatlich" as const,
    pricingModel: "pro-einheit" as const,
    maxDiscountPercent: null,
  };

  it("wählt inkl. Incident als Default", () => {
    expect(resolveUnitPrice(telefonie, "profit", { line: { included: true, quantity: 1, discountPercent: null } })).toBe(6.8);
  });

  it("wählt exkl. Incident bei Schalter aus", () => {
    expect(
      resolveUnitPrice(telefonie, "profit", {
        line: {
          included: true,
          quantity: 10,
          discountPercent: null,
          incidentManagement: false,
        },
      }),
    ).toBe(3.98);
    expect(
      lineTotal({
        unitPrice: 3.98,
        quantity: 10,
        discountPercent: 0,
        included: true,
      }),
    ).toBe(39.8);
  });
});

describe("Ausprägungen", () => {
  const uhd = {
    id: "user-help-desk",
    sectorId: "waas" as const,
    product: "Betrieb",
    name: "User Help Desk",
    description: "",
    price: 16.41,
    typ: "auswahl" as const,
    defaultOptionId: "spoc-support",
    auspraegungen: [
      { id: "user-help-desk-option", name: "User Help Desk", price: 16.41 },
      { id: "spoc-support", name: "SPOC Support", price: 0 },
    ],
    unitLabel: "pro User",
    billing: "monatlich" as const,
    pricingModel: "pro-einheit" as const,
    maxDiscountPercent: null,
  };

  it("nimmt Preis der gewählten Ausprägung", () => {
    expect(
      resolveUnitPrice(uhd, "profit", {
        line: {
          included: true,
          quantity: 1,
          discountPercent: null,
          selectedOptionId: "user-help-desk-option",
        },
      }),
    ).toBe(16.41);
    expect(
      resolveUnitPrice(uhd, "profit", {
        line: {
          included: true,
          quantity: 1,
          discountPercent: null,
          selectedOptionId: "spoc-support",
        },
      }),
    ).toBe(0);
  });

  it("Security Advanced = 20% der Kernsumme", () => {
    const security = {
      id: "security-level",
      sectorId: "waas" as const,
      product: "Betrieb",
      name: "Security Level",
      description: "",
      price: 0,
      typ: "auswahl" as const,
      defaultOptionId: "basic",
      auspraegungen: [
        { id: "basic", name: "Basic", price: 0 },
        { id: "advanced", name: "Advanced", price: null },
      ],
      relativePercent: 20,
      relativeBausteinIds: ["m365-management", "intune-management"],
      unitLabel: "pro User",
      billing: "monatlich" as const,
      pricingModel: "pro-einheit" as const,
      maxDiscountPercent: null,
    };
    const related = [
      {
        baustein: {
          id: "m365-management",
          sectorId: "waas" as const,
          product: "Betrieb",
          name: "M365",
          description: "",
          price: 16.68,
          priceInklIncident: 16.68,
          priceExklIncident: 9.77,
          incidentSwitch: true,
          unitLabel: "pro User",
          billing: "monatlich" as const,
          pricingModel: "pro-einheit" as const,
          maxDiscountPercent: null,
        },
        line: {
          included: true,
          quantity: 1,
          discountPercent: null,
          incidentManagement: true,
        },
      },
      {
        baustein: {
          id: "intune-management",
          sectorId: "waas" as const,
          product: "Betrieb",
          name: "Intune",
          description: "",
          price: 11,
          priceInklIncident: 11,
          priceExklIncident: 6.44,
          incidentSwitch: true,
          unitLabel: "pro User",
          billing: "monatlich" as const,
          pricingModel: "pro-einheit" as const,
          maxDiscountPercent: null,
        },
        line: {
          included: true,
          quantity: 1,
          discountPercent: null,
          incidentManagement: true,
        },
      },
    ];
    expect(
      resolveUnitPrice(security, "profit", {
        line: {
          included: true,
          quantity: 1,
          discountPercent: null,
          selectedOptionId: "advanced",
        },
        relatedItems: related,
      }),
    ).toBe(5.54);
  });
});

describe("Kommerziell/NPO und Buchungsart", () => {
  const e3 = catalogProducts.find((p) => p.id === "microsoft-365-e3-mit-teams")!;
  const baustein = {
    id: e3.id,
    sectorId: "waas" as const,
    product: "Lizenzen",
    name: e3.name,
    description: "",
    price: e3.price,
    priceNpo: e3.priceNpo,
    unitLabel: e3.unitLabel,
    billing: "monatlich" as const,
    pricingModel: "pro-einheit" as const,
    maxDiscountPercent: null,
    bookingPrices: e3.bookingPrices,
    defaultBookingType: "jaehrlichVorauszahlung" as const,
  };

  it("wählt kommerziellen Jahres-Vorauszahlungspreis", () => {
    expect(
      resolveUnitPrice(baustein, "profit", {
        line: {
          included: true,
          quantity: 1,
          discountPercent: null,
          bookingType: "jaehrlichVorauszahlung",
        },
      }),
    ).toBe(35.32);
  });

  it("wählt NPO und monatliche Verpflichtung", () => {
    expect(
      resolveUnitPrice(baustein, "npo", {
        line: {
          included: true,
          quantity: 1,
          discountPercent: null,
          bookingType: "monatlichVerpflichtung",
        },
      }),
    ).toBe(10.6);
  });
});

describe("Preis offen", () => {
  it("zählt nicht zur Summe", () => {
    expect(
      lineTotal({
        unitPrice: 0,
        quantity: 10,
        discountPercent: 0,
        included: true,
        preisOffen: true,
      }),
    ).toBe(0);
    expect(
      resolveUnitPrice(
        {
          id: "open-price-item",
          price: null,
          pricingModel: "pro-einheit",
          preisOffen: true,
        },
        "profit",
      ),
    ).toBe(0);
  });
});

describe("SEPPmail.cloud-Konfigurator", () => {
  it("hängt am Lizenz-Add-on; ohne Partnerpreise bleibt die Summe 0", () => {
    const baustein = {
      id: "seppmail-lizenz-pro-user",
      name: "SEPPmail Lizenz pro User",
      description: "",
      sectorId: "cybersecurity" as const,
      product: "Addons",
      price: 0,
      unitLabel: "pro User / Monat",
      billing: "monatlich" as const,
      pricingModel: "pro-einheit" as const,
      maxDiscountPercent: null,
      preisOffen: false,
      serviceConfigurator: "seppmail-cloud" as const,
    };
    const line = {
      included: true,
      quantity: 1,
      discountPercent: null,
      seppmailCloud: {
        modeId: "inline",
        options: {
          "base-service": { included: true, quantity: 10 },
          "sign-encrypt": { included: true, quantity: 5 },
        },
      },
    };
    // Partnerpreise noch offen → Extras 0; Container-Preis 0
    expect(lineConfiguratorExtras(baustein, line)).toBe(0);
    expect(lineGrandTotal({ baustein, line }, "profit")).toBe(0);
  });
});

describe("WaaS-Pakete", () => {
  it("setzt Zusammenstellung mit einem Aufruf", () => {
    const pkg = waasPackages.find((p) => p.id === "pkg-waas-uhd");
    expect(pkg).toBeTruthy();
    const lines = applyWaasPackageLines({}, pkg!, 50);
    expect(lines["m365-management"]?.included).toBe(true);
    expect(lines["user-help-desk"]?.selectedOptionId).toBe(
      "user-help-desk-option",
    );
    expect(lines.telefonie?.included).toBe(false);
    expect(lines["isae3402"]?.included).toBe(false);
  });

  it("WaaS 4 FSI aktiviert Security Advanced und ISAE", () => {
    const pkg = waasPackages.find((p) => p.id === "pkg-waas-fsi");
    const lines = applyWaasPackageLines({}, pkg!, 100);
    expect(lines["security-level"]?.selectedOptionId).toBe("advanced");
    expect(lines["isae3402"]?.included).toBe(true);
  });
});
