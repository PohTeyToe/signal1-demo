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

# Second round, fixed before its first run

The first round is kept in `raw-v1/` and `results-v1.json`. The second round replaces it everywhere on the page. All 600 runs are done again.

## Changed, and why

- **Date leak.** The tool's own "today's date" line is switched off, and the prompt gives the discharge date as the day of the review.
- **Same words in both arms.** "Compare the summary with the records above" replaces two different sentences. The only difference between arms is the block with the lists.
- **Policy lines 3 and 5.** A stopped medicine no longer needs a dose, because the charts have none. A referral that was accepted now counts as a stated follow-up. The judge was right to complain under the old lines (04, 15).
- **Lists.** One line, the same for every patient, says home services set visit times later. Without it an accepted referral looked unbooked (04, 15).
- **Wording.** 04 "nothing was broken" went beyond a wrist X-ray. 10 left out the treatment. 15 left out "two visits a day". 24 said "allergy testing" where the chart says the clinic cleared it. 18's chart did not mention the fluids its summary mentions. 26 said "rest" where the chart says nothing by mouth.

## Kept on purpose

- The 12 planted errors, the lists themselves and the small check are unchanged.
- **10 and 24 stay as they are on the lists.** Both summaries say truthfully "not booked yet, the clinic will call", and the lists show no referral at that clinic. I did not plan this; the judge found it in the first round. No summary line is contradicted, so they are not counted as planted errors. If the judge holds them, that is counted as holding a summary with no planted error, and the page lets the visitor decide whether it deserved it.

## Rules, not to be changed after the runs

- **Held:** all ten runs say hold. Anything else stays in the pile for a person.
- **Split:** at least one run of the ten differs in its verdict.
- **Reviews on split votes:** split verdicts first, most divided first, then summaries with split answers, then chance.
- **Comparison:** the judge with the lists against the small check, by which planted errors each stops and which summaries without a planted error each stops.
- If the judge catches any of 05, 13 or 23 without the lists, or misses any with them, the main result does not hold as stated and the lead is told before the page is built.

## What happened

With the lists, 05 and 13 were held by all ten runs and 23 by nine: Sonnet's run 3 trusted the ward note. That meets the stop rule above, so I stopped and reconsidered before finishing the page. No run held 10 or 24 this time. Two of the changes could explain that and could not be told apart: the clearer policy line about follow-ups, and the new line on the lists about home services.

Decision after that: keep this data, no third round, and show both ways of being wrong.
