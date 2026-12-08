export interface MfaMethod {
  id: number;
  type: string;
  name: string;
  isPrimary?: boolean;
}

/** Antwort von POST /BeginSessionAuthentication. */
export interface BeginSessionResponse {
  status: "authenticated" | "mfa_required";
  sessionToken?: string;
  mfaMethods?: MfaMethod[];
}

export type AuthErrorCode =
  | "authentication_failed"
  | "mfa_setup_required"
  | "internal_error";

/** Fehlerkörper der Session-Endpunkte. */
export interface AuthErrorBody {
  code: AuthErrorCode | string;
  message?: string;
  referenceId?: string;
}

/** Antwort von POST /GetMarketplaces. */
export interface MarketplaceInfo {
  Id: string;
  Name: string;
  ServiceCount: number;
  PricingMode: string;
}

/** Antwort von POST /GetAvailableServicesForMarketplace. */
export interface SimpleProductInfo {
  ProductName: string;
  DisplayName: string;
  Description: string;
  DependencyInfo: string;
}

/** Eine Preiszeile innerhalb eines Marketplace-Services. */
export interface Charge {
  PriceableItemId: string;
  PriceableItem: string;
  PriceableItemType: string;
  ChargeType: string;
  Currency: string;
  MaterialNumber: string;
  ProductNumber: string;
  PurchasePrice: number | null;
  SuggestedRetailPrice: number | null;
  CustomPrice: number | null;
  PreviousCustomPrice: number | null;
}

/** Service inklusive Charges. */
export interface MarketplaceServiceInfo {
  ServiceId: string;
  DisplayName: string;
  VendorDisplayName: string;
  Charges: Charge[];
}

/**
 * Filter für GetMarketplaceServiceCharges.
 * Ein Objekt, keine Liste. PriceableItemIds beschränkt den Abruf
 * auf Produkte, die in der App schon vorkommen.
 */
export interface ChargeFilters {
  PriceableItemIds?: string[];
  ProductNumbers?: string[];
  ServiceIds?: string[];
}

/** Ein Element der Filter-Liste von GetAvailableServicesForMarketplace. */
export interface AvailableServiceFilter {
  ProductName?: string;
  ServiceId?: string;
}

export interface SpecialDealInfo {
  AccountId: string;
  Name: string;
  Description: string;
}

export type PriceField =
  | "PurchasePrice"
  | "SuggestedRetailPrice"
  | "CustomPrice";

export type LicenseModel = "yearlyPrepaid" | "commitment" | "monthly";

export type CustomerType = "commercial" | "npo";

/** Eine Zeile in data/mapping.json. */
export interface PriceMapping {
  productId: string;
  productNumber?: string;
  priceableItemId?: string;
  priceField: PriceField;
  licenseModel: LicenseModel;
  customerType: CustomerType;
}

export interface StoredPrice {
  productId: string;
  price: number;
  currency: string;
  source: string;
  updatedAt: string;
  licenseModel: LicenseModel;
  customerType: CustomerType;
  priceField: PriceField;
  productNumber?: string;
  priceableItemId?: string;
}

export interface SyncItemRef {
  productId: string;
  licenseModel: LicenseModel;
  customerType: CustomerType;
}

export interface SyncError {
  productId: string | null;
  message: string;
}

export interface SyncResult {
  updated: SyncItemRef[];
  unchanged: SyncItemRef[];
  missing: SyncItemRef[];
  errors: SyncError[];
  runAt: string;
}

export interface ChargeRow {
  ServiceId: string;
  DisplayName: string;
  VendorDisplayName: string;
  PriceableItemId: string;
  PriceableItem: string;
  ChargeType: string;
  Currency: string;
  ProductNumber: string;
  MaterialNumber: string;
  PurchasePrice: number | null;
  SuggestedRetailPrice: number | null;
  CustomPrice: number | null;
}
