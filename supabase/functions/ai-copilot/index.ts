// Supabase Edge Function: Progressive Live LLM Gateway for SkillIntel AI Copilot
// Uses project secrets (OPENAI_API_KEY or LOVABLE_API_KEY) when configured.
// Returns 503 if unconfigured so the frontend transparently falls back to its verified deterministic engine.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CopilotPayload {
  message: string;
  role?: string;
  careerStage?: string | null;
  contextSummary?: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as CopilotPayload;
    const message = (body?.message || "").trim();
    if (!message) {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    const gatewayKey = Deno.env.get("LOVABLE_API_KEY") || openAiKey;
    const endpoint = Deno.env.get("COPILOT_LLM_BASE_URL") || "https://api.openai.com/v1/chat/completions";
    const model = Deno.env.get("COPILOT_LLM_MODEL") || "gpt-4o-mini";

    if (!gatewayKey) {
      return new Response(
        JSON.stringify({
          error: "Live LLM key not configured on Edge Function; using deterministic fallback.",
        }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const systemPrompt = [
      "You are SkillIntel AI Career Assistant.",
      "Follow strict Data Integrity rules: never invent GPA, marks, test scores, or salary figures not present in the provided user context.",
      `Active Role: ${body.role || "student"} | Career Stage: ${body.careerStage || "student"}.`,
      "If the user is a student or job_seeker, never disclose institutional cohort rosters or other students' PII.",
      body.contextSummary ? `Verified Context:\n${body.contextSummary}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const messages = [
      { role: "system", content: systemPrompt },
      ...(Array.isArray(body.history) ? body.history.slice(-6) : []),
      { role: "user", content: message },
    ];

    const llmRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${gatewayKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 700,
      }),
    });

    if (!llmRes.ok) {
      return new Response(JSON.stringify({ error: `Upstream LLM error (${llmRes.status})` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const completion = await llmRes.json();
    const reply = completion?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return new Response(JSON.stringify({ error: "Empty completion from LLM" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ reply, provider: model }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Internal error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
