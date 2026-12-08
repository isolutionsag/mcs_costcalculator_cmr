import { describe, expect, it } from "vitest";
import { applyAgentProposal } from "./apply";
import { createAssistantDraft } from "../assistant";
import {
  applyIncidentFacts,
  ensureWanted,
  excludeNotFromUs,
  keepMentioned,
} from "./validate";
import type { AgentProposal } from "./proposal";

function proposal(patch: Partial<AgentProposal> = {}): AgentProposal {
  return {
    reply: "Gesetzt.",
    customer: null,
    contactPerson: null,
    projectName: null,
    userCount: null,
    licenseMode: null,
    changes: [],
    missing: [],
    ...patch,
  };
}

describe("applyAgentProposal", () => {
  it("setzt eine bekannte Zeile und übernimmt die Userzahl", () => {
    const draft = createAssistantDraft();
    const result = applyAgentProposal(
      draft,
      proposal({
        customer: "Beispiel AG",
        userCount: 120,
        changes: [
          {
            id: "m365-management",
            included: true,
            quantity: null,
            incidentManagement: false,
            selectedOptionId: null,
          },
        ],
      }),
    );

    expect(result.calculation.customer).toBe("Beispiel AG");
    expect(result.calculation.userCount).toBe(120);
    expect(result.calculation.lines["m365-management"]).toMatchObject({
      included: true,
      quantity: 120,
      incidentManagement: false,
    });
    expect(result.changedBausteinIds).toContain("m365-management");
  });

  it("verwirft unbekannte IDs und lässt den Rabatt stehen", () => {
    const draft = createAssistantDraft();
    draft.lines["m365-management"] = {
      included: true,
      quantity: 40,
      discountPercent: 8,
      incidentManagement: true,
    };
    const result = applyAgentProposal(
      draft,
      proposal({
        changes: [
          {
            id: "gibt-es-nicht",
            included: true,
            quantity: 5,
            incidentManagement: null,
            selectedOptionId: null,
          },
          {
            id: "m365-management",
            included: true,
            quantity: 40,
            incidentManagement: true,
            selectedOptionId: null,
          },
        ],
      }),
    );

    expect(result.calculation.lines["gibt-es-nicht"]).toBeUndefined();
    expect(result.calculation.lines["m365-management"]?.discountPercent).toBe(8);
    expect(result.reply).toMatch(/gibt-es-nicht/);
  });

  it("setzt eine Pauschale auf Menge 1 und eine Ausprägung nur wenn sie existiert", () => {
    const draft = createAssistantDraft();
    const result = applyAgentProposal(
      draft,
      proposal({
        changes: [
          {
            id: "advanced-business-hours",
            included: true,
            quantity: null,
            incidentManagement: null,
            selectedOptionId: null,
          },
          {
            id: "security-level",
            included: true,
            quantity: 10,
            incidentManagement: null,
            selectedOptionId: "advanced",
          },
        ],
      }),
    );

    expect(result.calculation.lines["advanced-business-hours"]).toMatchObject({
      included: true,
      quantity: 1,
    });
    expect(result.calculation.lines["security-level"]?.selectedOptionId).toBe(
      "advanced",
    );
  });

  it("korrigiert eine Tenant-Menge, die nur die Userzahl wiederholt", () => {
    const draft = createAssistantDraft();
    const result = applyAgentProposal(
      draft,
      proposal({
        userCount: 450,
        changes: [
          {
            id: "monitoring-hybrid-identity-pro-tenant",
            included: true,
            quantity: 450,
            incidentManagement: true,
            selectedOptionId: "advanced",
          },
        ],
      }),
    );

    expect(result.calculation.lines["monitoring-hybrid-identity-pro-tenant"]).toMatchObject({
      included: true,
      quantity: 1,
      incidentManagement: undefined,
    });
    expect(result.calculation.lines["monitoring-hybrid-identity-pro-tenant"]?.selectedOptionId).toBeUndefined();
    expect(result.reply).toMatch(/Menge auf 1/);
  });

  it("legt keine Zeile an, die nur abgewählt wurde", () => {
    const draft = createAssistantDraft();
    const result = applyAgentProposal(
      draft,
      proposal({
        customer: "Noch offen",
        changes: [
          {
            id: "telefonie",
            included: false,
            quantity: 10,
            incidentManagement: null,
            selectedOptionId: null,
          },
        ],
      }),
    );

    expect(result.calculation.lines.telefonie?.included).not.toBe(true);
    expect(result.calculation.customer).not.toBe("Noch offen");
    expect(result.changedBausteinIds).not.toContain("telefonie");
  });

  it("streicht eine Zeile, die sie nicht von uns wollen", () => {
    const raw = proposal({
      changes: [
        {
          id: "workplace-as-a-service",
          included: true,
          quantity: 1,
          incidentManagement: null,
          selectedOptionId: null,
        },
        {
          id: "intune-management",
          included: true,
          quantity: 80,
          incidentManagement: true,
          selectedOptionId: null,
        },
      ],
    });
    const result = excludeNotFromUs(raw, ["Workplace betreiben sie selbst"]);
    expect(result.proposal.changes.map((change) => change.id)).toEqual([
      "intune-management",
    ]);
  });

  it("behält nur Zeilen, die in den Wünschen vorkommen", () => {
    const raw = proposal({
      changes: [
        {
          id: "itsm-integration-ticketbonding",
          included: true,
          quantity: 1,
          incidentManagement: null,
          selectedOptionId: null,
        },
        {
          id: "intune-management",
          included: true,
          quantity: 80,
          incidentManagement: null,
          selectedOptionId: null,
        },
      ],
    });
    const kept = keepMentioned(raw, ["Intune betreiben", "Störungsinformation"]);
    expect(kept.changes.map((change) => change.id)).toEqual(["intune-management"]);
  });

  it("erkennt Microsoft 365 betreiben als Alias, nicht nur das Kürzel", () => {
    const raw = proposal({
      changes: [
        {
          id: "m365-management",
          included: true,
          quantity: 200,
          incidentManagement: true,
          selectedOptionId: null,
        },
      ],
    });
    const kept = keepMentioned(raw, ["Microsoft 365 betreiben lassen"]);
    expect(kept.changes.map((change) => change.id)).toEqual(["m365-management"]);
  });

  it("lässt eine Zeile stehen, wenn nur die Störung abgelehnt ist", () => {
    const raw = proposal({
      changes: [
        {
          id: "telefonie",
          included: true,
          quantity: 238,
          incidentManagement: true,
          selectedOptionId: null,
        },
        {
          id: "monitoring-hybrid-identity-pro-tenant",
          included: true,
          quantity: 1,
          incidentManagement: null,
          selectedOptionId: null,
        },
      ],
    });
    const result = excludeNotFromUs(raw, [
      "Keine Störungsmeldung für die Telefonie",
      "Beim Sync keine Incident-Pauschale",
    ]);
    expect(result.proposal.changes.map((change) => change.id)).toEqual([
      "telefonie",
      "monitoring-hybrid-identity-pro-tenant",
    ]);
    expect(result.notes).toEqual([]);
  });

  it("setzt Incident nur dort, wo es gesagt wurde", () => {
    const raw = proposal({
      changes: [
        {
          id: "m365-management",
          included: true,
          quantity: 250,
          incidentManagement: true,
          selectedOptionId: null,
        },
        {
          id: "intune-management",
          included: true,
          quantity: 250,
          incidentManagement: true,
          selectedOptionId: null,
        },
      ],
    });
    const scoped = applyIncidentFacts(
      raw,
      ["Störung für Microsoft 365 betreiben"],
      ["Intune ohne Störungsmeldung"],
    );
    expect(
      scoped.changes.find((change) => change.id === "m365-management")
        ?.incidentManagement,
    ).toBe(true);
    expect(
      scoped.changes.find((change) => change.id === "intune-management")
        ?.incidentManagement,
    ).toBe(false);

    const declined = applyIncidentFacts(raw, [], ["Keine Störungsmeldung"]);
    expect(declined.changes.every((change) => change.incidentManagement === false)).toBe(
      true,
    );
  });

  it("setzt Intune trotzdem, wenn nur die Störung abgelehnt ist", () => {
    const raw = proposal({
      changes: [
        {
          id: "m365-management",
          included: true,
          quantity: 314,
          incidentManagement: true,
          selectedOptionId: null,
        },
      ],
    });
    const next = ensureWanted(
      raw,
      ["Intune von euch, ohne Störungsmeldung"],
      ["Keine Störungsmeldung für Intune"],
    );
    expect(next.changes.map((change) => change.id)).toEqual([
      "m365-management",
      "intune-management",
    ]);
  });

  it("hängt Kunde, Aufwand und Enterprise Agreement an keine Zeile", () => {
    const raw = proposal();
    expect(ensureWanted(raw, ["für die Kunde"], []).changes).toEqual([]);
    expect(ensureWanted(raw, ["natürlich Aufwand"], []).changes).toEqual([]);
    expect(ensureWanted(raw, ["mein Enterprise Agreement"], []).changes).toEqual([]);
    expect(ensureWanted(raw, ["Intune betreiben wir selber"], []).changes).toEqual([]);
  });

  it("setzt ADSync und die Stundenzeile nur beim genannten Namen", () => {
    const sync = ensureWanted(proposal(), ["Störungen vom ADSync"], []);
    expect(sync.changes.map((change) => change.id)).toEqual([
      "monitoring-hybrid-identity-pro-tenant",
    ]);
    const hours = ensureWanted(proposal(), ["nach Aufwand"], []);
    expect(hours.changes.map((change) => change.id)).toEqual([
      "waas-mgmt-svc-nach-aufwand",
    ]);
  });

  it("lässt Luware weg, wenn nur das Enterprise Agreement gesagt wurde", () => {
    const raw = proposal({
      changes: [
        {
          id: "luware-enterprise-routing",
          included: true,
          quantity: 1,
          incidentManagement: null,
          selectedOptionId: null,
        },
      ],
    });
    expect(keepMentioned(raw, ["mein Enterprise Agreement"]).changes).toEqual([]);
  });
});
