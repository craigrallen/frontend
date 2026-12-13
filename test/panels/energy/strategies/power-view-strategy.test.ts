import { describe, expect, it, vi } from "vitest";
import type { EnergySource } from "../../../../src/data/energy";
import { getEnergyDataCollection } from "../../../../src/data/energy";
import { PowerViewStrategy } from "../../../../src/panels/energy/strategies/power-view-strategy";
import { createMockHass } from "../../../fixtures/hass";

vi.mock(import("../../../../src/data/energy"), async (importOriginal) => ({
  ...(await importOriginal()),
  getEnergyDataCollection: vi.fn(),
}));

const heatWithoutRate = {
  type: "heat",
  stat_energy_from: "sensor.heat_energy",
} satisfies EnergySource;
const heat = { ...heatWithoutRate, stat_rate: "sensor.heat_power" };
const solar = {
  type: "solar",
  stat_energy_from: "sensor.solar_energy",
  config_entry_solar_forecast: null,
  stat_rate: "sensor.solar_power",
} satisfies EnergySource;

const profileModes = async (
  energy_sources: EnergySource[],
  hidden_cards?: string[]
) => {
  vi.mocked(getEnergyDataCollection).mockReturnValue({
    prefs: {
      energy_sources,
      device_consumption: [],
      device_consumption_water: [],
      device_consumption_gas: [],
      device_consumption_heat: [],
      fixed_costs: [],
    },
  } as unknown as ReturnType<typeof getEnergyDataCollection>);
  const view = await PowerViewStrategy.generate(
    { type: "power", hidden_cards },
    createMockHass()
  );
  const section = view.sections?.[0];
  expect(section).toHaveProperty("cards");
  return (section && "cards" in section ? section.cards : undefined)
    ?.filter((card) => card.type === "power-sources-graph")
    .map((card) => card.mode);
};

describe("Now power profiles", () => {
  it("adds Heat only when a source has measured power configured", async () => {
    expect(await profileModes([heatWithoutRate])).toEqual([]);
    expect(await profileModes([heat])).toEqual(["heat"]);
  });

  it("keeps electricity alongside Heat and hides each independently", async () => {
    expect(await profileModes([solar])).toEqual([undefined]);
    expect(await profileModes([solar, heat])).toEqual([undefined, "heat"]);
    expect(await profileModes([solar, heat], ["now.heat-power-graph"])).toEqual(
      [undefined]
    );
    expect(
      await profileModes([solar, heat], ["now.power-sources-graph"])
    ).toEqual(["heat"]);
  });
});
