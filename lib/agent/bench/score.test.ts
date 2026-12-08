import { describe, expect, it } from "vitest";
import type { AgentProposal } from "../proposal";
import { scoreProposal, scoreRecognition } from "./score";

function proposal(patch: Partial<AgentProposal> = {}): AgentProposal {
  return {
    reply: "",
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

describe("scoreProposal", () => {
  it("trifft eine gesetzte Zeile mit Menge und lässt Nachbarn weg", () => {
    const score = scoreProposal(
      proposal({
        customer: "Beispiel AG",
        userCount: 80,
        licenseMode: null,
        changes: [
          {
            id: "m365-management",
            included: true,
            quantity: 80,
            incidentManagement: null,
            selectedOptionId: null,
          },
        ],
      }),
      {
        customer: "Beispiel AG",
        userCount: 80,
        licenseMode: null,
        set: [{ id: "m365-management", quantity: 80 }],
        absent: ["intune-management"],
        missingIncludes: [],
      },
    );
    expect(score.pass).toBe(true);
  });

  it("meldet eine zusätzliche Zeile und eine falsche Userzahl", () => {
    const score = scoreProposal(
      proposal({
        userCount: 6,
        changes: [
          {
            id: "m365-management",
            included: true,
            quantity: 6,
            incidentManagement: null,
            selectedOptionId: null,
          },
          {
            id: "intune-management",
            included: true,
            quantity: 6,
            incidentManagement: null,
            selectedOptionId: null,
          },
        ],
      }),
      {
        userCount: 200,
        set: [{ id: "m365-management", quantity: 200 }],
        absent: [],
        missingIncludes: [],
      },
    );
    expect(score.pass).toBe(false);
    expect(score.misses.join(" ")).toMatch(/Userzahl/);
    expect(score.misses.join(" ")).toMatch(/intune-management zusätzlich/);
  });
});

describe("scoreRecognition", () => {
  it("verlangt den Ausschluss und die Userzahl", () => {
    const score = scoreRecognition(
      {
        customer: "Nord AG",
        contactPerson: null,
        projectName: null,
        userCount: 100,
        licenseMode: null,
        wants: ["Microsoft 365 Management"],
        notFromUs: [],
        incidentWants: [],
        incidentDeclined: [],
        unclear: [],
      },
      {
        customer: "Nord AG",
        userCount: 100,
        licenseMode: null,
        wantsAny: ["365"],
        notFromUsAny: ["Intune"],
        incidentWantsAny: [],
        incidentDeclinedAny: [],
      },
    );
    expect(score.pass).toBe(false);
    expect(score.misses.join(" ")).toMatch(/Intune/);
  });
});
