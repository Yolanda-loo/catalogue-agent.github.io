const ALLOWED_ORIGINS = new Set([
  "https://yolanda-loo.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500"
]);

function corsHeaders(origin) {
  const allowedOrigin = ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://yolanda-loo.github.io";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function jsonResponse(payload, status, origin) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json"
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, origin);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ error: "Server missing GEMINI_API_KEY secret" }, 500, origin);
    }

    try {
      const body = await request.json();
      const question = String(body.question || "").trim();
      const products = Array.isArray(body.products) ? body.products.slice(0, 12) : [];

      if (!question) {
        return jsonResponse({ error: "Question is required" }, 400, origin);
      }

      const systemInstruction = [
        "You are a helpful product catalogue assistant.",
        "Answer customer questions ONLY using the provided catalogue products.",
        "Never invent prices, stock status, dimensions, or features not present in the data.",
        "If an answer is not in the provided products, state clearly that the detail is not listed in the catalogue."
      ].join(" ");

      const prompt = [
        `Customer question: ${question}`,
        "",
        "Provided catalogue products (JSON):",
        JSON.stringify(products, null, 2)
      ].join("\n");

      const model = env.GEMINI_MODEL || "gemini-2.5-flash";
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

      const apiResponse = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }]
            }
          ]
        })
      });

      const data = await apiResponse.json();

      if (!apiResponse.ok) {
        return jsonResponse(
          { error: data.error?.message || "Upstream AI request failed" },
          502,
          origin
        );
      }

      const reply =
        data.candidates?.[0]?.content?.parts
          ?.map((part) => part.text || "")
          .join("")
          .trim() || "No answer could be generated from the catalogue.";

      return jsonResponse({ reply }, 200, origin);
    } catch (err) {
      return jsonResponse({ error: "Invalid request payload or server error" }, 500, origin);
    }
  }
};
