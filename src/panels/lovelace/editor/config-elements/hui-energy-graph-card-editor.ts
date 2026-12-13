import { html, LitElement, nothing } from "lit";
import { customElement, state } from "lit/decorators";
import memoizeOne from "memoize-one";
import {
  assert,
  assign,
  boolean,
  literal,
  object,
  optional,
  string,
  union,
} from "superstruct";
import { consumeLocalize } from "../../../../common/decorators/consume-context-entry";
import { fireEvent } from "../../../../common/dom/fire_event";
import type { LocalizeFunc } from "../../../../common/translations/localize";
import "../../../../components/ha-form/ha-form";
import type { HaFormSchema } from "../../../../components/ha-form/types";
import type { ValueChangedEvent } from "../../../../types";
import type {
  EnergyCardBaseConfig,
  EnergyCardConfig,
  EnergyDistributionCardConfig,
  PowerSourcesGraphCardConfig,
} from "../../cards/types";
import type { LovelaceCardEditor } from "../../types";
import { editorTranslations } from "../editor-translations";
import { baseLovelaceCardConfig } from "../structs/base-card-struct";
import {
  collectionKeyFromFormData,
  collectionKeyToFormData,
  energyCollectionKeySchema,
} from "./energy-collection-key-schema";

const SCHEMA: HaFormSchema[] = [
  {
    name: "title",
    visible: { field: "type", operator: "not_eq", value: "energy-compare" },
    selector: { text: {} },
  },
  {
    name: "show_legend",
    visible: {
      field: "type",
      operator: "in",
      value: ["power-sources-graph", "energy-usage-graph"],
    },
    default: true,
    required: false,
    selector: { boolean: {} },
  },
  {
    name: "expand_legend",
    visible: [
      {
        field: "type",
        operator: "in",
        value: ["power-sources-graph", "energy-usage-graph"],
      },
      { field: "show_legend", operator: "not_eq", value: false },
    ],
    required: false,
    selector: { boolean: {} },
  },
  {
    name: "link_dashboard",
    visible: { field: "type", value: "energy-distribution" },
    required: false,
    selector: { boolean: {} },
  },
  {
    name: "combine_sources",
    visible: {
      field: "type",
      operator: "in",
      value: [
        "energy-usage-graph",
        "energy-solar-graph",
        "energy-gas-graph",
        "energy-heat-graph",
        "energy-water-graph",
        "power-sources-graph",
      ],
    },
    required: false,
    selector: { boolean: {} },
  },
  energyCollectionKeySchema,
];

const cardConfigStruct = assign(
  baseLovelaceCardConfig,
  object({
    type: union([
      literal("energy-carbon-consumed-gauge"),
      literal("energy-compare"),
      literal("energy-distribution"),
      literal("energy-gas-graph"),
      literal("energy-heat-graph"),
      literal("energy-grid-balance"),
      literal("energy-grid-neutrality-gauge"),
      literal("energy-self-sufficiency-gauge"),
      literal("energy-solar-consumed-gauge"),
      literal("energy-solar-graph"),
      literal("energy-usage-graph"),
      literal("energy-water-graph"),
      literal("power-sources-graph"),
    ]),
    title: optional(string()),
    mode: optional(literal("heat")),
    collection_key: optional(string()),
    show_legend: optional(boolean()),
    expand_legend: optional(boolean()),
    link_dashboard: optional(boolean()),
    combine_sources: optional(boolean()),
  })
);

@customElement("hui-energy-graph-card-editor")
export class HuiEnergyGraphCardEditor
  extends LitElement
  implements LovelaceCardEditor
{
  @state() @consumeLocalize() private _localize!: LocalizeFunc;

  @state() private _config?:
    | EnergyCardBaseConfig
    | EnergyCardConfig
    | EnergyDistributionCardConfig
    | PowerSourcesGraphCardConfig;

  public setConfig(
    config:
      | EnergyCardBaseConfig
      | EnergyCardConfig
      | EnergyDistributionCardConfig
      | PowerSourcesGraphCardConfig
  ): void {
    assert(config, cardConfigStruct);
    this._config = config;
  }

  protected render() {
    if (!this._config) {
      return nothing;
    }

    const data = collectionKeyToFormData(this._config);
    const heat =
      this._config.type === "power-sources-graph" &&
      this._config.mode === "heat";

    const translations = this._translations(this._localize, this._config.type);

    return html` <ha-form
      .data=${data}
      .schema=${this._schema(this._config.type, heat)}
      .computeLabel=${translations.computeLabel}
      .computeHelper=${translations.computeHelper}
      .localizeValue=${translations.localizeValue}
      @value-changed=${this._valueChanged}
    ></ha-form>`;
  }

  private _schema = memoizeOne((type: string, heat: boolean): HaFormSchema[] =>
    SCHEMA.filter((field) => !heat || field.name !== "combine_sources").map(
      (field) =>
        field.name === "combine_sources"
          ? ({
              ...field,
              default: type === "power-sources-graph",
            } as HaFormSchema)
          : field
    )
  );

  private _translations = memoizeOne((localize: LocalizeFunc, type: string) =>
    editorTranslations(localize, `ui.panel.lovelace.editor.card.${type}`)
  );

  private _valueChanged(
    ev: ValueChangedEvent<
      EnergyCardConfig & Pick<PowerSourcesGraphCardConfig, "mode">
    >
  ): void {
    const config = collectionKeyFromFormData(ev.detail.value);
    fireEvent(this, "config-changed", {
      config:
        config.type === "power-sources-graph" &&
        config.mode === "heat" &&
        "title" in config &&
        config.title === undefined
          ? { ...config, title: "" }
          : config,
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "hui-energy-graph-card-editor": HuiEnergyGraphCardEditor;
  }
}
