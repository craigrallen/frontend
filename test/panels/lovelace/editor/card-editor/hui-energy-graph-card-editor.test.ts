import { describe, expect, it, vi } from "vitest";
import "../../../../../src/panels/lovelace/editor/config-elements/hui-energy-graph-card-editor";

describe("Heat power profile editor", () => {
  it("preserves heat mode and an explicitly cleared title through form edits", () => {
    const editor = document.createElement("hui-energy-graph-card-editor");
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    const config = {
      type: "power-sources-graph",
      mode: "heat",
      title: "Heating",
    } as const;
    editor.setConfig(config);

    editor["_valueChanged"](
      new CustomEvent("value-changed", {
        detail: { value: { ...config, title: undefined } },
      })
    );

    const savedConfig = configChanged.mock.lastCall?.[0].detail.config;
    expect(savedConfig).toEqual({ ...config, title: "" });
    expect(() => editor.setConfig(savedConfig)).not.toThrow();
  });
});
