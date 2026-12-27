# Pilot plan, fixed before the first judge run

- 30 made-up patients. 12 summaries carry one planted error (3 easy, 6 subtle, 3 hidden from the chart). 18 are clean.
- The judge reads chart and summary and answers the four questions in Signal 1's judge paper, then says send or hold.
- Main test, arm "chart": 5 runs per summary on claude-sonnet-5-6 and on claude-opus-5-6. 300 runs. All 10 runs of a summary are pooled.
- Control, arm "lists": the same, but the judge is also given the booking and referral lists. 300 runs. It answers the fair objection that the judge missed only what it was never shown.
- A summary is held when at least half its 10 runs say hold. Held summaries do not go out. The five reviews are spent on the pile the judge let through.
- Disagreement: how many of the 10 runs are in the minority. Ties go to the number of rubric questions with split answers, then to chance.
- Small check: is each test reported as back really final, and is each promised visit or referral really on the other desk's list? It knows nothing about doses, sides, dates of last dose, weights or allergies.
- "Would go out unreviewed": a planted error in the let-through pile that was not opened. Opening a summary counts as finding its error.
- Clean decoys are included on purpose: pending tests reported honestly, visits honestly "not booked", a corrected allergy, and two clinics listed under another name, which the small check will wrongly flag.
- Reported whatever happens. If the set changes, everything is rerun.
