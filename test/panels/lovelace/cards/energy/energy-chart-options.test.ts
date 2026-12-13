import type { CallbackDataParams } from "echarts/types/dist/shared";
import { nothing, render } from "lit";
import { describe, expect, it } from "vitest";
import { getCommonOptions } from "../../../../../src/panels/lovelace/cards/energy/common/energy-chart-options";
import { createMockHass } from "../../../../fixtures/hass";
import { FIXED_EPOCH_MS } from "../../../../fixtures/history-states";

describe("Heat power profile tooltip", () => {
  it("shows a measured zero and omits buckets without measurements", () => {
    const { config, locale } = createMockHass();
    const { tooltip } = getCommonOptions(
      new Date(FIXED_EPOCH_MS),
      new Date(FIXED_EPOCH_MS + 86_400_000),
      locale,
      config,
      "kW",
      undefined,
      undefined,
      undefined,
      true,
      1,
      undefined,
      true
    );
    const formatter = Array.isArray(tooltip) ? undefined : tooltip?.formatter;
    if (typeof formatter !== "function") {
      throw new Error("Expected an axis tooltip formatter");
    }

    const point = (
      seriesName: string,
      mean: number | null
    ): CallbackDataParams => ({
      componentType: "series",
      componentSubType: "line",
      componentIndex: 0,
      seriesName,
      name: "",
      dataIndex: 0,
      data: [FIXED_EPOCH_MS, mean],
      value: [FIXED_EPOCH_MS, mean],
      $vars: [],
    });

    const missing = point("District heat", null);
    const invalid = point("Radiator", NaN);
    const container = document.createElement("div");
    render(formatter([missing, point("Heat pump", 0), invalid]), container);
    expect(container.textContent).toMatch(/Heat pump:\s*0\s*kW/);
    expect(container.textContent).not.toContain("District heat");
    expect(container.textContent).not.toContain("Radiator");
    expect(formatter([missing])).toBe(nothing);
  });
});
