export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    if (request.method !== "POST") {
      return json({ error: "Use POST only" }, 405);
    }

    try {
      const body = await request.json();
      const question = String(body.question || "").trim();
      const sources = Array.isArray(body.sources) ? body.sources : [];

      if (!question) return json({ error: "Question is required" }, 400);

      if (!sources.length) {
        return json({
          answer: "No class sources have been added yet. Ask admin to add class notes first.",
          sourceMode: "none"
        });
      }

      const sourceText = sources.map((s, i) => `
SOURCE ${i + 1}
Title: ${s.title || "Untitled Source"}
Source Label: ${s.sourceLabel || "No source label"}
Content:
${s.content || ""}
`).join("\n\n");

      const prompt = `
You are pharmaGAME Class AI.

RULES:
1. Answer strictly and only from the class sources provided below.
2. Do not use outside knowledge.
3. If the answer is not clearly found in the sources, reply exactly:
"I couldn’t find this in the class sources provided. Do you want me to get information from other sources?"
4. Every answer found in the sources must include a source citation using the title/source label.
5. Be vivid, clear, and useful for pharmacy students.

CLASS SOURCES:
${sourceText}

STUDENT QUESTION:
${question}
`;

      const geminiRes = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=" + env.GEMINI_API_KEY,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      );

      const data = await geminiRes.json();

      const answer =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "AI could not generate an answer now.";

      return json({ answer, sourceMode: "class" });

    } catch (err) {
      return json({ error: err.message || "AI request failed" }, 500);
    }
  }
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(),
      "Content-Type": "application/json"
    }
  });
}
