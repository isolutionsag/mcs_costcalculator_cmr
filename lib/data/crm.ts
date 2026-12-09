/**
 * Environment-ID der CRM-Organisation isolutions AG
 * (https://isolutions.crm4.dynamics.com, Unique Name isolutionsch2).
 * account und opportunity sind mit diesem Wert gebunden.
 */
export const CRM_DATAVERSE_ENVIRONMENT_ID = "bcfa2e50-1851-4f83-b619-ffb9f6f13032";

/**
 * account und opportunity liegen auf https://isolutions.api.crm4.dynamics.com.
 */
import { searchCustomers, type CrmCustomer } from "@/lib/data/repository";

export type { CrmCustomer };

export class CrmNotConnectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CrmNotConnectedError";
  }
}

export async function listAccounts(query = ""): Promise<CrmCustomer[]> {
  return searchCustomers(query);
}

export function listOpportunities(): Promise<never> {
  return Promise.reject(
    new CrmNotConnectedError(
      "opportunity ist gebunden, wird von der Kalkulation aber noch nicht gelesen.",
    ),
  );
}
