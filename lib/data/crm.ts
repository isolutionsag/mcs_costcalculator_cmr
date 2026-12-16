/**
 * Environment-ID der CRM-Organisation isolutions AG
 * (https://isolutions.crm4.dynamics.com, Unique Name isolutionsch2).
 * account und opportunity sind mit diesem Wert gebunden.
 */
export const CRM_DATAVERSE_ENVIRONMENT_ID = "bcfa2e50-1851-4f83-b619-ffb9f6f13032";

/**
 * account und opportunity liegen auf https://isolutions.api.crm4.dynamics.com.
 */
import { readsCrm, searchCustomers, type CrmCustomer } from "@/lib/data/repository";

export type { CrmCustomer };

export interface CrmOpportunity {
  id: string;
  name: string;
  customer: string;
  accountId: string | null;
}

/** Liegt nur im Browser, nicht im CRM. Damit lässt sich der Ablauf ohne Kundendaten prüfen. */
export const LOKALE_TEST_OPPORTUNITY: CrmOpportunity = {
  id: "presales-test",
  name: "Presales Test",
  customer: "Testfirma Presales",
  accountId: null,
};

export class CrmNotConnectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CrmNotConnectedError";
  }
}

export async function listAccounts(query = ""): Promise<CrmCustomer[]> {
  return searchCustomers(query);
}

function failureText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  try {
    return JSON.stringify(error);
  } catch {
    return "Die Opportunities konnten nicht gelesen werden.";
  }
}

/** Offene Opportunities. Ohne CRM nur der lokale Testfall. */
export async function listOpportunities(): Promise<CrmOpportunity[]> {
  if (!readsCrm()) return [LOKALE_TEST_OPPORTUNITY];
  const { default: OpportunitiesService } = await import(
    "../../generated/services/OpportunitiesService"
  );
  const result = await OpportunitiesService.ListRecords({
    $select: "opportunityid,name,parentaccountidname,_parentaccountid_value,statecode",
    $filter: "statecode eq 0",
    $orderby: "name asc",
    $top: 50,
  });
  if (!result.success) {
    throw new CrmNotConnectedError(failureText(result.error));
  }
  return (result.data?.value ?? [])
    .filter((row) => row.opportunityid && row.name?.trim())
    .map((row) => ({
      id: row.opportunityid,
      name: row.name.trim(),
      customer: row.parentaccountidname?.trim() || "Ohne Firma",
      accountId: row._parentaccountid_value ?? null,
    }));
}
