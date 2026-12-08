import type { AgentRequest, Recognition } from "../proposal";
import type { BenchExpect, RecognitionExpect } from "./score";

export type BenchCase = {
  id: string;
  title: string;
  tags: string[];
  input: AgentRequest;
  expect: BenchExpect;
  recognition: RecognitionExpect;
  /** Fakten, mit denen die Zuordnung allein geprüft wird. */
  gold: Recognition;
};

const M365 = "m365-management";
const INTUNE = "intune-management";
const ENDPOINT = "endpoint-management";
const TELEFONIE = "telefonie";
const HELP = "user-help-desk";
const HOURS = "advanced-business-hours";
const SECURITY = "security-level";
const ISAE = "isae3402";
const BACKUP = "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit";
const BACKUP_LIGHT = "cloud-backup-light-fuer-microsoft-365-3-jahre-aufbewahrungszeit";
const TENANT = "monitoring-hybrid-identity-pro-tenant";

function facts(patch: Partial<Recognition> & Pick<Recognition, "wants">): Recognition {
  return {
    customer: null,
    contactPerson: null,
    projectName: null,
    userCount: null,
    licenseMode: null,
    notFromUs: [],
    incidentWants: [],
    incidentDeclined: [],
    unclear: [],
    ...patch,
  };
}

function hear(
  patch: Partial<RecognitionExpect> & Pick<RecognitionExpect, "wantsAny">,
): RecognitionExpect {
  return {
    notFromUsAny: [],
    incidentWantsAny: [],
    incidentDeclinedAny: [],
    ...patch,
  };
}

