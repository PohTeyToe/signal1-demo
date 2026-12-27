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

## Changes made after the main runs

- **Holding rule on the page.** The plan held a summary when at least half its runs said hold. Three clean summaries landed on exactly 5 of 10, so the rule turned a tie into a decision and left only one split summary in the pile. The page holds a summary only when all ten runs say hold; split votes stay in the pile for a person. `results.json` reports both rules. The data, prompts and runs were not changed.
- **Known leak, not fixed.** The command line tool tells the model today's date. On patient 14 Sonnet held a clean summary five times because the visit date had passed. It has no planted error and the judge was not rerun.
- **"Clean" means no planted error, not perfect.** Several split votes were fair points about wording: two summaries stop a medicine without giving its dose (04, 15) and one leaves out the treatment given (10).
