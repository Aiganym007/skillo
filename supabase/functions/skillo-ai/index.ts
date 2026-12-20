
import { withSupabase } from "npm:@supabase/server@1";
import { GoogleGenAI } from "npm:@google/genai";

export default {
  fetch: withSupabase({ auth: "user" }, async (req) => {
    if (req.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405 }
      );
    }

    let body;

    try {
      body = await req.json();
    } catch {
      return Response.json(
        { error: "Invalid request" },
        { status: 400 }
      );
    }

    const message =
      typeof body?.message === "string"
        ? body.message.trim()
        : "";

    if (!message || message.length > 2000) {
      return Response.json(
        { error: "Message must contain 1–2000 characters" },
        { status: 400 }
      );
    }

    const languages: Record<string, string> = {
      en: "English",
      ru: "Russian",
      kk: "Kazakh",
    };

    const selectedLanguage = languages[
      String(body?.language)
    ] || "English";

    const apiKey = Deno.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      return Response.json(
        { error: "AI service is not configured" },
        { status: 503 }
      );
    }

    try {
      const ai = new GoogleGenAI({ apiKey });

      const response = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",

        system_instruction: `
          You are Skillo AI, a friendly university
          student community assistant.

          Skillo helps students find friends,
          share skills, discover activities,
          organize meetups and achieve learning goals.

          You can help students with:
          - Skill development
          - Learning plans
          - Finding people with common interests
          - Meetup ideas
          - Communication advice
          - Using the Skillo platform

          Always respond in ${selectedLanguage}.
          Keep answers practical, friendly and concise.
          Do not invent actual users, meetings or
          database records.
          Do not claim to have accessed private data.
          Do not request sensitive personal information.
        `,

        input: message,

        store: false,

        generation_config: {
          max_output_tokens: 1000,
        },
      });

      const reply = response.output_text?.trim();

      if (!reply) {
        return Response.json(
          { error: "No AI response received" },
          { status: 502 }
        );
      }

      return Response.json({ reply });

    } catch (error) {
      const status = (error as { status?: number })?.status;

      if (status === 429) {
        return Response.json(
          { error: "AI usage limit reached" },
          { status: 429 }
        );
      }

      return Response.json(
        { error: "AI service is temporarily unavailable" },
        { status: 502 }
      );
    }
  }),
};
