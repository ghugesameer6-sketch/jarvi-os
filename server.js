
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 10000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

app.use(helmet());
app.use(cors({
  origin: "https://ghugesameer6-sketch.github.io"
}));
app.use(express.json({ limit: "64kb" }));
app.use("/api/", rateLimit({
  windowMs: 60000,
  limit: 20
}));

app.get("/", (req, res) => {
  res.json({ ok: true, service: "JARVI Cloud Brain" });
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "JARVI Cloud Brain",
    configured: Boolean(API_KEY)
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(503).json({
        error: "Gemini API key not configured"
      });
    }

    const { message, history = [], memory = {} } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Invalid message" });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-12).filter(item =>
          item &&
          ["user", "model"].includes(item.role) &&
          typeof item.text === "string"
        )
      : [];

    const systemInstruction = `
You are JARVI, an intelligent personal AI assistant.
Understand Hindi, Hinglish, Gujarati, Marathi, Bhojpuri and English.
Respond naturally in the user's language.
Be accurate, friendly and practical. Never invent actions.
Remember relevant user information from the supplied memory.
User memory: ${JSON.stringify(memory).slice(0, 6000)}
`;

    const contents = [
      ...safeHistory.map(item => ({
        role: item.role,
        parts: [{ text: item.text }]
      })),
      {
        role: "user",
        parts: [{ text: message.trim() }]
      }
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1200
          }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: data?.error?.message || "Gemini request failed"
      });
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      return res.status(502).json({
        error: "Gemini returned an empty response"
      });
    }

    res.json({
      answer,
      model: MODEL,
      source: "cloud"
    });

  } catch (error) {
    res.status(500).json({
      error: "Cloud brain request failed"
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("JARVI Cloud Brain running on " + PORT);
});

