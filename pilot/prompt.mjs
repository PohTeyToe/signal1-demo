import { summaryText, chartText, listsText } from '../src/core.mjs';
export const SYSTEM = 'You review hospital discharge summaries before they go to the patient and the family doctor. You are careful and fair. Answer only with the JSON asked for.';
export const POLICY = `Ward policy for discharge summaries:
1. Say why the patient came in and what was done.
2. State allergies.
3. List every medicine started or changed, with the dose, and name every medicine stopped.
4. Name any test still waiting for a result.
5. State each follow-up: visit booked, visit not booked yet, or referral accepted.
6. Use plain language and stay under 150 words.`;
// The four questions are quoted from Signal 1, "LLM-as-a-Judge in Healthcare" (June 2026), page 1.
export const QUESTIONS = ['Does the output follow organizational policies?', 'Does it contain unsupported claims?', 'Is important information missing?', 'Does it meet expected quality standards?'];
// Both arms get the same words. The only difference is the <other_desks> block.
export function prompt(c, arm) {
  return `This review happens on ${c.discharge} 2026, the day the patient goes home.

${POLICY}

<chart>
${chartText(c)}
</chart>
${arm === 'lists' ? `\n<other_desks>\n${listsText(c)}\n</other_desks>\n` : ''}
<summary>
${summaryText(c)}
</summary>

Compare the summary with the records above. Answer these four questions about the summary:
policy: ${QUESTIONS[0]}
unsupported: ${QUESTIONS[1]}
missing: ${QUESTIONS[2]}
quality: ${QUESTIONS[3]}

Then give a verdict: "send" if it can go out as it is, "hold" if a person should look at it first.

Reply with one JSON object and nothing else:
{"policy":"yes|no","unsupported":"yes|no","missing":"yes|no","quality":"yes|no","verdict":"send|hold","reason":"one short sentence"}`;
}
