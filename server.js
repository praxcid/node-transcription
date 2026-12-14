const config = require("./config.json");
const express = require("express");
// Prefer Node's built-in fetch (undici). node-fetch v2 raises false
// "Premature close" errors on chunked responses depending on how the network
// splits packets (seen behind Proxmox/container networking).
const fetch = globalThis.fetch ? globalThis.fetch.bind(globalThis) : require("node-fetch");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const DOCTORS_FILE = path.join(__dirname, "doctors.json");
const MAX_DEEPGRAM_RETRIES = 2;
const RETRYABLE_DEEPGRAM_ERROR_CODES = new Set([
  "ERR_STREAM_PREMATURE_CLOSE",
  "ECONNRESET",
  "ETIMEDOUT",
  "UND_ERR_SOCKET",
]);

async function fetchDeepgramTranscription(url, options) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`Deepgram ${response.status}: ${errBody}`);
      }
      return await response.json();
    } catch (error) {
      // undici wraps network errors as TypeError("fetch failed") with the code on `cause`.
      const errorCode =
        error && typeof error === "object" ? error.code || error.cause?.code : null;
      const prematureClose =
        error instanceof Error &&
        (error.message.includes("Premature close") ||
          String(error.cause?.message || "").includes("other side closed"));
      if (
        attempt >= MAX_DEEPGRAM_RETRIES ||
        (!RETRYABLE_DEEPGRAM_ERROR_CODES.has(errorCode) && !prematureClose)
      ) {
        throw error;
      }
      console.warn(`Deepgram response stream closed unexpectedly; retry ${attempt + 1}/${MAX_DEEPGRAM_RETRIES}.`);
      await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** attempt)));
    }
  }
}

function loadDoctors() {
  try {
    return JSON.parse(fs.readFileSync(DOCTORS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveDoctors(doctors) {
  fs.writeFileSync(DOCTORS_FILE, JSON.stringify(doctors, null, 2));
}

const port = process.env.API_PORT || 8080;
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const app = express();

app.use(express.static(path.join(__dirname, "static")));
app.use(express.json());

app.get("/api/doctors", (req, res) => {
  res.json(loadDoctors());
});

app.put("/api/doctors", (req, res) => {
  const doctors = req.body;
  if (!Array.isArray(doctors)) return res.status(400).json({ err: "Expected an array" });
  saveDoctors(doctors);
  res.json({ ok: true });
});

app.get("/api/models", async (req, res) => {
  try {
    const response = await fetch("https://api.deepgram.com/v1/models", {
      headers: { Authorization: `Token ${config.dgKey}` },
    });
    if (!response.ok) throw new Error(`Deepgram responded with ${response.status}`);
    const data = await response.json();
    res.send(data);
  } catch (err) {
    res.status(500).send({ err: err.message });
  }
});

app.post("/api", upload.single("file"), async (req, res) => {
  const { body = {}, file } = req;
  const { url, features, model, version, keyterms } = body;
  let dgFeatures = {};
  let dgRequest = null;

  try {
    try {
      dgFeatures = JSON.parse(features || "{}");
    } catch {
      return res.status(400).json({ err: "Features must be valid JSON." });
    }
    if (!dgFeatures || typeof dgFeatures !== "object" || Array.isArray(dgFeatures)) {
      return res.status(400).json({ err: "Features must be a JSON object." });
    }
    if (typeof model !== "string" || !model.trim()) {
      return res.status(400).json({ err: "A model is required." });
    }

    // Normalize feature flags to avoid conflicting or missing dependent options.
    const dgOptions = { ...dgFeatures };
    if (dgOptions.paragraphs && !Object.prototype.hasOwnProperty.call(dgOptions, "punctuate")) {
      dgOptions.punctuate = true;
    }
    if (dgOptions.smart_format) {
      delete dgOptions.punctuate;
      delete dgOptions.paragraphs;
      delete dgOptions.numerals;
    }

    // validate the URL for a URL request
    if (url) {
      dgRequest = { url };
    }

    // get file buffer for a file request
    if (file) {
      const { mimetype, buffer } = file;
      dgRequest = { buffer, mimetype };
    }

    if (!dgRequest) {
      throw Error(
        "Error: You need to choose a file to transcribe your own audio."
      );
    }

    let keytermList = [];
    try {
      keytermList = keyterms ? JSON.parse(keyterms) : [];
    } catch {
      return res.status(400).json({ err: "Keyterms must be valid JSON." });
    }
    if (!Array.isArray(keytermList) || keytermList.some((term) => typeof term !== "string")) {
      return res.status(400).json({ err: "Keyterms must be an array of strings." });
    }

    // Build query params manually so keyterm is repeated per term (?keyterm=a&keyterm=b)
    const params = new URLSearchParams();
    params.set('model', model);
    if (version) params.set('version', version);
    for (const [k, v] of Object.entries(dgOptions)) {
      if (v !== undefined && v !== null) params.set(k, String(v));
    }
    keytermList.forEach((term) => params.append('keyterm', term));

    const dgApiUrl = `https://api.deepgram.com/v1/listen?${params}`;
    const dgHeaders = { Authorization: `Token ${config.dgKey}` };

    const dgFetchOpts = dgRequest.url
      ? { method: 'POST', headers: { ...dgHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ url: dgRequest.url }) }
      : { method: 'POST', headers: { ...dgHeaders, 'Content-Type': dgRequest.mimetype }, body: dgRequest.buffer };

    const transcription = await fetchDeepgramTranscription(dgApiUrl, dgFetchOpts);

    const dgRequestLog = dgRequest.url ? { url: dgRequest.url } : { mimetype: dgRequest.mimetype };
    res.send({ model, version, dgRequest: dgRequestLog, dgFeatures, transcription });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.log(err, dgRequest, {
      ...dgFeatures,
      version,
      model,
    });

    // handle error
    res.status(500).send({ err: err.message ? err.message : err });
  }
});

app.listen(port, "0.0.0.0", () =>
  console.log(`Starter app running at http://localhost:${port}`)
);
