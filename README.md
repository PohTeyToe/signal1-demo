# You can review five. Which five?

A small static page. Thirty made-up discharge summaries, each with a made-up chart. Twelve carry one planted error. A language model judged every summary ten times. You have five reviews to spend on what is left.

Everything is made up: no real patients, staff or hospitals. It makes no claim about clinical performance. Signal 1 did not ask for this and is not involved, and it says nothing about how their product behaves.

## How the runs were made

- The charts, summaries, planted list, scoring code and plan were written and committed before the first run (`pilot/PLAN.md`, first commit).
- Judges: `claude-sonnet-5-6` and `claude-opus-5-6`, five separate runs each per summary, through headless Claude Code with a short system prompt, no tools and no project files. Every raw reply is in `pilot/raw/`.
- The judge saw the summary, the whole chart and a six-line ward policy, and answered the four questions printed on page 1 of Signal 1's "LLM-as-a-Judge in Healthcare" (June 2026).
- Three planted errors cannot be seen in the chart: a note says "booked" or "accepted" and another desk's list says otherwise. The judge was not given those lists in the main runs. A second full set of runs gives it the lists.
- Changes made after seeing the main runs are listed at the end of `pilot/PLAN.md`. Counts under both holding rules are in `pilot/results.json`.
- The cases, code and copy were written with Claude, the same family as the judges.

## What came out

600 runs, all readable.

| | Chart only | Chart and lists |
|---|---|---|
| Planted errors visible in the chart, held by all ten runs | 9 of 9 | 9 of 9 |
| Planted errors only on another desk's list, held by all ten runs | 0 of 3 (all ten said send) | 3 of 3 |
| Summaries with a split vote | 5 of 30, none with a planted error | 3 of 30, none with a planted error |
| Clean summaries held by all ten runs | 0 of 18 | 2 of 18 |

The small check stops the same three but also flags two clean summaries whose clinic goes by another name. The judge, given the lists, passed both of those.

## Run it

    npm run build    # raw runs to counts and page data
    npm run serve    # http://127.0.0.1:4173
    npm test         # scoring and page logic

Browser check, with the page being served: `PW=<path to playwright-core> node test/shots.mjs`

Font: Manrope, SIL Open Font License.
