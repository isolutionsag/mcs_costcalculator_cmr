import { describe, expect, it } from "vitest";
import { correctRecognition } from "./hearing";
import type { Recognition } from "./proposal";

function heard(patch: Partial<Recognition> = {}): Recognition {
  return {
    customer: null,
    contactPerson: null,
    projectName: null,
    userCount: null,
    licenseMode: null,
    wants: [],
    notFromUs: [],
    incidentWants: [],
    incidentDeclined: [],
    unclear: [],
    ...patch,
  };
}

describe("gehörte Fakten", () => {
  it("lässt 455 aus «450, äh, 5» stehen", () => {
    const next = correctRecognition(
      "Wir haben etwa 450, äh, 5 User im betreuten Tenant.",
      heard({ userCount: 450 }),
    );
    expect(next.userCount).toBe(455);
  });

  it("streicht Login, Frontline und Mitarbeitende ohne Computer", () => {
    expect(
      correctRecognition(
        "Da hab ich jetzt moment 750 User, wo so lizenziert sind, aber die brauchen eigentlich nur das Login. Restaurant, Frontline, nicht den PEZ-Zugang.",
        heard({ userCount: 750 }),
      ).userCount,
    ).toBeNull();
    expect(
      correctRecognition(
        "Wie viel Arbeitsstelle auf dem Computer kann ich nicht genau sagen, aber so die durchschnittliche Mitarbeiterzahl ist etwa 120. Nicht alle am Computer, haben nicht alle User.",
        heard({ userCount: 120 }),
      ).userCount,
    ).toBeNull();
    expect(
      correctRecognition(
        "Hat 100 Bewohner. Das entspricht etwa 120 Mitarbeiter. Putze und technische Dienst.",
        heard({ userCount: 120 }),
      ).userCount,
    ).toBeNull();
    expect(
      correctRecognition("Bei der Gemeinde gibt es im Moment 2.", heard({ userCount: 2 }))
        .userCount,
    ).toBeNull();
  });

  it("behält eine Zahl, die wir betreuen sollen", () => {
    const next = correctRecognition(
      "Die Muster GmbH hat 200 Mitarbeitende, die wir betreuen sollen. Das interne IT-Team hat 6 Leute, die zählen nicht.",
      heard({ userCount: 200 }),
    );
    expect(next.userCount).toBe(200);
    expect(
      correctRecognition(
        "Von uns: Microsoft 365 betreiben, 120 User, Kunde Seeland AG.",
        heard({ userCount: 120 }),
      ).userCount,
    ).toBe(120);
  });

  it("nimmt Intune aus einem abgeschnittenen «in tune» und merkt sich selber", () => {
    const split = correctRecognition(
      "And nike it's colleague, who about the name metre support about name and in tune.",
      heard({ wants: ["Intune Support"] }),
    );
    expect(split.wants).toEqual([]);

    const self = correctRecognition(
      "Ab nächstes Jahr betreiben wir das selber. Workplace läuft über Intune.",
      heard(),
    );
    expect(self.notFromUs).toEqual(["betreiben wir das selber"]);
  });

  it("merkt eine Störung beim ADSync, wenn sie gesagt wurde", () => {
    const next = correctRecognition(
      "Die Störung vom ADSync müssen wir abdecken.",
      heard({ wants: ["ADSync"] }),
    );
    expect(next.incidentWants).toEqual(["Störung"]);
  });

  it("ergänzt Störung, wenn schon ein anderer Incident-Wunsch steht", () => {
    const next = correctRecognition(
      "Die Störungen vom ADSync sind relativ kritisch.",
      heard({ incidentWants: ["kritisch"] }),
    );
    expect(next.incidentWants).toContain("Störung");
  });
});
