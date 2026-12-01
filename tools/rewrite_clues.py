"""Apply leakage-free clue rewrites to src/shared/cases.json (idempotent).
Facts are unchanged: only the wording that named the answer is removed.
Coptic months: Touba ~Jan 9-Feb 7, Amshir ~Feb 8-Mar 9, Baramhat ~Mar 10-Apr 8, Babah ~Oct 11-Nov 9."""
import json, pathlib
P = pathlib.Path(__file__).resolve().parent.parent / "src/shared/cases.json"
d = json.loads(P.read_text())
R = {
 "case-001": dict(difficulty=2,
   scenario="It is mid-January in Cairo. A cold snap has settled over the city for a week: nights near 7C, raw mornings, and everyone layered in every sweater they own.",
   evidence={1: ("The street", "Street vendors crouch over small fires; even the young ones walk with their shoulders drawn in.")}),
 "case-002": dict(
   scenario="It is late February in Alexandria. For three days the Mediterranean has been white-capped, shutters bang along the Corniche, and gusts have knocked over a cafe awning."),
 "case-003": dict(
   scenario="It is late October in Cairo. The first real chill of the season has arrived: evenings turn cold fast, and the family drags blankets out of storage."),
 "case-004": dict(
   scenario="It is mid-March in a Nile Delta village. The clover is high, the wheat is filling out, and after a week of warm wind everyone is out working the land.",
   evidence={0: ("The farmland", "Crops need daily attention again; every able pair of hands is out from dawn.")}),
 "case-007": dict(
   scenario="The first day of the month arrives with a howling gale and sleet in a Yorkshire village in early spring. By the last week, the same village is mild, still, and full of lambs.",
   evidence={0: ("The first day", "Gales and sleet, a savage start to the month."), 1: ("The last week", "Calm, soft air; the month ends gently.")}),
}
for c in d:
    r = R.get(c["id"])
    if not r: continue
    if "scenario" in r: c["scenario"] = r["scenario"]
    if "difficulty" in r: c["difficulty"] = r["difficulty"]
    for i, (t, x) in r.get("evidence", {}).items():
        c["evidence"][i] = {"title": t, "text": x}
P.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
print("rewrote", sorted(R))
