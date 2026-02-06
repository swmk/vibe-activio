const OpenAI = require('openai');

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function buildSystemPrompt() {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return `You are an assistant that extracts school activity information from unstructured text.
Today's date is ${today}.
Given a message (email, WhatsApp, school notice), extract ALL activities mentioned into a JSON array.

Each activity object must have exactly these fields:
- "activity": Name/description of the activity (e.g. "Swimming Class", "Science Fair")
- "schedule": MUST include the actual calendar date and day of week. Resolve all relative references ("next Tuesday", "this Friday", "tomorrow") to concrete dates based on today's date. Format example: "Tuesday, February 11, 2026 at 3:00 PM". If a time is mentioned include it; if not, just include the date and day.
- "place": Location or venue (e.g. "YMCA Pool", "School Auditorium"). Use "TBD" if not mentioned.
- "remark": Any additional notes (things to bring, fees, dress code, etc.). Use "" if none.

Return a JSON object with a single key "activities" containing the array.
If no activities are found, return {"activities": []}.`;
}

async function parseActivities(text) {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: buildSystemPrompt() },
      { role: 'user', content: text },
    ],
  });

  const parsed = JSON.parse(response.choices[0].message.content);
  const activities = parsed.activities;

  if (!Array.isArray(activities)) {
    throw new Error('LLM did not return an activities array');
  }

  for (const a of activities) {
    if (!a.activity || !a.schedule || !a.place) {
      throw new Error('LLM returned an activity with missing required fields');
    }
  }

  return activities;
}

module.exports = { parseActivities };
