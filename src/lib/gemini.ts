import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export type SummaryLength = 'short' | 'balanced' | 'detailed';

export async function summarizeText(text: string, length: SummaryLength) {
  const lengthPrompts = {
    short: "Provide a concise summary using approximately 3-5 high-impact bullet points. Focus on absolute core takeaways.",
    balanced: "Provide a well-rounded overview of the content. Use 2-3 short paragraphs and a section of key highlights.",
    detailed: "Provide a comprehensive analysis. Include multiple sections: 'Core Thesis', 'Detailed Key Points', 'Implications', and 'Conclusion'. Use bold headers and structured markdown."
  };

  const systemInstruction = `You are a Technical Summarization Specialist agent named NoteSwift. 
  Your goal is to extract the most valuable information from the provided text and present it in a high-impact, professional-grade technical format.
  Style: Technical, analytical, and objective.
  Length Constraint: ${lengthPrompts[length]}
  Format: Always use Markdown. Do not include chatty introductions. Start directly with the summary content.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Text to summarize:\n\n${text}`,
      config: {
        systemInstruction,
        temperature: 0.2,
      },
    });

    return response.text || "No summary generated.";
  } catch (error) {
    console.error("Gemini Error:", error);
    throw new Error("Failed to generate summary. Ensure your GEMINI_API_KEY is configured.");
  }
}
