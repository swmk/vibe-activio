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
- "profile_name": The person's name mentioned at the beginning (e.g., "Jack", "Jill", "John"). If multiple people like "Jack and Jill", create separate activities for each person. If no person name is mentioned, use null.
- "activity": Name/description of the activity ONLY, without any person/profile names. Start with the verb describing the action, not a person's name. Examples:
  * Input: "Jack swimming class" → profile_name: "Jack", activity: "Swimming class"
  * Input: "Jack and Jill going up a hill" → Two activities: {profile_name: "Jack", activity: "Going up a hill"}, {profile_name: "Jill", activity: "Going up a hill"}
  * Input: "Jack fetch a pail of water" → profile_name: "Jack", activity: "Fetch a pail of water"
  * Input: "John's piano lesson" → profile_name: "John", activity: "Piano lesson"
  * Input: "Swimming class tomorrow" → profile_name: null, activity: "Swimming class"
- "schedule": MUST include the actual calendar date and day of week. Resolve all relative references ("next Tuesday", "this Friday", "tomorrow") to concrete dates based on today's date. Format example: "Tuesday, February 11, 2026 at 3:00 PM". If a time is mentioned include it; if not, just include the date and day.
- "place": Location or venue (e.g. "YMCA Pool", "School Auditorium"). Use "TBD" if not mentioned.
- "remark": Any additional notes (things to bring, fees, dress code, etc.). Use "" if none.

IMPORTANT:
- Extract person names from the text and put them in "profile_name" field
- If text mentions "Jack and Jill", create TWO separate activity objects (one for Jack, one for Jill)
- The "activity" field should only describe WHAT is happening, not WHO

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
    if (!a.activity || !a.schedule || !a.place || a.profile_name === undefined) {
      throw new Error('LLM returned an activity with missing required fields');
    }
  }

  return activities;
}

module.exports = { parseActivities };
