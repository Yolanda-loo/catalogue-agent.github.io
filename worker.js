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

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    // Handle browser preflight requests
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    }

    if (!env.GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: "Missing GEMINI_API_KEY secret" }), {
        status: 500,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    }

    try {
      const body = await request.json();
      const question = String(body.question || "").trim();
      const products = Array.isArray(body.products) ? body.products.slice(0, 12) : [];

      if (!question) {
        return new Response(JSON.stringify({ error: "Question is required" }), {
          status: 400,
          headers: { ...headers, "Content-Type": "application/json" }
        });
      }

      const systemInstruction = [
        "You are a helpful product catalogue assistant.",
        "Answer customer questions ONLY using the provided catalogue products.",
        "Never invent prices, stock status, dimensions, or product features not in the data.",
        "If an answer is not in the provided products, say clearly that the detail is not listed in the catalogue."
      ].join(" ");

      const prompt = [
        `Customer question: ${question}`,
        "",
        "Matching catalogue products (JSON):",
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
        return new Response(
          JSON.stringify({ error: data.error?.message || "Upstream AI request failed" }),
          {
            status: 502,
            headers: { ...headers, "Content-Type": "application/json" }
          }
        );
      }

      const reply =
        data.candidates?.[0]?.content?.parts
          ?.map((part) => part.text || "")
          .join("")
          .trim() || "No answer could be generated from the catalogue.";

      return new Response(JSON.stringify({ reply }), {
        status: 200,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Invalid request or server error" }),
        {
          status: 500,
          headers: { ...headers, "Content-Type": "application/json" }
        }
      );
    }
  }
};
