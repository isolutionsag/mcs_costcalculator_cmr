/**
 * Nur-lesen auf account und opportunity in der CRM-Umgebung.
 *
 * Die Methoden werden erst verdrahtet, wenn `ms app add data-source` die
 * generierten Services geschrieben hat. Bis dahin ist das ein klarer Fehler,
 * kein Ersatz-Connector.
 */
export class CrmNotConnectedError extends Error {
  constructor() {
    super(
      "CRM-Connector ist nicht verbunden. account und opportunity müssen mit ms app add data-source auf die CRM-Umgebung gelegt werden.",
    );
    this.name = "CrmNotConnectedError";
  }
}

export async function listAccounts(): Promise<never> {
  throw new CrmNotConnectedError();
}

export async function listOpportunities(): Promise<never> {
  throw new CrmNotConnectedError();
}
