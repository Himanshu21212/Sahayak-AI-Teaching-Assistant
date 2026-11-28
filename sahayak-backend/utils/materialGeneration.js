import { getOpenAI } from "./openaiClient.js";

export function lessonBudget(duration, language) {
  const [words, tokens] = duration <= 20 ? [250, 850]
    : duration <= 45 ? [450, 1400]
    : duration <= 90 ? [600, 1850] : [700, 2200];

  return {
    words,
    tokens: language === "Hindi"
      ? Math.ceil(tokens * 1.2)
      : tokens
  };
}

export class GenerationError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

export async function generateMaterial({
  prompt,
  tokens,
  parse,
  json = false,
  client = getOpenAI()
}) {
  for (const model of ["sarvam-105b-conversations", "gemma4"]) {
    let completion;

    try {
      completion = await client.chat.completions.create({
        model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: tokens,
        temperature: json ? 0.25 : 0.4,
        ...(json ? {
          response_format: { type: "json_object" }
        } : {})
      }, {
        maxRetries: 0,
        timeout: 30000
      });
    } catch (error) {
      console.warn("Material generation provider error", {
        model,
        status: error.status
      });

      if (error.status === 402 || error.status === 429) {
        throw new GenerationError(
          "AI usage limit or rate limit reached. Please wait or check the account balance.",
          429
        );
      }

      if (
        model === "sarvam-105b-conversations" &&
        [400, 404, 502, 503].includes(error.status)
      ) continue;

      throw new GenerationError(
        "The AI service is temporarily unavailable. Please try again."
      );
    }

    const choice = completion.choices?.[0];
    const reason = choice?.finish_reason;

    console.info("Material generation usage", {
      model,
      finishReason: reason,
      inputTokens: completion.usage?.prompt_tokens,
      outputTokens: completion.usage?.completion_tokens
    });

    if (reason === "content_filter" || choice?.message?.refusal) {
      throw new GenerationError(
        "The AI could not generate material for this topic. Please revise the topic.",
        422
      );
    }

    const content = choice?.message?.content;

    if (
      typeof content !== "string" ||
      !content.trim() ||
      reason === "length"
    ) continue;

    try {
      const result = parse ? parse(content.trim()) : content.trim();
      if (result) return result;
    } catch {
      // Retry malformed responses with the fallback model.
    }
  }

  throw new GenerationError(
    "The AI did not return a complete result. Please try again with a shorter topic or duration."
  );
}
