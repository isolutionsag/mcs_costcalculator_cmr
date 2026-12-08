import type { Baustein, BausteinAuspraegung } from "./types";

/**
 * Marketplace-Varianten, die eine Katalogzeile nicht als einzelner Preis
 * abbilden kann. Der Listenpreis der Zeile bleibt die Standardvariante.
 */

type Booking = NonNullable<BausteinAuspraegung["bookingPrices"]>;

function booking(
  voraus: number,
  verpflichtung: number,
  monatlich: number,
): Booking {
  return {
    kommerziell: {
      jaehrlichVorauszahlung: voraus,
      jaehrlichVerpflichtung: verpflichtung,
      monatlichVerpflichtung: monatlich,
    },
    npo: null,
  };
}

function staffel(
  rows: Array<[string, string, number]>,
): BausteinAuspraegung[] {
  return rows.map(([id, name, price]) => ({ id, name, price }));
}

const LUWARE_TIERS: Array<[string, string]> = [
  ["1-9", "1–9"],
  ["10-24", "10–24"],
  ["25-49", "25–49"],
  ["50-100", "50–100"],
];

function luwareStaffel(prices: number[]): BausteinAuspraegung[] {
  return staffel(
    LUWARE_TIERS.map(([id, label], index) => [
      id,
      `${label} User`,
      prices[index],
    ]),
  );
}

const OPTIONS: Record<
  string,
  { defaultOptionId: string; auspraegungen: BausteinAuspraegung[] }
> = {
  "microsoft-copilot-for-microsoft-365": {
    defaultOptionId: "business-premium",
    auspraegungen: [
      {
        id: "business-premium",
        name: "Business Premium with Copilot",
        price: 25.92,
        bookingPrices: booking(25.92, 27.22, 31.1),
      },
      {
        id: "business-standard",
        name: "Business Standard with Copilot",
        price: 19.03,
        bookingPrices: booking(19.03, 19.98, 22.84),
      },
      {
        id: "business-basic",
        name: "Business Basic and Copilot Business",
        price: 22.68,
        bookingPrices: booking(22.68, 23.81, 27.22),
      },
      {
        id: "copilot-studio",
        name: "Copilot Studio",
        price: 162,
        bookingPrices: booking(162, 170.1, 194.4),
      },
    ],
  },
  "avepoint-fly-server-user-based-prepaid-monthly-price-yearly-upfront-payment":
    {
      defaultOptionId: "tenant-to-tenant",
      auspraegungen: [
        {
          id: "tenant-to-tenant",
          name: "FLY SaaS Tenant to Tenant, pro User",
          price: 1.87,
        },
        {
          id: "fly-saas",
          name: "Fly SaaS Global Object Migration, pro Objekt",
          price: 0.6,
        },
        {
          id: "fly-server",
          name: "Fly Server Global Object Migration, pro Objekt",
          price: 0.58,
        },
      ],
    },
  "luware-advanced-routing": {
    defaultOptionId: "1-9",
    auspraegungen: luwareStaffel([98, 92, 77, 67]),
  },
  "luware-enterprise-routing": {
    defaultOptionId: "1-9",
    auspraegungen: luwareStaffel([195, 185, 154, 134]),
  },
  "luware-contact-center-voice": {
    defaultOptionId: "1-9",
    auspraegungen: luwareStaffel([110, 99, 88, 83]),
  },
  "luware-contact-center-omnichannel": {
    defaultOptionId: "1-9",
    auspraegungen: luwareStaffel([136, 120, 104, 97]),
  },
  "luware-contact-center-omnichannel-addon-only-with-contact-center-voice": {
    defaultOptionId: "1-9",
    auspraegungen: luwareStaffel([26, 21, 16, 14]),
  },
  "luware-attendant-console": {
    defaultOptionId: "1-9",
    auspraegungen: luwareStaffel([119, 108, 96, 90]),
  },
  "luware-interact": {
    defaultOptionId: "1-9",
    auspraegungen: luwareStaffel([45, 36, 27, 23]),
  },
};

export function applyMarketplaceOptions(baustein: Baustein): Baustein {
  const spec = OPTIONS[baustein.id];
  if (!spec) return baustein;
  return {
    ...baustein,
    typ: "auswahl",
    auspraegungen: spec.auspraegungen,
    defaultOptionId: spec.defaultOptionId,
    preisOffen: false,
  };
}
