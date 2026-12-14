import { html, css, LitElement } from "https://unpkg.com/lit@2.8.0?module";

const FALLBACK_MODELS = [
  {
    model: "nova-3-medical",
    name: "Nova 3 Medical",
    description: "Speech-to-text model specialized for medical terminology.",
    architecture: "nova-3",
    languages: ["en"],
    version: "",
    batch: true,
    streaming: true,
  },
  {
    model: "nova-3-general",
    name: "Nova 3 General",
    description: "General-purpose speech-to-text model for broad transcription use.",
    architecture: "nova-3",
    languages: ["en", "es", "fr", "de", "ja", "ko", "pt", "ru", "zh"],
    version: "",
    batch: true,
    streaming: true,
  },
];

function getNovaGeneration(model) {
  const match = `${model.model} ${model.name}`.match(/nova[\s-]?(\d+)/i);
  return match ? Number(match[1]) : 0;
}

function getDefaultModel(models) {
  const medicalModels = models.filter(
    (model) => /medical/i.test(`${model.model} ${model.name}`)
  );
  return medicalModels.sort((a, b) =>
    getNovaGeneration(b) - getNovaGeneration(a) ||
    b.version.localeCompare(a.version, undefined, { numeric: true }) ||
    a.name.localeCompare(b.name)
  )[0] ?? models[0];
}

class AppModelSelect extends LitElement {
  static properties = {
    models: { state: true },
    selectedModel: { state: true },
    loading: { state: true },
    error: { state: true },
  };

  static styles = css`
    .app-model-select {
      margin-top: 0.4rem;
      width: 80rem;
      display: flex;
      justify-content: center;
      padding-inline-start: 0px;
    }

    .select-container {
      display: flex;
      flex-direction: column;
    }

    select {
      padding: 0 16px;
      width: 100%;
      font-size: 14px;
      box-shadow: 0 20px 25px -5px black, 0 8px 10px -6px black;
      color: white;
      height: 51px;
      margin-bottom: 1rem;
      border-radius: 0.0625rem;
      background: #2e3c4d;
      border: solid #3d4f66 1px;
      -moz-appearance: none;
      -webkit-appearance: none;
      appearance: none;
      background-image: url("assets/select.svg");
      background-repeat: no-repeat, repeat;
      background-position: right 0.7em top 50%, 0 0;
      background-size: 14px auto, 150%;
    }

    label {
      margin-bottom: 0.25rem;
      text-align: center;
      display: block;
      transform: translateY(-4px);
    }

    .model-error {
      color: #fbbf24;
      font-size: 0.8rem;
      margin: 0 0 0.25rem;
    }

    .model-details {
      margin-top: -0.5rem;
      margin-bottom: 1rem;
      padding: 0.75rem 1rem;
      background: #2e3c4d;
      border: solid #3d4f66 1px;
      border-radius: 0.0625rem;
      color: #ededf2;
      font-size: 0.8rem;
    }

    .model-description {
      margin: 0 0 0.75rem;
      line-height: 1.5;
    }

    .model-info {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 0.35rem 1.5rem;
    }

    .model-info dt {
      color: #8899aa;
    }

    .model-info dd {
      margin: 0;
      word-break: break-word;
    }
  `;

  constructor() {
    super();
    this.models = [];
    this.selectedModel = null;
    this.loading = true;
    this.error = "";
  }

  get _select() {
    return (this.___select ??= this.renderRoot?.querySelector("select") ?? null);
  }

  async firstUpdated() {
    await this._loadModels();
    const defaultModel = getDefaultModel(this.models);
    if (defaultModel) this._dispatchSelectModel(defaultModel.model);
  }

  async _loadModels() {
    try {
      const response = await fetch("/api/models");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data.stt)) {
        throw new Error("Deepgram returned an invalid speech-to-text model list.");
      }

      const availableModels = new Map();
      for (const model of data.stt) {
        if (
          typeof model.canonical_name !== "string" ||
          typeof model.name !== "string" ||
          model.batch !== true
        ) {
          continue;
        }
        const candidate = {
          model: model.canonical_name,
          name: model.name,
          description: typeof model.description === "string" ? model.description : "",
          architecture: typeof model.architecture === "string" ? model.architecture : "",
          languages: Array.isArray(model.languages) ? model.languages : [],
          version: model.version == null ? "" : String(model.version),
          batch: model.batch === true,
          streaming: model.streaming === true,
        };
        const existing = availableModels.get(candidate.model);
        if (!existing || candidate.version > existing.version) {
          availableModels.set(candidate.model, candidate);
        }
      }

      if (availableModels.size === 0) {
        throw new Error("Deepgram returned no batch transcription models.");
      }
      this.models = [...availableModels.values()].sort((a, b) => {
        return a.name.localeCompare(b.name);
      });
    } catch (error) {
      console.error("Could not load Deepgram models:", error);
      this.error = "Could not load current models. Showing common models instead.";
      this.models = FALLBACK_MODELS;
    } finally {
      this.loading = false;
    }
  }

  _dispatchSelectModel = (selectedValue = this._select?.value) => {
    const modelObj = this.models.find((m) => m.model === selectedValue) ?? this.models[0];
    if (!modelObj) return;
    this.selectedModel = modelObj;
    this.dispatchEvent(new CustomEvent("modelselect", {
      detail: modelObj,
      bubbles: true,
      composed: true,
    }));
  }

  _renderModelDetails() {
    const model = this.selectedModel;
    if (!model) return null;

    const languages = model.languages.length > 0
      ? model.languages.join(", ")
      : "Not specified";
    const architecture = model.architecture ? `${model.architecture} ` : "";
    const description = model.description?.trim() ||
      `${model.name} is a Deepgram ${architecture}speech-to-text model for batch transcription${model.languages.length > 0 ? `, supporting ${languages}` : ""}.`;
    const capabilities = [
      model.batch ? "Batch transcription" : null,
      model.streaming ? "Streaming" : null,
    ].filter(Boolean).join(", ");

    return html`
      <section class="model-details" aria-live="polite">
        <p class="model-description">${description}</p>
        <dl class="model-info">
          ${model.architecture ? html`
            <dt>Architecture</dt>
            <dd>${model.architecture}</dd>
          ` : null}
          <dt>Languages</dt>
          <dd>${languages}</dd>
          ${model.version ? html`
            <dt>Version</dt>
            <dd>${model.version}</dd>
          ` : null}
          <dt>Capabilities</dt>
          <dd>${capabilities || "Not specified"}</dd>
        </dl>
      </section>
    `;
  }

  render() {
    return html`
      <div class="app-model-select">
        <div class="select-container">
          <label>Model:</label>
          ${this.error ? html`<p class="model-error" role="status">${this.error}</p>` : null}
          <select @change=${() => this._dispatchSelectModel()} ?disabled=${this.loading}>
            ${this.loading
              ? html`<option value="">Loading models...</option>`
              : this.models.map((model) => html`
                <option
                  value="${model.model}"
                  ?selected=${model.model === this.selectedModel?.model}
                >${model.name}</option>
              `)}
          </select>
          ${this._renderModelDetails()}
        </div>
      </div>
    `;
  }
}

customElements.define("app-model-select", AppModelSelect);
