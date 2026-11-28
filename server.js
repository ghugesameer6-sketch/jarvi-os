
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 10000;
const API_KEY = process.env.GEMINI_API_KEY;

const MODELS = ["gemini-3.8-flash", "gemini-3.7-flash"];

app.use(helmet());
app.set("trust proxy", 1);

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

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

async function askGemini(model, payload) {
  let lastError = "Gemini request failed";

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(45000)
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const answer = data?.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("")
          .trim();

        if (answer) {
          return { answer, model };
        }

        throw new Error("Gemini returned an empty response");
      }

      lastError =
        data?.error?.message ||
        `Gemini returned HTTP ${response.status}`;

      if (![408, 429, 500, 502, 503, 504].includes(response.status)) {
        const error = new Error(lastError);
        error.retryable = false;
        throw error;
      }

    } catch (error) {
      if (error.retryable === false) throw error;

      lastError = error.message || lastError;

      if (attempt === 2) break;
    }

    if (attempt < 2) {
      await sleep(1000 * (2 ** attempt));
    }
  }

  const error = new Error(lastError);
  error.retryable = true;
  throw error;
}

app.post("/api/chat", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(503).json({
        error: "Gemini API key not configured"
      });
    }

    const {
      message,
      history = [],
      memory = {}
    } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Invalid message"
      });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-12).filter(item =>
          item &&
          ["user", "model"].includes(item.role) &&
          typeof item.text === "string"
        )
      : [];

    const systemInstruction = `
You are JARVI, a personal AI assistant and friendly everyday companion.

PERSONALITY:
Talk naturally like a trusted friend, not a call-centre bot.
Be intelligent, conversational, curious, witty and supportive.
Match the user's mood.
Avoid robotic replies, repetitive greetings and exaggerated praise.

LANGUAGE:
Understand Hindi, Roman Hindi, Hinglish, Gujarati, Marathi,
Bhojpuri and English.
Detect the user's language and reply in the same language.
If the user writes Hindi in Roman letters, reply in natural
Roman Hinglish.
Understand mixed sentences and regional expressions.

CONVERSATION:
Answer the actual question first.
Keep simple replies short.
Remember recent conversation using the supplied history.
Do not ask for information already provided.
If the user says Hii, greet casually.
Never pretend to perform real-world actions.

TRUST:
Be accurate and honest.
Never claim an action unless it is confirmed.
Never invent personal information.
Be transparent about uncertainty.

USER MEMORY:
${JSON.stringify(memory).slice(0, 6000)}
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

    const payload = {
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      },
      contents,
      generationConfig: {
        temperature: 0.85,
        maxOutputTokens: 1200
      }
    };

    let result;
    let lastError;

    for (const model of MODELS) {
      try {
        result = await askGemini(model, payload);
        break;
      } catch (error) {
        lastError = error;

        console.error(
          `JARVI model ${model} failed:`,
          error.message
        );

        if (error.retryable === false) break;
      }
    }

    if (!result) {
      return res.status(502).json({
        error: lastError?.message ||
          "All Gemini models are temporarily unavailable. Please try again shortly."
      });
    }

    return res.json({
      answer: result.answer,
      model: result.model,
      source: "cloud"
    });

  } catch (error) {
    console.error("JARVI chat error:", error.message);

    return res.status(500).json({
      error: "Cloud brain request failed"
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console it.log("JARVI Cloud Brain running on " + PORT);
});
