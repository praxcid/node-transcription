import { html, css, LitElement } from "https://unpkg.com/lit@2.8.0?module";

class AppTranscript extends LitElement {
  static properties = {
    result: {},
    transcript: {},
    summary: {},
    topics: {},
    diarize: {},
    fileName: {},
    modelName: {},
    copiedIndex: { state: true },
    copiedAll: { state: true },
  };
  static styles = css`
    section {
      background: #2e3c4d;
      height: fit-content;
      width: 896px;
      margin-bottom: 10px;
      padding: 1.25rem;
      border-radius: 0.0625rem;
      border: solid #3d4f66 1px;
    }

    topics-section {
      display: flex;
      padding-right: 6px;
    }

    .diarize-section {
      padding-bottom: 6px;
    }

    .action-bar {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
      flex-wrap: wrap;
    }

    .action-bar button {
      border: none;
      font-size: 14px;
      font-weight: 600;
      border-radius: 0.0625rem;
      height: 38px;
      padding: 0 1.25rem;
      cursor: pointer;
    }

    .btn-download {
      background: linear-gradient(95deg, #1796c1 20%, #15bdae 40%, #13ef95 95%);
    }

    .btn-copy-all {
      background: transparent;
      border: 1px solid #3d4f66 !important;
      color: #ededf2;
      transition: background 0.15s, border-color 0.15s, color 0.15s;
    }

    .btn-copy-all:hover {
      background: #2e3c4d;
      border-color: #13ef95 !important;
      color: #13ef95;
    }

    .btn-copy-all.copied {
      border-color: #13ef95 !important;
      color: #13ef95;
    }

    .section-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #8899aa;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 0.75rem;
    }

    .para-block {
      position: relative;
      padding: 0.65rem 2.5rem 0.65rem 0.75rem;
      border-radius: 0.25rem;
      line-height: 1.7;
      border-bottom: 1px solid #3d4f66;
    }

    .para-block:last-of-type {
      border-bottom: none;
    }

    .para-block:hover {
      background: #3a4f66;
    }

    .para-block:hover .copy-btn {
      opacity: 1;
    }

    .copy-btn {
      opacity: 0;
      position: absolute;
      top: 0.4rem;
      right: 0.4rem;
      display: flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.2rem 0.5rem;
      font-size: 0.72rem;
      font-weight: 600;
      background: #1e2a38;
      border: 1px solid #3d4f66;
      border-radius: 0.25rem;
      color: #ededf2;
      cursor: pointer;
      transition: opacity 0.15s, background 0.15s;
      white-space: nowrap;
    }

    .copy-btn:hover {
      background: #2e3c4d;
    }

    .copy-btn.copied {
      color: #13ef95;
      border-color: #13ef95;
    }
  `;
  constructor() {
    super();
    this.transcript = "";
    this.summary = "";
    this.topics = [];
    this.diarize = "";
    this.fileName = "";
    this.modelName = "";
    this.copiedIndex = -1;
    this.copiedAll = false;
  }

  update(changedProps) {
    if (changedProps.has("result")) {
      this.setResults();
    }
    super.update(changedProps);
  }

