import type {
  AvailableServiceFilter,
  ChargeFilters,
  MarketplaceInfo,
  MarketplaceServiceInfo,
  MfaMethod,
  SimpleProductInfo,
  SpecialDealInfo,
} from "./types";

export const MOCK_MARKETPLACE_ID = "mp-demo";

export const MOCK_SESSION_TOKEN = "mock-session";

export const mockMfaMethods: MfaMethod[] = [
  { id: 1, type: "totp", name: "Authenticator", isPrimary: true },
];

export const mockMarketplaces: MarketplaceInfo[] = [
  {
    Id: MOCK_MARKETPLACE_ID,
    Name: "Demo Marketplace",
    ServiceCount: 4,
    PricingMode: "Standard",
  },
];

/** Dieselben Feldnamen wie die Live-API. Enthält einen eindeutigen und mehrdeutige Fälle. */
export const mockServices: MarketplaceServiceInfo[] = [
  {
    ServiceId: "svc-e3",
    DisplayName: "Microsoft 365 E3 (mit Teams)",
    VendorDisplayName: "Microsoft",
    Charges: [
      {
        PriceableItemId: "pi-e3",
        PriceableItem: "Microsoft 365 E3 (mit Teams)",
        PriceableItemType: "License",
        ChargeType: "Recurring",
        Currency: "CHF",
        MaterialNumber: "MAT-E3",
        ProductNumber: "PN-E3",
        PurchasePrice: 30,
        SuggestedRetailPrice: 35.32,
        CustomPrice: 34,
        PreviousCustomPrice: 33,
      },
    ],
  },
  {
    ServiceId: "svc-luware",
    DisplayName: "Luware - Managed Service",
    VendorDisplayName: "Luware",
    Charges: [
      {
        PriceableItemId: "pi-luware-a",
        PriceableItem: "Luware Managed Service A",
        PriceableItemType: "Service",
        ChargeType: "Recurring",
        Currency: "CHF",
        MaterialNumber: "MAT-LUW-A",
        ProductNumber: "PN-LUW-A",
        PurchasePrice: 350,
        SuggestedRetailPrice: 400,
        CustomPrice: 380,
        PreviousCustomPrice: 380,
      },
      {
        PriceableItemId: "pi-luware-b",
        PriceableItem: "Luware Managed Service B",
        PriceableItemType: "Service",
        ChargeType: "Recurring",
        Currency: "CHF",
        MaterialNumber: "MAT-LUW-B",
        ProductNumber: "PN-LUW-B",
        PurchasePrice: 360,
        SuggestedRetailPrice: 420,
        CustomPrice: 400,
        PreviousCustomPrice: 400,
      },
    ],
  },
  {
    ServiceId: "svc-sepp-1",
    DisplayName: "SEPPmail - Managed Service",
    VendorDisplayName: "SEPPmail",
    Charges: [
      {
        PriceableItemId: "pi-sepp-1",
        PriceableItem: "SEPPmail Managed",
        PriceableItemType: "Service",
        ChargeType: "Recurring",
        Currency: "CHF",
        MaterialNumber: "MAT-SEPP-1",
        ProductNumber: "PN-SEPP-1",
        PurchasePrice: 450,
        SuggestedRetailPrice: 500,
        CustomPrice: 480,
        PreviousCustomPrice: 480,
      },
    ],
  },
  {
    ServiceId: "svc-sepp-2",
    DisplayName: "SEPPmail Managed Service",
    VendorDisplayName: "SEPPmail",
    Charges: [
      {
        PriceableItemId: "pi-sepp-2",
        PriceableItem: "SEPPmail Managed 2",
        PriceableItemType: "Service",
        ChargeType: "Recurring",
        Currency: "CHF",
        MaterialNumber: "MAT-SEPP-2",
        ProductNumber: "PN-SEPP-2",
        PurchasePrice: 460,
        SuggestedRetailPrice: 510,
        CustomPrice: 490,
        PreviousCustomPrice: 490,
      },
    ],
  },
];

export function filterServices(
  services: readonly MarketplaceServiceInfo[],
  filters?: ChargeFilters,
): MarketplaceServiceInfo[] {
  if (!filters) return services.map(cloneService);
  const itemIds = new Set(filters.PriceableItemIds ?? []);
  const productNumbers = new Set(filters.ProductNumbers ?? []);
  const serviceIds = new Set(filters.ServiceIds ?? []);
  const hasItem = itemIds.size > 0;
  const hasProduct = productNumbers.size > 0;
  const hasService = serviceIds.size > 0;
  if (!hasItem && !hasProduct && !hasService) return services.map(cloneService);

  const result: MarketplaceServiceInfo[] = [];
  for (const service of services) {
    if (hasService && !serviceIds.has(service.ServiceId)) continue;
    const charges = service.Charges.filter((charge) => {
      if (hasItem && itemIds.has(charge.PriceableItemId)) return true;
      if (hasProduct && productNumbers.has(charge.ProductNumber)) return true;
      return !hasItem && !hasProduct;
    });
    if (charges.length === 0) continue;
    result.push({ ...service, Charges: charges });
  }
  return result;
}

export function mockAvailableServices(
  filters: readonly AvailableServiceFilter[] = [],
): SimpleProductInfo[] {
  const all = mockServices.flatMap((service) =>
    service.Charges.map((charge) => ({
      ProductName: charge.ProductNumber,
      DisplayName: service.DisplayName,
      Description: charge.PriceableItem,
      DependencyInfo: "",
    })),
  );
  if (filters.length === 0) return all;
  return all.filter((item) =>
    filters.some(
      (filter) =>
        (filter.ProductName && filter.ProductName === item.ProductName) ||
        (filter.ServiceId &&
          mockServices.some(
            (service) =>
              service.ServiceId === filter.ServiceId &&
              service.DisplayName === item.DisplayName,
          )),
    ),
  );
}

export function mockSpecialDeal(accountId: string): SpecialDealInfo {
  return {
    AccountId: accountId,
    Name: "Demo Deal",
    Description: "",
  };
}

function cloneService(service: MarketplaceServiceInfo): MarketplaceServiceInfo {
  return { ...service, Charges: service.Charges.map((charge) => ({ ...charge })) };
}
