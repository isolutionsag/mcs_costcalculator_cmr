/**
 * account ist auf der CRM-Organisation gebunden und wird nur gelesen.
 * opportunity hat die CLI nicht angelegt: die Tabelle ist in dieser Organisation nicht sichtbar.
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
      "opportunity ist nicht verbunden. Die CLI meldet auf org4b5f4d07: EntityMetadata LogicalName='opportunity' does not exist.",
    ),
  );
}