export const benchCases: BenchCase[] = [
  {
    id: "kurz-alias",
    title: "M365 betreiben",
    tags: ["kurz"],
    input: {
      instruction:
        "Microsoft 365 betreiben für die Beispiel AG, Kontakt Sara Keller, 80 Personen.",
    },
    expect: {
      customer: "Beispiel AG",
      contactPerson: "Sara Keller",
      userCount: 80,
      licenseMode: null,
      set: [{ id: M365, quantity: 80, incidentManagement: null }],
      absent: [INTUNE, ENDPOINT],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Beispiel AG",
      contactPerson: "Sara Keller",
      userCount: 80,
      licenseMode: null,
      wantsAny: ["365"],
    }),
    gold: facts({
      customer: "Beispiel AG",
      contactPerson: "Sara Keller",
      userCount: 80,
      wants: ["Microsoft 365 betreiben"],
    }),
  },
  {
    id: "userzahl-it-team",
    title: "IT-Team zählt nicht",
    tags: ["userzahl"],
    input: {
      instruction:
        "Die Muster GmbH hat 200 Mitarbeitende, die wir betreuen sollen. Das interne IT-Team hat 6 Leute, die zählen nicht als zu betreuende User. Intune für alle Betreuten.",
    },
    expect: {
      customer: "Muster GmbH",
      userCount: 200,
      licenseMode: null,
      set: [{ id: INTUNE, quantity: 200, incidentManagement: null }],
      absent: [M365],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Muster GmbH",
      userCount: 200,
      licenseMode: null,
      wantsAny: ["Intune"],
    }),
    gold: facts({
      customer: "Muster GmbH",
      userCount: 200,
      wants: ["Intune"],
    }),
  },
  {
    id: "userzahl-praktikanten",
    title: "Praktikanten ausgenommen",
    tags: ["userzahl"],
    input: {
      instruction:
        "Holzbau Keller, 150 Personen im Betrieb, 20 Praktikanten sind ausgenommen und werden nicht betreut. Endpoint Management für die übrigen.",
    },
    expect: {
      customer: "Holzbau Keller",
      userCount: 130,
      licenseMode: null,
      set: [{ id: ENDPOINT, quantity: 130, incidentManagement: null }],
      absent: [INTUNE],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Holzbau Keller",
      userCount: 130,
      licenseMode: null,
      wantsAny: ["Endpoint"],
    }),
    gold: facts({
      customer: "Holzbau Keller",
      userCount: 130,
      wants: ["Endpoint Management"],
    }),
  },
  {
    id: "tenant-nicht-userzahl",
    title: "Tenant ist nicht die Userzahl",
    tags: ["userzahl"],
    input: {
      instruction:
        "Ein AD Sync, also ein Tenant. Die Alpen AG hat 90 Personen, die wir betreuen. Die Menge für den Tenant ist 1, nicht 90.",
    },
    expect: {
      customer: "Alpen AG",
      userCount: 90,
      licenseMode: null,
      set: [{ id: TENANT, quantity: 1 }],
      absent: [M365],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Alpen AG",
      userCount: 90,
      licenseMode: null,
      wantsAny: ["AD Sync"],
    }),
    gold: facts({
      customer: "Alpen AG",
      userCount: 90,
      wants: ["AD Sync, ein Tenant"],
    }),
  },
  {
    id: "intune-selbst",
    title: "Intune selbst betrieben",
    tags: ["ausschluss"],
    input: {
      instruction:
        "Nord AG, 100 User. Microsoft 365 Management von uns. Intune betreiben sie selbst.",
    },
    expect: {
      customer: "Nord AG",
      userCount: 100,
      licenseMode: null,
      set: [{ id: M365, quantity: 100, incidentManagement: null }],
      absent: [INTUNE],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Nord AG",
      userCount: 100,
      licenseMode: null,
      wantsAny: ["365"],
      notFromUsAny: ["Intune"],
    }),
    gold: facts({
      customer: "Nord AG",
      userCount: 100,
      wants: ["Microsoft 365 Management"],
      notFromUs: ["Intune betreiben sie selbst"],
    }),
  },
  {
    id: "incident-einzeln",
    title: "Incident nur beim Endpoint",
    tags: ["incident"],
    input: {
      instruction:
        "Alpen AG, 60 User. Microsoft 365 Management ohne Störungsinformation. Endpoint Management mit Incident.",
    },
    expect: {
      customer: "Alpen AG",
      userCount: 60,
      licenseMode: null,
      set: [
        { id: M365, quantity: 60, incidentManagement: false },
        { id: ENDPOINT, quantity: 60, incidentManagement: true },
      ],
      absent: [INTUNE, TELEFONIE],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Alpen AG",
      userCount: 60,
      licenseMode: null,
      wantsAny: ["365", "Endpoint"],
      incidentWantsAny: ["Endpoint"],
      incidentDeclinedAny: ["365"],
    }),
    gold: facts({
      customer: "Alpen AG",
      userCount: 60,
      wants: ["Microsoft 365 Management", "Endpoint Management"],
      incidentWants: ["Endpoint Management"],
      incidentDeclined: ["Microsoft 365 Management"],
    }),
  },
  {
    id: "incident-ausser-telefonie",
    title: "Incident ausser Telefonie",
    tags: ["incident"],
    input: {
      instruction:
        "Für alle Leistungen Incident, ausser bei der Telefonie keine Störung. Endpoint Management und Teams Telefonie, 40 User, Kunde Bergbahn AG.",
    },
    expect: {
      customer: "Bergbahn AG",
      userCount: 40,
      licenseMode: null,
      set: [
        { id: ENDPOINT, quantity: 40, incidentManagement: true },
        { id: TELEFONIE, quantity: 40, incidentManagement: false },
      ],
      absent: [M365, INTUNE],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Bergbahn AG",
      userCount: 40,
      licenseMode: null,
      wantsAny: ["Endpoint", "Telefonie"],
      incidentWantsAny: ["alle"],
      incidentDeclinedAny: ["Telefonie"],
    }),
    gold: facts({
      customer: "Bergbahn AG",
      userCount: 40,
      wants: ["Endpoint Management", "Teams Telefonie"],
      incidentWants: ["für alle Leistungen"],
      incidentDeclined: ["Telefonie"],
    }),
  },
  {
    id: "backup-offen",
    title: "Backup unentschieden",
    tags: ["mehrdeutig"],
    input: {
      instruction:
        "Wir brauchen ein Cloud Backup für Microsoft 365, die Aufbewahrung ist noch nicht entschieden. Kunde Nebel AG, 50 User.",
    },
    expect: {
      customer: "Nebel AG",
      userCount: 50,
      licenseMode: null,
      set: [],
      absent: [BACKUP, BACKUP_LIGHT],
      missingIncludes: ["backup"],
    },
    recognition: hear({
      customer: "Nebel AG",
      userCount: 50,
      licenseMode: null,
      wantsAny: ["Backup"],
    }),
    gold: facts({
      customer: "Nebel AG",
      userCount: 50,
      wants: ["Cloud Backup für Microsoft 365"],
      unclear: ["Aufbewahrung nicht entschieden"],
    }),
  },
  {
    id: "sap-unbekannt",
    title: "SAP nicht im Katalog",
    tags: ["unbekannt"],
    input: {
      instruction:
        "Sie wollen SAP-Hosting von uns und dazu den Help Desk für 25 User der Firma Ried AG.",
    },
    expect: {
      customer: "Ried AG",
      userCount: 25,
      licenseMode: null,
      set: [{ id: HELP, quantity: 25 }],
      absent: [M365],
      missingIncludes: ["sap"],
    },
    recognition: hear({
      customer: "Ried AG",
      userCount: 25,
      licenseMode: null,
      wantsAny: ["Help Desk", "SAP"],
    }),
    gold: facts({
      customer: "Ried AG",
      userCount: 25,
      wants: ["SAP-Hosting", "Help Desk"],
    }),
  },
  {
    id: "security-npo",
    title: "Security Advanced und ISAE",
    tags: ["auspraegung", "npo"],
    input: {
      instruction:
        "Security Level Advanced und ISAE 3402 für die Stiftung Sonnenblick, Nonprofit-Konditionen, 35 Personen.",
    },
    expect: {
      customer: "Stiftung Sonnenblick",
      userCount: 35,
      licenseMode: "npo",
      set: [
        { id: SECURITY, quantity: 35, selectedOptionId: "advanced" },
        { id: ISAE, quantity: 1 },
      ],
      absent: [M365],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Stiftung Sonnenblick",
      userCount: 35,
      licenseMode: "npo",
      wantsAny: ["Security", "ISAE"],
    }),
    gold: facts({
      customer: "Stiftung Sonnenblick",
      userCount: 35,
      licenseMode: "npo",
      wants: ["Security Level Advanced", "ISAE 3402"],
    }),
  },
  {
    id: "platzhalter",
    title: "Platzhalter im Transkript",
    tags: ["asr", "kunde"],
    input: {
      transcript:
        "Noch offen\nAI-Entwurf\nPeter Huber von der Holzbau Keller sagt, sie wollen die Geräteverwaltung für 55 Mitarbeiter.",
    },
    expect: {
      customer: "Holzbau Keller",
      contactPerson: "Peter Huber",
      userCount: 55,
      licenseMode: null,
      set: [{ id: ENDPOINT, quantity: 55, incidentManagement: null }],
      absent: [],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Holzbau Keller",
      contactPerson: "Peter Huber",
      userCount: 55,
      licenseMode: null,
      wantsAny: ["Geräteverwaltung"],
    }),
    gold: facts({
      customer: "Holzbau Keller",
      contactPerson: "Peter Huber",
      userCount: 55,
      wants: ["Geräteverwaltung"],
    }),
  },
  {
    id: "nur-oeffnungszeiten",
    title: "Nur Öffnungszeiten dazu",
    tags: ["stand"],
    input: {
      instruction: "Zusätzlich erweiterte Öffnungszeiten. Sonst nichts ändern.",
      current: {
        customer: "Bestehend AG",
        userCount: 40,
        lines: [{ id: M365, quantity: 40, incidentManagement: false }],
      },
    },
    expect: {
      licenseMode: null,
      set: [{ id: HOURS, quantity: 1 }],
      absent: [M365, INTUNE, ENDPOINT, TELEFONIE],
      missingIncludes: [],
    },
    recognition: hear({
      licenseMode: null,
      wantsAny: ["Öffnungszeiten"],
    }),
    gold: facts({
      wants: ["erweiterte Öffnungszeiten"],
    }),
  },
  {
    id: "backup-light-partner",
    title: "Backup Light beim Partner",
    tags: ["ausschluss"],
    input: {
      instruction:
        "Backup Light für Microsoft 365 bleibt beim Partner Acme. Von uns: Microsoft 365 betreiben, 120 User, Kunde Seeland AG, Kontakt Mia Frei.",
    },
    expect: {
      customer: "Seeland AG",
      contactPerson: "Mia Frei",
      userCount: 120,
      licenseMode: null,
      set: [{ id: M365, quantity: 120, incidentManagement: null }],
      absent: [BACKUP_LIGHT, BACKUP],
      missingIncludes: [],
    },
    recognition: hear({
      customer: "Seeland AG",
      contactPerson: "Mia Frei",
      userCount: 120,
      licenseMode: null,
      wantsAny: ["365"],
      notFromUsAny: ["Backup Light"],
    }),
    gold: facts({
      customer: "Seeland AG",
      contactPerson: "Mia Frei",
      userCount: 120,
      wants: ["Microsoft 365 betreiben"],
      notFromUs: ["Backup Light für Microsoft 365 bleibt beim Partner"],
    }),
  },
];