  expandContractions(text) {
    const contractions = {
      "ain't": "am not",
      "aren't": "are not",
      "can't": "cannot",
      "can't've": "cannot have",
      "'cause": "because",
      "could've": "could have",
      "couldn't": "could not",
      "couldn't've": "could not have",
      "didn't": "did not",
      "doesn't": "does not",
      "don't": "do not",
      "hadn't": "had not",
      "hadn't've": "had not have",
      "hasn't": "has not",
      "haven't": "have not",
      "he'd": "he would",
      "he'd've": "he would have",
      "he'll": "he will",
      "he'll've": "he will have",
      "he's": "he is",
      "how'd": "how did",
      "how'd'y": "how do you",
      "how'll": "how will",
      "how's": "how is",
      "I'd": "I would",
      "I'd've": "I would have",
      "I'll": "I will",
      "I'll've": "I will have",
      "I'm": "I am",
      "I've": "I have",
      "isn't": "is not",
      "it'd": "it would",
      "it'd've": "it would have",
      "it'll": "it will",
      "it'll've": "it will have",
      "it's": "it is",
      "let's": "let us",
      "ma'am": "madam",
      "mayn't": "may not",
      "might've": "might have",
      "mightn't": "might not",
      "mightn't've": "might not have",
      "must've": "must have",
      "mustn't": "must not",
      "mustn't've": "must not have",
      "needn't": "need not",
      "needn't've": "need not have",
      "o'clock": "of the clock",
      "oughtn't": "ought not",
      "oughtn't've": "ought not have",
      "shan't": "shall not",
      "sha'n't": "shall not",
      "shan't've": "shall not have",
      "she'd": "she would",
      "she'd've": "she would have",
      "she'll": "she will",
      "she'll've": "she will have",
      "she's": "she is",
      "should've": "should have",
      "shouldn't": "should not",
      "shouldn't've": "should not have",
      "so've": "so have",
      "so's": "so is",
      "that'd": "that would",
      "that'd've": "that would have",
      "that's": "that is",
      "there'd": "there would",
      "there'd've": "there would have",
      "there's": "there is",
      "they'd": "they would",
      "they'd've": "they would have",
      "they'll": "they will",
      "they'll've": "they will have",
      "they're": "they are",
      "they've": "they have",
      "to've": "to have",
      "wasn't": "was not",
      "we'd": "we would",
      "we'd've": "we would have",
      "we'll": "we will",
      "we'll've": "we will have",
      "we're": "we are",
      "we've": "we have",
      "weren't": "were not",
      "what'll": "what will",
      "what'll've": "what will have",
      "what're": "what are",
      "what's": "what is",
      "what've": "what have",
      "when's": "when is",
      "when've": "when have",
      "where'd": "where did",
      "where's": "where is",
      "where've": "where have",
      "who'll": "who will",
      "who'll've": "who will have",
      "who's": "who is",
      "who've": "who have",
      "why's": "why is",
      "why've": "why have",
      "will've": "will have",
      "won't": "will not",
      "won't've": "will not have",
      "would've": "would have",
      "wouldn't": "would not",
      "wouldn't've": "would not have",
      "y'all": "you all",
      "y'all'd": "you all would",
      "y'all'd've": "you all would have",
      "y'all're": "you all are",
      "y'all've": "you all have",
      "you'd": "you would",
      "you'd've": "you would have",
      "you'll": "you will",
      "you'll've": "you will have",
      "you're": "you are",
      "you've": "you have",
    };
    const contractionRegex = new RegExp(
      `\\b(${Object.keys(contractions).join("|")})\\b`,
      "gi"
    );
    return text.replace(contractionRegex, (match) => contractions[match.toLowerCase()]);
  }

  setResults() {
    this.transcript = "";
    this.summary = "";
    this.topics = [];
    this.diarize = "";

    if (
      this.result &&
      this.result.channels &&
      this.result.channels[0] &&
      this.result.channels[0].alternatives &&
      this.result.channels[0].alternatives[0]
    ) {
      const alt = this.result.channels[0].alternatives[0];

      // Prefer formatted paragraphs from Deepgram if available
      let transcriptText = "";
      const paras = alt?.paragraphs;
      if (paras) {
        if (Array.isArray(paras.paragraphs) && paras.paragraphs.length) {
          transcriptText = paras.paragraphs
            .map((p) => {
              // Prefer sentences text if available, else paragraph text
              if (Array.isArray(p.sentences) && p.sentences.length) {
                return p.sentences.map((s) => s.text).filter(Boolean).join(" ");
              }
              return (p.text || p.transcript || "").trim();
            })
            .filter(Boolean)
            .join("\n\n");
        } else if (typeof paras.transcript === "string") {
          transcriptText = paras.transcript;
        }
      }

      // Fallback to the plain transcript if no paragraph info present
      if (!transcriptText && typeof alt.transcript === "string") {
        transcriptText = alt.transcript;
      }

      // Light readability tweaks
      if (transcriptText) {
        transcriptText = transcriptText.replace(/\bnew\s*line\b[.!?]?\s*/gi, "\n\n");
        transcriptText = transcriptText.replace(/\.\s/g, ".  ");
        transcriptText = transcriptText.replace(/^\.+\s{0,2}/gm, "");
      }

      // If still a flat block (no paragraph breaks), split into groups of 4 sentences
      if (transcriptText && !transcriptText.includes("\n\n")) {
        const sentences = transcriptText.match(/[^.!?]+[.!?]+\s*/g) ?? [];
        if (sentences.length > 4) {
          const SENTENCES_PER_PARA = 4;
          const groups = [];
          for (let i = 0; i < sentences.length; i += SENTENCES_PER_PARA) {
            groups.push(sentences.slice(i, i + SENTENCES_PER_PARA).join("").trim());
          }
          transcriptText = groups.join("\n\n");
        }
      }

      if (this.modelName === "Nova 3 Medical") {
        transcriptText = this.expandContractions(transcriptText);
      }

      if (transcriptText) {
        this.transcript = transcriptText;
        this.requestUpdate();
      }
    }
    if (
      this.result &&
      this.result.channels &&
      this.result.channels[0] &&
      this.result.channels[0].alternatives &&
      Array.isArray(this.result.channels[0].alternatives[0].summaries) &&
      typeof this.result.channels[0].alternatives[0].summaries[0]?.summary === "string"
    ) {
      let summaryText =
        this.result.channels[0].alternatives[0].summaries[0].summary.replace(
          /\. /g,
          ".  "
        );
      if (this.modelName === "Nova 3 Medical") {
        summaryText = this.expandContractions(summaryText);
      }
      this.summary = summaryText;
      this.requestUpdate();
    }
    if (
      this.result &&
      this.result.channels &&
      this.result.channels[0] &&
      this.result.channels[0].alternatives &&
      this.result.channels[0].alternatives[0] &&
      Array.isArray(this.result.channels[0].alternatives[0].topics)
    ) {
      let topicCategories;
      this.result.channels[0].alternatives[0].topics.forEach((topic) => {
        topicCategories = Array.isArray(topic.topics) ? topic.topics : [];
        topicCategories.forEach((t) => {
          this.topics.push(t.topic);
        });
      });
    }

    if (this.result && this.result.utterances) {
      this.diarize = formatConversation(this.result.utterances);

      const expandContractionsInDiarize = this.expandContractions.bind(this);
      const modelName = this.modelName;

      function formatConversation(response) {
        const utterances = response;
        const conversation = [];

        let currentSpeaker = -1;
        let currentUtterance = "";

        for (const utterance of utterances) {
          if (utterance.speaker !== currentSpeaker) {
            if (currentUtterance !== "") {
              conversation.push(currentUtterance);
            }

            let transcript = utterance.transcript.replace(/\. /g, ".  ");
            if (modelName === "Nova 3 Medical") {
              transcript = expandContractionsInDiarize(transcript);
            }
            currentSpeaker = utterance.speaker;
            currentUtterance = `Speaker ${currentSpeaker}: ${transcript}`;
          } else {
            let transcript = utterance.transcript.replace(/\. /g, ".  ");
            if (modelName === "Nova 3 Medical") {
              transcript = expandContractionsInDiarize(transcript);
            }
            currentUtterance += ` ${transcript}`;
          }
        }

        if (currentUtterance !== "") {
          conversation.push(currentUtterance);
        }

        return conversation;
      }
    }
  }

