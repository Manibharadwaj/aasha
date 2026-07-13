// The AI brain: turns messy human messages into structured incident JSON.
// Powered by GLM (Zhipu) via its OpenAI-compatible API.
const GLM_URL = 'https://api.z.ai/api/coding/paas/v4/chat/completions';
const MODEL = process.env.GLM_MODEL || 'glm-5.1';

async function glm(system, user, maxTokens) {
  const res = await fetch(GLM_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GLM_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      thinking: { type: 'disabled' }, // fast responses for real-time triage
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`GLM ${res.status}: ${JSON.stringify(data).slice(0, 200)}`);
  return data.choices[0].message.content || '';
}

const CLASSIFY_SYSTEM = `You are Aasha, a disaster-response triage agent reading messages
from a relief coordination Slack channel. Classify each message.

Return ONLY valid JSON, no prose:
{
  "is_incident": true|false,
  "type": "rescue"|"medical"|"food_water"|"shelter"|"other",
  "severity": "critical"|"high"|"medium"|"low",
  "location": "<best-guess place name or null>",
  "people_affected": <number or null>,
  "needs": ["<short need>", ...],
  "summary": "<one line>"
}
is_incident=false for chatter, questions, acknowledgements, status updates.
severity=critical if life-threatening (trapped, medical emergency, drowning).`;

async function classifyMessage(text) {
  if (!text || text.trim().length < 3) return null;
  try {
    const raw = await glm(CLASSIFY_SYSTEM, text, 500);
    return JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  } catch (e) {
    console.error('classify error:', e.message);
    return null;
  }
}

async function writeSitrep(incidents) {
  if (!incidents.length) return 'All clear — no open incidents. ✅';
  return glm(
    'You are Aasha, a disaster-response coordinator. Write a crisp situation report (5-8 lines max) from the open incidents JSON: lead with the most critical, group by area, end with the single most urgent unmet need. Plain text, no markdown headers.',
    JSON.stringify(incidents),
    600
  );
}

module.exports = { classifyMessage, writeSitrep };
