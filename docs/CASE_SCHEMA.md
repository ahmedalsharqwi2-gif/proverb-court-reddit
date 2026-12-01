# Court of Mysteries: case schema (v1)

Source of truth: `MysteryCase` in `src/server/mystery/engine.ts`. Example: `src/server/mystery/merchant-chest.ts`.
Cases live on the server only. The client receives `toPublic(case)`, which strips answers, evidence details and the solution.

Fields: `id, title, subtitle, fiction, setting, intro, questionBudget, maxSupport, maxContradictions,
characters[{id,name,role,blurb}], evidence[{id,title,kind,glance,detail}], questions[{id,characterId,text,answer}],
verdicts[{id,text}], reasons[{id,text}], solution{verdictId, reasonId, decisive[refs], contradictions[{id,summary,pairs[[ref,ref]]}], truth, missed{ref:text}},
proverb{ar,en,note,sources[]}, explanation`.

Refs: `q:<questionId>` (testimony) or `e:<evidenceId>` (evidence detail).

Rules enforced by `validateCase` (run in unit tests): unique ids, solution items exist, every decisive ref and contradiction pair
reachable within `questionBudget`, question pool larger than the budget, at least 2 decisive refs, at most `maxSupport` decisive refs.
Content rules: clearly labeled fiction, 3-4 witnesses, 6 evidence objects, 2 genuine contradictions (a pair may have alternatives),
distractor questions that never decide the case, a real proverb with real sources (never invent wording or origin),
no judging by appearance, ethnicity or religion. Witness answers must not name the solution; evidence `glance` text must not reveal `detail`.
Scoring (server, deterministic): verdict 50 (25 if fewer than 2 decisive clues were discovered), reasoning 30 (reason 15, clashes 15), decisive evidence 20.
