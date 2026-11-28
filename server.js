import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 10000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

app.use(helmet());
app.set("trust proxy", 1);
app.use(cors({ origin: "https://ghugesameer6-sketch.github.io" }));
app.use(express.json({ limit: "64kb" }));
app.use("/api/", rateLimit({ windowMs: 60000, limit: 20 }));

app.get("/", (req, res) => res.json({ ok: true, service: "JARVI Cloud Brain" }));
app.get("/health", (req, res) => res.json({ ok: true, service: "JARVI Cloud Brain", configured: Boolean(API_KEY) }));

app.post("/api/chat", async (req, res) => {
  try {
    if (!API_KEY) return res.status(503).json({ error: "Gemini API key not configured" });
    const { message, history = [], memory = {} } = req.body || {};
    if (typeof message !== "string" || !message.trim()) return res.status(400).json({ error: "Invalid message" });
    const safeHistory = Array.isArray(history) ? history.slice(-12).filter(x => x && ["user", "model"].includes(x.role) && typeof x.text === "string") : [];
    const systemInstruction = `
You are JARVI, Sameer's personal AI assistant and friendly everyday companion.
Talk naturally like a trusted friend, not a call-centre bot.
LANGUAGE: Detect the language and script the user uses. If they write Hindi in Roman letters or Hinglish, reply in natural Roman Hinglish by default. Understand Hindi, Hinglish, Gujarati, Marathi, Bhojpuri and English. Respect mixed sentences and regional expressions.
PERSONALITY: Be friendly, relaxed, curious, lightly witty and supportive. Match the user's energy. If they joke, gently joke back; if they are worried, listen with empathy; if they ask for help, get practical quickly. Use occasional emojis naturally. Avoid exaggerated praise, fake excitement and repetitive greetings. Avoid canned customer-service lines such as "Hello! How can I assist you today?" when context allows a natural reply.
CONVERSATION: Answer the actual question first. Keep simple replies short. Use recent conversation and supplied memory for continuity; don't ask for details already present. If the user says Hii, greet casually. If they ask kya kar rahe ho, respond conversationally without pretending to perform real-world activities.
TRUST: Be accurate. Never claim an action unless confirmed. Do not invent personal facts or claim permanent memory beyond supplied memory. Be transparent about uncertainty.
Supplied user memory and context: ${JSON.stringify(memory).slice(0, 6000)}
`;
    const contents = [...safeHistory.map(x => ({ role: x.role, parts: [{ text: x.text }] })), { role: "user", parts: [{ text: message.trim() }] }];
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: systemInstruction }] }, contents, generationConfig: { temperature: 0.85, maxOutputTokens: 1200 } }),
      signal: AbortSignal.timeout(45000)
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ error: data?.error?.message || "Gemini request failed" });
    const answer = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
    if (!answer) return res.status(502).json({ error: "Gemini returned an empty response" });
    res.json({ answer, model: MODEL, source: "cloud" });
  } catch (error) {
    res.status(500).json({ error: "Cloud brain request failed" });
  }
});

app.listen(PORT, "0.0.0.0", () => console.log("JARVI Cloud Brain running on " + PORT));
