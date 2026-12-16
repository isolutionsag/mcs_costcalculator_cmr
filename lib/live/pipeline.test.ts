import { describe, expect, it } from "vitest";
import { createAssistantDraft } from "@/lib/assistant";
import { getBaustein } from "@/lib/api";
import { resolveUnitPrice } from "@/lib/calc";
import { finishProposal } from "@/lib/agent/finish";
import type { AgentProposal, Recognition } from "@/lib/agent/proposal";
import { readTranscriptFile } from "@/lib/agent/transcript";
import { totalForCalculation } from "@/lib/totals";
import { resultFromTranscript } from "./pipeline";
import { renderTranscript, type TranscriptSegment } from "./transcript-text";

const segments: TranscriptSegment[] = [
  { index: 0, startMs: 0, text: "Wir brauchen Intune für vierzig Leute." },
  { index: 1, startMs: 13_000, text: "Leute. Der Kunde ist Beispiel AG." },
];

function heard(): { recognized: Recognition; mapped: AgentProposal } {
  const recognized: Recognition = {
    customer: "Beispiel AG",
    contactPerson: null,
    projectName: null,
    userCount: 40,
    licenseMode: null,
    wants: ["Intune"],
    notFromUs: [],
    incidentWants: [],
    incidentDeclined: [],
    unclear: [],
  };
  const mapped: AgentProposal = {
    reply: "Gesetzt.",
    customer: "Beispiel AG",
    contactPerson: null,
    projectName: null,
    userCount: 40,
    licenseMode: null,
    changes: [
      {
        id: "intune-management",
        included: true,
        quantity: null,
        incidentManagement: null,
        selectedOptionId: null,
      },
    ],
    missing: [],
  };
  return { recognized, mapped };
}

describe("gespeichertes Transkript", () => {
  it("liefert dieselbe Kalkulation wie der Upload derselben Datei", async () => {
    const saved = renderTranscript(segments);
    const uploaded = await readTranscriptFile(
      new File([saved], "gespraech.txt", { type: "text/plain" }),
    );
    expect(uploaded).toBe(saved);

    const live = resultFromTranscript(
      saved,
      { lines: [] },
      createAssistantDraft(),
      () => heard(),
    );
    const fromFile = resultFromTranscript(
      uploaded,
      { lines: [] },
      createAssistantDraft(),
      () => heard(),
    );

    expect(fromFile.request).toEqual(live.request);
    expect(fromFile.proposal).toEqual(live.proposal);
    expect(fromFile.applied.calculation.customer).toBe(live.applied.calculation.customer);
    expect(fromFile.applied.calculation.userCount).toBe(live.applied.calculation.userCount);
    expect(fromFile.applied.calculation.lines).toEqual(live.applied.calculation.lines);
    expect(fromFile.applied.reply).toBe(live.applied.reply);

    const line = live.applied.calculation.lines["intune-management"];
    const baustein = getBaustein("intune-management");
    expect(line?.included).toBe(true);
    expect(line?.priceSnapshot).toBeUndefined();
    expect(baustein?.price).toBe(11);
    const unit = resolveUnitPrice(baustein!, "profit", {
      status: "entwurf",
      line,
    });
    expect(unit).toBe(baustein?.priceInklIncident ?? baustein?.price);
    const priced = {
      ...live.proposal,
      changes: live.proposal.changes.map((change) => ({
        ...change,
        unitPrice: 1,
      })),
    } as AgentProposal;
    const poisoned = resultFromTranscript(
      saved,
      { lines: [] },
      createAssistantDraft(),
      () => ({ ...heard(), mapped: priced }),
    );
    expect(totalForCalculation(poisoned.applied.calculation)).toBe(
      totalForCalculation(live.applied.calculation),
    );
  });

  it("macht aus einem mehrdeutigen Produkt eine Frage", () => {
    const recognized: Recognition = {
      customer: null,
      contactPerson: null,
      projectName: null,
      userCount: null,
      licenseMode: null,
      wants: ["Backup"],
      notFromUs: [],
      incidentWants: [],
      incidentDeclined: [],
      unclear: [],
    };
    const mapped: AgentProposal = {
      reply: "Backup gesetzt.",
      customer: null,
      contactPerson: null,
      projectName: null,
      userCount: null,
      licenseMode: null,
      changes: [
        {
          id: "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit",
          included: true,
          quantity: 1,
          incidentManagement: null,
          selectedOptionId: null,
        },
      ],
      missing: [],
    };
    const proposal = finishProposal(mapped, recognized);
    expect(
      proposal.changes.some(
        (change) =>
          change.included &&
          change.id ===
            "cloud-backup-fuer-microsoft-365-unlimitierte-aufbewahrungszeit",
      ),
    ).toBe(false);
    expect(proposal.missing.some((item) => /Backup/i.test(item))).toBe(true);
  });
});
