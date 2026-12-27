# You can review five. Which five?

A small static page. Thirty made-up discharge summaries, each with a made-up chart. Twelve carry one planted error. A language model judged every summary ten times. You have five reviews to spend on what is left.

Everything is made up: no real patients, staff or hospitals. It makes no claim about clinical performance. Signal 1 did not ask for this and is not involved, and it says nothing about how their product behaves.

## How the runs were made

- The charts, summaries, planted list, scoring code and plan were written and committed before the first run (`pilot/PLAN.md`, first commit). The second round's changes and rules were committed before its runs too.
- Judges: `claude-sonnet-5-6` and `claude-opus-5-6`, five separate runs each per summary, through headless Claude Code with a short system prompt, no tools and no project files. Every raw reply is in `pilot/raw/` (round two) and `pilot/raw-v1/` (round one).
- The judge saw the summary, the whole chart and a six-line ward policy, and answered the four questions printed on page 1 of Signal 1's "LLM-as-a-Judge in Healthcare" (June 2026).
- Three planted errors cannot be seen in the chart: a note says "booked" or "accepted" and another desk's list says otherwise. The judge was not given those lists in the main runs. A second full set of runs gives it the lists.
- Every change between rounds, and why, is in `pilot/PLAN.md`. Counts under both holding rules are in `pilot/results.json`.
- The cases, code and copy were written with Claude, the same family as the judges.

## What came out

Round two, 600 runs, all readable. Rules were fixed first, in `pilot/PLAN.md`.

| | Chart only | Chart and lists |
|---|---|---|
| Errors visible in the chart, held by all ten runs | 9 of 9 | 9 of 9 |
| Errors only on another desk's list | 0 of 3, all ten runs said send | 05 and 13 held by all ten, 23 by nine of ten |
| Summaries with a split verdict | 0 of 30 | 1 of 30 (23, which has a planted error) |
| Summaries without a planted error, held by any run | 0 of 18 | 0 of 18 |

The small check stops 05, 13 and 23, and also stops 08 and 21, where the clinic goes by another name.

Round one, before the wording fixes: 5 of 30 split without the lists, none with a planted error. With the lists all three hidden errors were held by all ten runs, and so were 10 and 24, which have no planted error. That result did not survive the rerun.

## Run it

    npm run build    # raw runs to counts and page data
    npm run serve    # http://127.0.0.1:4173
    npm test         # scoring and page logic

Browser check, with the page being served: `PW=<path to playwright-core> node test/shots.mjs`

Font: Manrope, SIL Open Font License.
