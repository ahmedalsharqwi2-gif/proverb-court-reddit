# Server note: hoot choice handler (for the integrator)

Client contract (src/client/hoot/confession.ts): GET /api/campaign/hoot/content, GET /api/campaign/hoot/state (HootStateApi), POST /api/campaign/hoot/choice.

## POST /api/campaign/hoot/choice
Body: `{ "optionId": "hoot_stay" | "hoot_time" | "hoot_part" }`. Response: `{ ok: true, choice }` or `{ ok: false }`. Never 5xx for expected rejections.

Rules:
1. Auth: username from `reddit.getCurrentUsername()`; none -> `{ok:false}`.
2. Validate `optionId` is one of `content.choice.options[].setsFlag` (a string compare against the content file, not a hardcoded list). Anything else -> `{ok:false}`.
3. Gate: `confessionAvailable` must be true for this player (finale correct verdict landed). Else `{ok:false}`.
4. Exactly-once, permanent, atomic: use a Redis SET NX on a dedicated key, e.g. `hoot:choice:${username}` = optionId (`redis.set(key, id, { nx: true })`; `null` means already set). Only the winner of NX continues.
   - Winner: `state = await loadHootState(u); state.choice = id; await saveHootState(u, state);` unlock the achievement for that choice (hoot_stay: Second Perch, hoot_time: Time Is a Gentleman; hoot_part has none in content), set the campaign flag `setsFlag`, return `{ok:true, choice:id}`.
   - Loser: return `{ok:false}`. The client then calls GET state and shows the stored choice, so a double tap or second tab is safe. If the stored value equals the submitted id you may instead return `{ok:true, choice}` (idempotent retry); either works with the client.
5. GET state: `choice` read from the same source (prefer the NX key as truth; the HootState copy is derived). `endingE5Available` = a hoot choice exists AND an ending E1..E4 reached AND all 8 seal marks (new counter incl. seal_8).
6. Never log or return other players' choices. No client-supplied username.
