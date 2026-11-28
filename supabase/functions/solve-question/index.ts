import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid authentication" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI service not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { imageBase64, mimeType, manualText, preferredDepth = "balanced", language = "en" } = await req.json();

    if (!imageBase64 && !manualText) {
      return new Response(JSON.stringify({ error: "No image or text provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (imageBase64) {
      if (typeof imageBase64 !== "string" || imageBase64.length > 14_000_000) {
        return new Response(JSON.stringify({ error: "Image too large or invalid" }), {
          status: 413,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (mimeType !== undefined && !ALLOWED_MIME.includes(mimeType)) {
        return new Response(JSON.stringify({ error: "Invalid image type" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }
    if (manualText !== undefined && (typeof manualText !== "string" || manualText.length > 10000)) {
      return new Response(JSON.stringify({ error: "Invalid text input" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const safeMimeType = mimeType && ALLOWED_MIME.includes(mimeType) ? mimeType : "image/jpeg";

    // Step 1: Extract text from image using vision model
    let extractedText = manualText || "";

    if (imageBase64 && !manualText) {
      const ocrResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are an expert OCR system. Your job is to extract ALL text from the image as accurately as possible.
Rules:
- Extract handwritten text, printed text, equations, diagrams with labels — everything
- For math equations, use standard notation (e.g., x^2, sqrt(x), fractions as a/b)
- Preserve the structure (numbered questions, sub-parts)
- If text is unclear, make your best guess and mark uncertain parts with [?]
- Output ONLY the extracted text, nothing else
- If you cannot read anything, respond with exactly: UNREADABLE`,
            },
            {
              role: "user",
              content: [
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${safeMimeType};base64,${imageBase64}`,
                  },
                },
                {
                  type: "text",
                  text: "Extract all text and questions from this image accurately.",
                },
              ],
            },
          ],
        }),
      });

      if (!ocrResponse.ok) {
        if (ocrResponse.status === 429) {
          return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (ocrResponse.status === 402) {
          return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings." }), {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const errText = await ocrResponse.text();
        console.error("OCR error:", ocrResponse.status, errText);
        return new Response(JSON.stringify({ error: "Failed to process image" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const ocrData = await ocrResponse.json();
      extractedText = ocrData.choices?.[0]?.message?.content?.trim() || "";

      if (!extractedText || extractedText === "UNREADABLE") {
        return new Response(JSON.stringify({
          extractedText: "",
          questions: [],
          answer: "",
          explanation: "",
          subject: "",
          unclear: true,
        }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Step 2: Solve all questions (supports multiple)
    const solveResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert academic tutor who solves questions across all subjects.

Given text that may contain ONE or MULTIPLE questions, you must:
- Match the user's explicitly requested answer depth (short, elaborate, detailed or step by step). If none is requested, follow their chosen default: ${["short","balanced","detailed"].includes(preferredDepth) ? preferredDepth : "balanced"}.
- Respond in the student's language when appropriate (locale code: ${String(language).slice(0,12)}). Preserve mathematical and technical notation accurately.
- Avoid irrelevant introductions, repeated points or unnecessarily long explanations.
1. Detect how many separate questions exist
2. For each question, identify the subject and provide the answer with explanation

You MUST use the provide_solutions tool to return your answer.

Rules:
- For math: show each calculation step
- For science: explain the concept, then apply it
- For essay/subjective questions: provide a well-structured response
- Use simple language suitable for students
- If the question is ambiguous, state the assumption instead of pretending it is certain`,
          },
          {
            role: "user",
            content: `Solve all questions found in this text:\n\n${extractedText}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "provide_solutions",
              description: "Provide solutions for all detected questions",
              parameters: {
                type: "object",
                properties: {
                  questions: {
                    type: "array",
                    description: "Array of solved questions. Use exactly one item if only one question is found.",
                    items: {
                      type: "object",
                      properties: {
                        questionText: { type: "string", description: "The question as extracted" },
                        subject: { type: "string", description: "The subject area (math, science, etc.)" },
                        answer: { type: "string", description: "The final answer" },
                        explanation: { type: "string", description: "Step-by-step explanation" },
                      },
                      required: ["questionText", "subject", "answer", "explanation"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["questions"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "provide_solutions" } },
      }),
    });

    if (!solveResponse.ok) {
      if (solveResponse.status === 429) {
        return new Response(JSON.stringify({
          extractedText,
          error: "Rate limit exceeded. Please try again in a moment.",
        }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await solveResponse.text();
      console.error("Solve error:", solveResponse.status, errText);
      return new Response(JSON.stringify({ extractedText, error: "Failed to solve question" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const solveData = await solveResponse.json();

    // Extract from tool call response
    const toolCall = solveData.choices?.[0]?.message?.tool_calls?.[0];
    let questions: Array<{ questionText: string; subject: string; answer: string; explanation: string }> = [];

    if (toolCall?.function?.arguments) {
      try {
        const parsed = JSON.parse(toolCall.function.arguments);
        questions = parsed.questions || [];
      } catch {
        const content = solveData.choices?.[0]?.message?.content || "";
        try {
          const parsed = JSON.parse(content);
          questions = parsed.questions || [];
        } catch {
          questions = [{ questionText: extractedText, subject: "General", answer: content, explanation: "" }];
        }
      }
    }

    // Backward-compatible: also set top-level fields from first question
    const first = questions[0] || { subject: "", answer: "", explanation: "" };

    return new Response(JSON.stringify({
      extractedText,
      subject: first.subject,
      answer: first.answer,
      explanation: first.explanation,
      questions,
      unclear: false,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("solve-question error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
