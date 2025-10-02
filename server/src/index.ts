import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());

const SPEECH_KEY = process.env.AZURE_SPEECH_KEY!;
const SPEECH_REGION = process.env.AZURE_SPEECH_REGION!;

// Health check
app.get("/health", (_req, res) => res.send("ok"));

// Exchange your subscription key for a short-lived token
app.get("/speech-token", async (_req, res) => {
  try {
    const r = await fetch(
      `https://${SPEECH_REGION}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": SPEECH_KEY,
          "Content-Type": "application/x-www-form-urlencoded",
          "Content-Length": "0",
        },
      }
    );
    if (!r.ok) {
      const text = await r.text();
      return res
        .status(500)
        .json({ error: "Failed to fetch token", details: text });
    }
    const token = await r.text();
    res.json({ token, region: SPEECH_REGION });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || String(err) });
  }
});

// Fetch ICE server configuration for WebRTC avatar connection
app.get("/ice-servers", async (_req, res) => {
  try {
    const r = await fetch(
      `https://${SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/avatar/relay/token/v1`,
      {
        method: "GET",
        headers: {
          "Ocp-Apim-Subscription-Key": SPEECH_KEY,
        },
      }
    );
    if (!r.ok) {
      const text = await r.text();
      return res
        .status(500)
        .json({ error: "Failed to fetch ICE servers", details: text });
    }
    const iceData = await r.json();
    res.json(iceData);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || String(err) });
  }
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () =>
  console.log(`Token server running on http://localhost:${port}`)
);