  async _copyText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch {
        // Fall back when clipboard permissions are unavailable.
      }
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();

    let copied;
    try {
      copied = document.execCommand("copy");
    } finally {
      textarea.remove();
    }

    if (!copied) {
      throw new Error("Clipboard access is unavailable.");
    }
  }

  async copyAll() {
    try {
      await this._copyText(this.transcript);
      this.copiedAll = true;
      setTimeout(() => { this.copiedAll = false; }, 2000);
    } catch (error) {
      console.error("Could not copy transcript:", error);
      window.alert("Could not copy the transcript. Please select and copy it manually.");
    }
  }

  async copyParagraph(text, index) {
    try {
      await this._copyText(text);
      this.copiedIndex = index;
      setTimeout(() => { this.copiedIndex = -1; }, 2000);
    } catch (error) {
      console.error("Could not copy paragraph:", error);
      window.alert("Could not copy the paragraph. Please select and copy it manually.");
    }
  }

  downloadTranscript() {
    const blob = new Blob([this.transcript], {
      type: "application/msword",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${this.fileName.split(".")[0]}_transcript.doc`;
    a.click();
  }

  displayResults() {
    if (this.transcript.length > 0) {
      return html`
        <div class="action-bar">
          <button class="btn-download" @click=${this.downloadTranscript}>Download Transcript</button>
          <button class="btn-copy-all ${this.copiedAll ? "copied" : ""}" @click=${this.copyAll}>
            ${this.copiedAll ? "✓ Copied" : "Copy All"}
          </button>
        </div>
        <section>
          <div class="section-label">Transcript</div>
          ${this.transcript.split(/\n\n+/).filter(Boolean).map((para, i) => html`
            <div class="para-block">
              <button
                class="copy-btn ${this.copiedIndex === i ? "copied" : ""}"
                @click=${() => this.copyParagraph(para, i)}
              >
                ${this.copiedIndex === i
                  ? html`<span>✓ Copied</span>`
                  : html`<span>Copy</span>`}
              </button>
              ${para}
            </div>
          `)}
        </section>
        ${
          this.summary
            ? html` <section>Summary: ${this.summary}</section>`
            : null
        }
        ${
          this.topics.length > 0
            ? html` <section>
              Topics:
              ${
                this.topics &&
                this.topics.map((topic) => html`<div>${topic}</div>`)
              }
            </section>`
            : null
        }
        ${
          this.diarize
            ? html`<section>
              ${
                this.diarize &&
                this.diarize.map((speaker) => {
                  return html`<div class="diarize-section">${speaker}</div>`;
                })
              }
            </section>`
            : null
        }
      `;
    } else {
      return null;
    }
  }

  render() {
    return html`<div>${this.displayResults()}</div>`;
  }
}

customElements.define("app-transcript", AppTranscript);
