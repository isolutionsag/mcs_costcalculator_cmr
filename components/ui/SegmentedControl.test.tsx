/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SegmentedControl } from "./SegmentedControl";

afterEach(() => {
  cleanup();
});

describe("SegmentedControl", () => {
  it("wählt per Mausklick und setzt radiogroup/radio-Rollen", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedControl
        ariaLabel="Enthalten"
        value="nein"
        onChange={onChange}
        options={[
          { value: "ja", label: "Ja" },
          { value: "nein", label: "Nein" },
        ]}
      />,
    );

    const group = screen.getByRole("radiogroup", { name: "Enthalten" });
    expect(group).toBeTruthy();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(2);
    expect(radios[0]?.getAttribute("aria-checked")).toBe("false");
    expect(radios[1]?.getAttribute("aria-checked")).toBe("true");

    await user.click(screen.getByRole("radio", { name: "Ja" }));
    expect(onChange).toHaveBeenCalledWith("ja");
  });

  it("wechselt per Pfeiltasten und lässt Tab aus dem Schalter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <div>
        <SegmentedControl
          ariaLabel="Modus"
          value="a"
          onChange={onChange}
          options={[
            { value: "a", label: "A" },
            { value: "b", label: "B" },
            { value: "c", label: "C" },
          ]}
        />
        <button type="button">Danach</button>
      </div>,
    );

    const radioA = screen.getByRole("radio", { name: "A" });
    radioA.focus();
    expect(document.activeElement).toBe(radioA);

    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith("b");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "B" }));

    await user.keyboard("{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Danach" }));
  });

  it("ist disabled und blockiert Interaktion", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedControl
        ariaLabel="Incident"
        size="sm"
        disabled
        value="inkl"
        onChange={onChange}
        options={[
          { value: "inkl", label: "inkl. Incident" },
          { value: "exkl", label: "exkl. Incident" },
        ]}
      />,
    );

    const group = screen.getByRole("radiogroup", { name: "Incident" });
    expect(group.getAttribute("aria-disabled")).toBe("true");
    expect(group.className).toMatch(/cursor-not-allowed/);

    await user.click(screen.getByRole("radio", { name: "exkl. Incident" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
