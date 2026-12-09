import { describe, expect, it } from "vitest";
import { liveViewFromPayload } from "./live-call";

describe("liveViewFromPayload", () => {
  it("macht aus einem Fehlerobjekt keinen Render-Wert", () => {
    const view = liveViewFromPayload({
      error: { code: "401", message: "Zugriff verweigert" },
      latest: { text: "kein Text" },
      meeting: { subject: "Call" },
    });
    expect(view.error).toBe("Zugriff verweigert");
    expect(view.latest).toBeNull();
    expect(view.meeting).toBeNull();
    expect(view.configured).toBe(false);
  });

  it("übernimmt eine gültige Sitzung", () => {
    const view = liveViewFromPayload({
      configured: false,
      signedIn: false,
      name: null,
      status: "idle",
      meeting: null,
      error: null,
      latest: null,
      busy: false,
      segments: 0,
    });
    expect(view.configured).toBe(false);
    expect(view.status).toBe("idle");
  });
});
