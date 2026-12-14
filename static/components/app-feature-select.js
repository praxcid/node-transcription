import { html, css, LitElement } from "https://unpkg.com/lit@2.8.0?module";

class AppFeatureSelect extends LitElement {
  static properties = {
    features: {},
    displayedFeatures: {},
    selectedFeatures: {},
    currentCategory: {},
    medicalMode: { type: Boolean },
    keyterms: { state: true },
    showOptions: { state: true },
  };

  static styles = css`
    * {
      box-sizing: border-box;
    }

    .app-feature-select {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      border-radius: 0.0625rem;
      margin-top: 2rem;
    }

    .options-toggle {
      padding: 0.65rem 1rem;
      border: 1px solid #3d4f66;
      border-radius: 0.0625rem;
      background: #2e3c4d;
      color: #ededf2;
      cursor: pointer;
    }

    .tabcontent {
      background: #2e3c4d;
      padding: 1.25rem;
      border-radius: 0.0625rem;
      height: fit-content;
      min-height: 300px;
      width: 70%;
      border: solid #3d4f66 1px;
    }

    .tabcontent input {
      /* additional input styles may go here */
    }

    .tabcontent label {
      font-weight: 600;
    }

    .tabcontent p {
      color: #ededf2;
    }

    .keyterm-section {
      margin-top: 1.25rem;
      border-top: 1px solid #3d4f66;
      padding-top: 1rem;
    }

    .keyterm-section label {
      font-weight: 600;
      display: block;
      margin-bottom: 0.25rem;
    }

    .keyterm-section p {
      color: #8899aa;
      font-size: 0.8rem;
      margin: 0 0 0.5rem;
    }

    .keyterm-section textarea {
      width: 100%;
      min-height: 80px;
      background: #1e2a38;
      border: 1px solid #3d4f66;
      border-radius: 0.0625rem;
      color: #ededf2;
      font-size: 0.85rem;
      font-family: inherit;
      padding: 0.5rem;
      box-sizing: border-box;
      resize: vertical;
    }

    .keyterm-count {
      font-size: 0.75rem;
      color: #8899aa;
      text-align: right;
      margin-top: 0.2rem;
    }
  `;

  constructor() {
    super();
    this.displayedFeatures = [];
    this.medicalMode = false;
    this.keyterms = "";
    this.showOptions = false;
    this.selectedFeatures = {
      smart_format: true,
      punctuate: true,
      paragraphs: true,
      numerals: true,
    };
    this.currentCategory = "";
    this.features = [
      {
        category: "FORMATTING",
        name: "Smart Format",
        description:
          "Smart Format improves readability by applying additional FORMATTING. When enabled, the following features will be automatically applied: Punctuation, Numerals, Paragraphs, Dates, Times, and Alphanumerics.",
        key: "smart_format",
        dataType: "boolean",
      },
      {
        category: "FORMATTING",
        name: "Punctuation",
        description:
          "Indicates whether to add punctuation and capitalization to the transcript.",
        key: "punctuate",
        dataType: "boolean",
      },
      {
        category: "FORMATTING",
        name: "Paragraphs",
        description:
          "Indicates whether Deepgram will split audio into paragraphs to improve transcript readability. When paragraphs is set to true, punctuate will also be set to true.",
        key: "paragraphs",
        dataType: "boolean",
      },
      {
        category: "FORMATTING",
        name: "Numerals",
        description:
          "Indicates whether to convert numbers from written format (e.g. one) to numerical format (e.g. 1).",
        key: "numerals",
        dataType: "boolean",
      },
      {
        category: "FORMATTING",
        name: "Diarization",
        description: "Indicates whether to recognize speaker changes.",
        key: "diarize",
        dataType: "boolean",
      },
      {
        category: "FORMATTING",
        name: "Dictation",
        description:
          "Indicates whether to add dictation commands to the transcript.",
        key: "dictation",
        dataType: "boolean",
      },
    ];
  }

  firstUpdated() {
    // Initialize displayed features
    this.filterFeatures("FORMATTING");

    // Dispatch initial features
    const options = {
      detail: this.selectedFeatures,
      bubbles: true,
      composed: true,
    };
    this.dispatchEvent(new CustomEvent("featureselect", options));
  }

  filterFeatures(item) {
    this.displayedFeatures = this.features.filter((i) => i.category === item);
  }

  selectFeature = (e) => {
    const featureName = e.target.name;
    const isChecked = e.target.checked;
    const newSelectedFeatures = { ...this.selectedFeatures };

    // Update the selected features object
    if (isChecked) {
      newSelectedFeatures[featureName] = e.target.type === "checkbox" ? true : e.target.value;
    } else {
      delete newSelectedFeatures[featureName];
    }

    // Handle smart_format logic
    if (newSelectedFeatures.smart_format) {
      // When smart_format is on, it controls these features.
      // We can remove them from the object to avoid conflicts.
      delete newSelectedFeatures.punctuate;
      delete newSelectedFeatures.paragraphs;
      delete newSelectedFeatures.numerals;
    }

    this.selectedFeatures = newSelectedFeatures;

    const options = {
      detail: this.selectedFeatures,
      bubbles: true,
      composed: true,
    };

    this.dispatchEvent(new CustomEvent("featureselect", options));
    this.requestUpdate();
  }

  _parseKeyterms() {
    return this.keyterms
      .split(/[\n,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 100);
  }

  _keytermChange = (e) => {
    this.keyterms = e.target.value;
    this.dispatchEvent(new CustomEvent("keytermselect", {
      detail: this._parseKeyterms(),
      bubbles: true,
      composed: true,
    }));
  }

  render() {
    return html`<div class="app-feature-select">
      <button
        class="options-toggle"
        type="button"
        aria-expanded=${this.showOptions}
        aria-controls="transcription-options"
        @click=${() => this.showOptions = !this.showOptions}
      >
        Format Options
      </button>
      ${this.showOptions ? html`<div id="transcription-options" class="tabcontent">
        <section>
          ${this.displayedFeatures.map(
            (feature) => html`
              <div>
                <input
                  type="checkbox"
                  id="${feature.key}"
                  name="${feature.key}"
                  .checked=${!!(this.selectedFeatures[feature.key] || (this.selectedFeatures.smart_format && ["punctuate", "paragraphs", "numerals"].includes(feature.key)))}
                  @change=${this.selectFeature}
                  ?disabled=${this.selectedFeatures.smart_format &&
                  ["punctuate", "paragraphs", "numerals"].includes(feature.key)}
                />
                <label for="${feature.key}">${feature.name}</label>
                <p>${feature.description}</p>
              </div>
            `
          )}
        </section>
        ${this.medicalMode ? html`
          <div class="keyterm-section">
            <label>Medical Keyterms</label>
            <p>Enter medication names, procedures, or specialist terms to improve accuracy. Comma or newline separated — max 100 terms.</p>
            <textarea
              placeholder="e.g. Clindamycin, tretinoin, myocardial infarction"
              .value=${this.keyterms}
              @input=${this._keytermChange}
            ></textarea>
            <div class="keyterm-count">${this._parseKeyterms().length} / 100 terms</div>
          </div>
        ` : null}
      </div>` : null}
    </div>`;
  }
}

customElements.define("app-feature-select", AppFeatureSelect);
