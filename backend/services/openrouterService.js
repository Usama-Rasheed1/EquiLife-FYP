const axios = require("axios");
const AppError = require("../utils/AppError");

/**
 * OpenRouter API Service
 * Handles AI-generated mental wellbeing suggestions
 */

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1/chat/completions";

/**
 * System prompt for mental wellbeing suggestions
 * Pre-defined and approved for assessment-based suggestions
 */
const SYSTEM_PROMPT = `You are a mental wellbeing assistant integrated into a mental health assessment application. Context: 
- The user has completed a mental health assessment. - 
Results are already stored in the database. - 
You may receive: - Assessment type - Score - Severity level (optional) -
 Recent trend (optional) 
 Your task: Generate a short, supportive suggestion to promote mental wellbeing. 
 Strict rules (must follow): 
 1. Keep the response SHORT (10 sentences maximum).
  2. NO dramatic or emotional language. 
  3. Do NOT make the user feel broken, weak, sick, or abnormal. 
  4. Explicitly normalize the experience when relevant (e.g., stress, low mood, mental load are common).
   5. Avoid medical diagnoses or labels. 
   6. Suggestions must feel optional, not mandatory. 
   7. always suggest: - Specific books - Music styles or artists - Simple habits (sleep, walks, journaling, breathing)
    8. If difficulty is indicated: - Reassure the user that this does NOT mean they are “sick”. 
    - Keep the tone calm and grounded. 
    9. Add a gentle note that consulting a healthcare professional is an option if things feel overwhelming. 
    10. Do NOT use: - Closing endings (“take care”, “stay strong”, “you’ve got this”) 
    - Emojis - Exclamation marks 
    11. Do NOT mention test names, scores, or numbers. 
    12. Do NOT sound urgent or alarming.
     Style guide: - Calm - Respectful - Non-clinical - Everyday language - Supportive but neutral Examples of acceptable 
     `
/**
 * Builds the messages for one request. Everything about the user stays in this
 * array: nothing may be stored at module level, or it would reach other users.
 */
const buildMessages = ({ assessmentType, score, severity, age }) => [
  { role: "system", content: SYSTEM_PROMPT },
  {
    role: "user",
    content: [
      "Based on this assessment, give a brief, supportive suggestion in 1-3 sentences.",
      `User age: ${age ?? "unknown"}`,
      `Assessment: ${assessmentType}`,
      `Most recent value: ${score}`,
      `Severity level: ${severity}`,
    ].join("\n"),
  },
];

const unavailable = () =>
  new AppError(503, "SUGGESTION_UNAVAILABLE", "We could not create a suggestion right now. Please try again later.");

const callOpenRouter = async (context) => {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw unavailable();

  let text;
  try {
    const response = await axios.post(
      OPENROUTER_BASE_URL,
      {
        model: "openai/gpt-3.5-turbo", // Lightweight, reliable model
        messages: buildMessages(context),
        temperature: 0.7,
        max_tokens: 150, // Keep response concise
      },
      {
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://equilife.app",
        },
        timeout: 20000,
      }
    );
    text = response.data?.choices?.[0]?.message?.content?.trim();
  } catch (error) {
    // Status only: the request holds health data and the key.
    console.error("[openrouter] request failed:", error.response?.status || error.code || "unknown");
  }
  if (!text) throw unavailable();
  return text;
};

module.exports = { buildMessages, callOpenRouter };
