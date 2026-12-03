#!/usr/bin/env python3
"""SUPERSEDED 2026-12-03: do NOT run this to regenerate cases.json.

This script generated the first version of src/shared/cases.json. The shipped
file has since evolved through later content passes (V3 de-leak, fairness
rewrites, decoy rebalancing) that this script does not know about. Running it
would REVERT those passes. It is kept for history and for its verbatim
verification helpers only. Edit src/shared/cases.json directly.

Historical docstring follows.
"""

Original purpose: generate src/shared/cases.json for Daily Verdict.

Content rules (Ahmed's protocol):
- Every option is a REAL proverb with a REAL source. Nothing invented.
- Inwards proverbs are verified verbatim (whitespace/punctuation-normalized)
  against TWO independent scans of the 1898 third edition:
    /downloads/inwards-weather-lore.txt   (local scan)
    /downloads/inwards-1898-cornell.txt   (Internet Archive, Cornell copy, cu31924011803958)
- Egyptian/UK anchor proverbs come from the Proverb Court verified claims
  (/downloads/proverb-court/claims/*.json, wording_verified == true).
- Scenarios and evidence cards are FICTIONAL vignettes written for the game;
  explanations frame every proverb as traditional lore, never as verified fact.
"""
import json, re, sys, random

REPO = "/downloads/proverb-court-reddit"
CLAIMS = "/downloads/proverb-court/claims"
OUT = f"{REPO}/src/shared/cases.json"

INWARDS_SRC = ("Richard Inwards, Weather Lore, 3rd ed. (London: Elliot Stock, 1898); "
               "public domain. Scanned text: https://archive.org/details/cu31924011803958")


def norm(s: str) -> str:
    s = s.replace("\u2019", "'").replace("\u2018", "'")
    s = s.replace("\u201c", '"').replace("\u201d", '"')
    s = s.replace("\u2014", "-").replace("\u2013", "-").replace("\u2015", "-")
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s+([,.;:!?])", r"\1", s)
    return s.strip()


def load_corpus(path):
    raw = open(path, encoding="utf-8", errors="replace").read()
    return [norm(l) for l in raw.split("\n")]


LOCAL = load_corpus("/downloads/inwards-weather-lore.txt")
CORNELL = load_corpus("/downloads/inwards-1898-cornell.txt")

# ---------------- proverb pool ----------------
# kind 'inwards': text must appear verbatim (normalized) in BOTH scans, with the
# attribution on the same line in the local scan.
# kind 'claim': text_ar/text_en must match the claim JSON exactly (wording_verified).
POOL = {
    # --- Egyptian / UK anchors (Proverb Court verified claims) ---
    "touba":     dict(kind="claim", claim="C1", origin="Egypt (Coptic calendar lore)"),
    "amshir":    dict(kind="claim", claim="C2", origin="Egypt (Coptic calendar lore)"),
    "babah":     dict(kind="claim", claim="C3", origin="Egypt (Coptic calendar lore)"),
    "baramhat":  dict(kind="claim", claim="C6", origin="Egypt (Coptic calendar lore)"),
    "swithin":   dict(kind="claim", claim="G1", origin="England"),
    "candlemas": dict(kind="claim", claim="UK1", origin="England"),
    "lionlamb":  dict(kind="claim", claim="UK2", origin="England"),
    # --- Inwards (1898) ---
    "febmanure":   dict(kind="inwards", text="February rain is as good as manure.", origin="France"),
    "febditches":  dict(kind="inwards", text="February rain is only good to fill ditches.", origin="France"),
    "dryspring":   dict(kind="inwards", text="A dry spring, rainy summer.", origin="France"),
    "drysummer":   dict(kind="inwards", text="A dry summer never begs its bread.", origin="Somerset"),
    "wintersky":   dict(kind="inwards", text="Winter never rots in the sky.", origin="Italy"),
    "thundermarch":dict(kind="inwards", text="Thunder in March betokens a fruitful year.", origin="Germany"),
    "aprilfw":     dict(kind="inwards", text="Cold April gives bread and wine.", origin="France"),
    "aprils":      dict(kind="inwards", text="A cold April, much bread and little wine.", origin="Spain"),
    "aprildrop":   dict(kind="inwards", text="In April each drop counts for a thousand.", origin="Spain"),
    "heatwind":    dict(kind="inwards", text="Great heat brings wind.", origin="China"),
    "maymarry":    dict(kind="inwards", text="Rainy May marries peasants.", origin="France"),
    "mayshowers":  dict(kind="inwards", text="May showers bring milk and meal.", origin="Scotland"),
    "wetmay":      dict(kind="inwards", text="Wet May, dry July.", origin="Germany"),
    "mudmay":      dict(kind="inwards", text="Mud in May, grain in August.", origin="Spain"),
    "wetjune":     dict(kind="inwards", text="A wet June makes a dry September.", origin="Cornwall"),
    "julysky":     dict(kind="inwards", text="Ne'er trust a July sky.", origin="Shetland"),
    "wetaug":      dict(kind="inwards", text="A wet August never brings dearth.", origin="Italy"),
    "greenxmas":   dict(kind="inwards", text="A green Christmas, a white Easter.", origin="Germany"),
    "easterain":   dict(kind="inwards", text="A rainy Easter betokens a good harvest.", origin="France"),
    "morningred":  dict(kind="inwards", text="Morning red, of rain's a sign.", origin="Germany"),
    "halo":        dict(kind="inwards", text="A halo round the moon is a sign of wind.", origin="China"),
    "whitemist":   dict(kind="inwards", text="White mist in winter indicates frost.", origin="Scotland"),
    "drought":     dict(kind="inwards", text="After great droughts come great rains.", origin="Holland"),
    # distractor-only pool entries
    "frostwheat":  dict(kind="inwards", text="Frost year, wheat year.", origin="France"),
    "snowplenty":  dict(kind="inwards", text="A year of snow, a year of plenty.", origin="Spain and France"),
    "eastwind":    dict(kind="inwards", text="The east wind breaks up the frost.", origin="China"),
    "thunderrain": dict(kind="inwards", text="After much thunder, much rain.", origin="France"),
    "quake":       dict(kind="inwards", text="Earthquake before eleven, rain same day.", origin="Japan"),
    "mists":       dict(kind="inwards", text="Mists above, water below.", origin="Spain"),
    "snowhay":     dict(kind="inwards", text="Much snow, much hay.", origin="Sweden"),
    "heavyharvest":dict(kind="inwards", text="A green Christmas brings a heavy harvest.", origin="Rutland"),
    "autumn":      dict(kind="inwards", text="The autumn night is changeable.", origin="Norway"),
    "morningrain": dict(kind="inwards", text="Morning rains are soon past.", origin="France"),
    "foam":        dict(kind="inwards", text="Much foam in a river foretells a storm.", origin="Scotland"),
}


def verify_pool():
    errors = []
    for key, p in POOL.items():
        if p["kind"] == "inwards":
            t = norm(p["text"])
            local_hits = [l for l in LOCAL if t in l]
            if not local_hits:
                errors.append(f"{key}: NOT FOUND in local scan: {t}")
                continue
            if not any(p["origin"].split(" ")[0] in l for l in local_hits):
                errors.append(f"{key}: attribution '{p['origin']}' not on local line(s): {local_hits[:1]}")
            if not any(t in l for l in CORNELL):
                errors.append(f"{key}: NOT FOUND in Cornell scan: {t}")
        else:
            c = json.load(open(f"{CLAIMS}/{p['claim']}.json"))
            if not c["source"].get("wording_verified"):
                errors.append(f"{key}: claim {p['claim']} not wording_verified")
            p["text_ar"] = c["text_ar"]
            p["text_en"] = c["text_en"]
            p["sources"] = [f'{c["source"]["short"]}: {u}' for u in c["source"]["urls"]]
    if errors:
        print("POOL VERIFICATION FAILED:")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print(f"pool OK: {len(POOL)} proverbs verified")


def option_text(key):
    p = POOL[key]
    if p["kind"] == "claim":
        return f'{p["text_ar"]} - "{p["text_en"]}"'
    return p["text"]


def option_origin(key):
    return POOL[key]["origin"]


def case_sources(correct):
    p = POOL[correct]
    if p["kind"] == "claim":
        return p["sources"]
    return [INWARDS_SRC]


# ---------------- cases ----------------
# evidence: list of (title, text). distractors: 3 pool keys.
CASES = [
 dict(id="case-001", title="The Coldest Month in Cairo", region="Egypt", correct="touba",
      distractors=["amshir", "baramhat", "frostwheat"], difficulty=1,
      scenario=("It is mid-January in Cairo. A cold snap has settled over the city for a week: "
                "nights near 7C, raw mornings, and everyone layered in every sweater they own. "
                "On the Coptic calendar the month is Touba."),
      evidence=[("The thermometer", "Seven straight nights below 10C, the coldest stretch of the year so far."),
                ("The street", "Street vendors hunch over small fires; even the young ones walk bent against the cold.")],
      explanation=("The evidence is a deep, persistent cold in the heart of the Coptic month Touba, which is exactly what "
                   "the Egyptian saying describes: Touba's cold makes even a young woman hunch over. Amshir is about gales, "
                   "not cold, and Baramhat belongs to the spring field work. This is traditional Coptic-calendar lore recorded "
                   "in the Egyptian press, not a scientific climate claim.")),

 dict(id="case-002", title="The Month of Gales", region="Egypt", correct="amshir",
      distractors=["foam", "halo", "babah"], difficulty=1,
      scenario=("It is February in Alexandria. For three days the Mediterranean has been white-capped, "
                "shutters bang along the Corniche, and gusts have knocked over a cafe awning. "
                "On the Coptic calendar the month is Amshir."),
      evidence=[("The harbor log", "Gusts well above 50 km/h on three consecutive days; small boats stayed in port."),
                ("The balcony", "A neighbor's laundry line was lifted clean off its hooks and found two balconies away.")],
      explanation=("Violent, repeated gusts in Amshir match the Egyptian saying about Amshir, 'father of many gales', which is "
                   "strong enough to pick up the old woman and fly away. A halo around the moon is a different lore sign, and the "
                   "Portuguese May saying is the wrong month. Folklore attested in the Egyptian press; not a meteorological verdict.")),

 dict(id="case-003", title="Close the Shutters", region="Egypt", correct="babah",
      distractors=["touba", "whitemist", "wintersky"], difficulty=2,
      scenario=("It is late October in Cairo. The first real chill of the season has arrived: evenings turn cold fast, "
                "and the family drags blankets out of storage. On the Coptic calendar the month is Babah."),
      evidence=[("The evening air", "Daytime is still mild, but after sunset the temperature drops sharply."),
                ("The grandmother", "She checks the window latches and tells everyone to shut the house up early tonight.")],
      explanation=("The first cold nights of Babah match the Egyptian saying: in Babah, go inside and close up against the cold. "
                   "Touba's saying is about mid-winter cold, months away, and the Italian line about winter is a general claim, "
                   "not this seasonal moment. Traditional lore from the Egyptian press, not a forecast.")),

 dict(id="case-004", title="Back to the Field", region="Egypt", correct="baramhat",
      distractors=["aprildrop", "mudmay", "thundermarch"], difficulty=2,
      scenario=("It is mid-March in a Nile Delta village. The clover is high, the wheat is filling out, "
                "and after a week of warm wind the fields are buzzing with work. On the Coptic calendar the month is Baramhat."),
      evidence=[("The field", "Crops need daily attention again; every able pair of hands is out from dawn."),
                ("The season", "Warm gusty days alternate with cooler ones, classic early-spring field weather.")],
      explanation=("Baramhat is the Coptic month of returning to farm work, captured by the Egyptian saying: Baramhat, go to the "
                   "field and bring it back. The Spanish and German options are about rain and thunder, not the call to the field. "
                   "Lore recorded in the Egyptian press and Arabic Wikipedia; not an agronomic claim.")),

 dict(id="case-005", title="Forty Days of Rain?", region="England", correct="swithin",
      distractors=["drought", "thunderrain", "morningred"], difficulty=1,
      scenario=("It is the morning of July 15 in Winchester, and the rain that started at breakfast is still falling at lunch. "
                "An old neighbor shakes her head: today of all days."),
      evidence=[("The date", "July 15, St Swithin's Day, and it is raining steadily."),
                ("The neighbor", "She says the whole village watches this one day every year, just as her grandmother did.")],
      explanation=("Rain on St Swithin's Day is the condition of the famous English rhyme: if it rains on July 15, forty days of "
                   "rain will follow. The other options talk about droughts, thunder, or a red morning sky, none of which is the "
                   "dated sign in the evidence. Recorded by the Met Office and BBC as traditional lore; the 40-day claim is legend, "
                   "not science.")),

 dict(id="case-006", title="The East Wind's Lease", region="England", correct="candlemas",
      distractors=["eastwind", "lionlamb", "morningred"], difficulty=2,
      scenario=("It is February 2 in a Norfolk village, Candlemas Day. The wind has blown hard from the east since dawn, "
                "cold and dry, and shows no sign of turning."),
      evidence=[("The wind vane", "Locked on east all morning, biting and dry."),
                ("The date", "February 2, Candlemas, a day English lore treats as a weather marker.")],
      explanation=("An east wind on Candlemas Day is exactly the dated condition of the old English rhyme: it will stick until the "
                   "second of May. The Chinese saying about the east wind breaking frost describes a different effect, and the March "
                   "proverb is the wrong month. Printed in Inwards' 1898 collection; traditional lore, not a forecast.")),

 dict(id="case-007", title="Lion In, Lamb Out", region="England", correct="lionlamb",
      distractors=["candlemas", "wetmay", "febmanure"], difficulty=1,
      scenario=("March 1 arrives with a howling gale and sleet in Yorkshire. By the last week of the month, "
                "the same village is mild, still, and full of lambs."),
      evidence=[("March 1", "Gales and sleet, a savage start to the month."),
                ("March 28", "Calm, soft air; the month ends gently.")],
      explanation=("A fierce start and gentle end to March is the classic English proverb: in like a lion, out like a lamb. "
                   "Candlemas is a February sign and the May saying is the wrong season. Documented by the Met Office and Wikipedia "
                   "as a traditional proverb; a saying, not a climate rule.")),

 dict(id="case-008", title="February's Gift", region="France", correct="febmanure",
      distractors=["febditches", "aprildrop", "snowplenty"], difficulty=1,
      scenario=("It is a soaking February on a wheat farm near Chartres. The rain is steady but the ground drinks it in, "
                "and the young wheat is a deep, healthy green."),
      evidence=[("The field", "Weeks of gentle rain on dry, workable soil; no standing water."),
                ("The farmer", "He calls it free fertilizer and says February rain feeds the crop like dung.")],
      explanation=("Beneficial February rain on growing wheat matches the French saying that February rain is as good as manure. "
                   "France also keeps the opposite saying (rain only good to fill ditches) for when the ground is already "
                   "waterlogged, which is not this case. Printed in Inwards' 1898 collection; lore, not agronomy.")),

 dict(id="case-009", title="February's Grudge", region="France", correct="febditches",
      distractors=["febmanure", "wetmay", "drought"], difficulty=3,
      scenario=("Same region, different year: a February deluge near Orleans falls on fields already saturated since December. "
                "Ditches overflow, seed rots, and the farmer curses every drop."),
      evidence=[("The ditch", "Water stands everywhere; the drains can take no more."),
                ("The farmer", "He says this rain does nothing but fill ditches.")],
      explanation=("Rain on already-waterlogged ground is useless, which is the dismissive French saying: February rain is only "
                   "good to fill ditches. France records both sayings, one praising February rain and one damning it, and the "
                   "evidence here (saturated soil, rotting seed) fits the dismissive one. Lore often disagrees with itself; the "
                   "court only asks which saying the evidence matches. From Inwards' 1898 collection.")),

 dict(id="case-010", title="A Stingy Spring", region="France", correct="dryspring",
      distractors=["wetjune", "drought", "wetmay"], difficulty=2,
      scenario=("April and May pass on a farm in Burgundy with barely a drop of rain. The farmer, checking a sky that stays "
                "stubbornly blue, mutters about what the summer will bring."),
      evidence=[("The rain gauge", "Almost nothing has fallen since the equinox."),
                ("The saying he quotes", "A dry spring, he says, buys a rainy summer.")],
      explanation=("A rainless spring leading to a wet summer is the French pairing recorded by Inwards: a dry spring, rainy "
                   "summer. The German wet-May and Cornish wet-June sayings start from wet conditions, the opposite of this "
                   "evidence. Traditional lore, not a seasonal forecast.")),

 dict(id="case-011", title="The Summer That Pays", region="Somerset", correct="drysummer",
      distractors=["wetaug", "snowhay", "dryspring"], difficulty=1,
      scenario=("A Somerset village bakes through a dry, sunny summer. Hay is made in perfect conditions, "
                "the harvest comes in without a drop of rain, and the barns are full."),
      evidence=[("The barn", "Hay and grain gathered dry; nothing spoiled by weather."),
                ("The parish talk", "Nobody went begging this year; the dry summer fed everyone.")],
      explanation=("A dry summer that still brings abundance is the Somerset saying: a dry summer never begs its bread. The "
                   "Italian option praises a wet August instead, and the Swedish one is about snow. From Inwards' 1898 "
                   "collection; a farmer's saying, not economics.")),

 dict(id="case-012", title="Winter Comes Down", region="Italy", correct="wintersky",
      distractors=["whitemist", "snowplenty", "babah"], difficulty=2,
      scenario=("December in the Apennines stays unnervingly mild. Villagers wonder if winter has forgotten them this year. "
                "The old shepherd scoffs: winter never stays stored away up there."),
      evidence=[("The mild spell", "Three weeks of spring-like days in mid-December."),
                ("The shepherd", "He says winter never rots in the sky; it always comes down eventually.")],
      explanation=("The worry that winter might fail is answered by the Italian saying recorded by Inwards: winter never rots "
                   "in the sky, meaning it always arrives in the end. The Scottish mist sign and the snowy-year saying predict "
                   "specific conditions, not winter's reliability. Lore, not a seasonal outlook.")),

 dict(id="case-013", title="Thunder Over the Furrows", region="Germany", correct="thundermarch",
      distractors=["thunderrain", "halo", "quake"], difficulty=2,
      scenario=("A March afternoon in Bavaria splits open with thunder over ploughed fields. "
                "Instead of flinching, the farmer smiles at the noise."),
      evidence=[("The storm", "Loud thunder, brief rain, in the middle of March."),
                ("The farmer", "He calls it a promise: March thunder means a fruitful year.")],
      explanation=("March thunder as a harvest omen is the German saying in Inwards: thunder in March betokens a fruitful year. "
                   "The French option only links thunder to more rain, and the halo sign is about wind. Traditional lore, not "
                   "agronomy.")),

 dict(id="case-014", title="April's Chill, Full Cellar", region="France", correct="aprilfw",
      distractors=["aprils", "aprildrop", "frostwheat"], difficulty=3,
      scenario=("A cold, bright April settles over a French village. The vines are slow but the wheat looks strong, "
                "and both the baker and the winemaker nod at the chill."),
      evidence=[("The vineyard and the wheat", "Cold nights hold the vines back but the grain thrives."),
                ("The cellar talk", "The elders say a cold April gives both bread and wine.")],
      explanation=("A cold April credited with helping both grain and vine is the French saying: cold April gives bread and "
                   "wine. Spain keeps a narrower version, much bread and little wine, for a cold April that hurts the vintage, "
                   "and the evidence here has the winemaker content, so the French saying is the match. Both are from Inwards' "
                   "1898 collection; lore can disagree across borders.")),

 dict(id="case-015", title="Bread Yes, Wine No", region="Spain", correct="aprils",
      distractors=["aprilfw", "aprildrop", "febmanure"], difficulty=3,
      scenario=("A cold April in Castile: the wheat stands thick and promising, but the vines, nipped by late frosts, "
                "look sparse and sorry."),
      evidence=[("The wheat", "Excellent stand, the best in years."),
                ("The vineyard", "Frost damage; the grower expects a thin vintage.")],
      explanation=("Grain thriving while the vine suffers in a cold April is exactly the Spanish version: a cold April, much "
                   "bread and little wine. The French saying promises wine too, which this evidence contradicts. Two real, "
                   "conflicting national sayings from Inwards' 1898 collection; the court asks which one fits today's evidence.")),

 dict(id="case-016", title="Every Drop Counts", region="Spain", correct="aprildrop",
      distractors=["maymarry", "mayshowers", "mudmay"], difficulty=1,
      scenario=("April rain falls gently over a dry Spanish hillside farm. Each shower is small, "
                "but the farmer counts them like coins."),
      evidence=[("The cistern", "Every April shower is caught and stored; none is wasted."),
                ("The saying", "The family says an April drop is worth a thousand later.")],
      explanation=("April rain treated as precious is the Spanish saying recorded by Inwards: in April each drop counts for a "
                   "thousand. The May sayings are about a different month. Lore, not hydrology.")),

 dict(id="case-017", title="Heat Before the Blow", region="China", correct="heatwind",
      distractors=["amshir", "halo", "julysky"], difficulty=2,
      scenario=("A Chinese river town swelters through a week of exceptional, breathless heat. "
                "On the eighth day the boatmen begin securing awnings and checking moorings."),
      evidence=[("The week", "Oppressive heat, air dead still, the river glassy."),
                ("The boatmen", "Great heat, they say, brings wind, and they are getting ready for it.")],
      explanation=("Extreme heat read as a forerunner of wind is the saying Inwards attributes to China: great heat brings "
                   "wind. The Egyptian gale saying belongs to the month of Amshir, and the halo sign comes from the night sky, "
                   "not a heat wave. Traditional lore, not a forecast.")),

 dict(id="case-018", title="Weddings in the Rain", region="France", correct="maymarry",
      distractors=["mayshowers", "mudmay", "wetmay"], difficulty=2,
      scenario=("A rainy May in a French village, and the wedding season is in full swing. "
                "Between showers, the whole village seems to be marrying."),
      evidence=[("The church register", "Three weddings in one rainy month."),
                ("The old joke", "Rainy May marries peasants, they laugh, and nobody is quite sure why.")],
      explanation=("The pairing of May rain and peasant weddings is the literal French saying recorded by Inwards: rainy May "
                   "marries peasants. The Scottish milk-and-meal saying praises May rain too, but for the dairy, not the altar. "
                   "One of lore's stranger lines, quoted as printed in 1898.")),

 dict(id="case-019", title="Milk and Meal", region="Scotland", correct="mayshowers",
      distractors=["maymarry", "snowhay", "aprildrop"], difficulty=1,
      scenario=("Soft showers sweep a Scottish glen through May. The grass is rich, the cows are fat, "
                "and the dairy shelves groan."),
      evidence=[("The pasture", "Lush growth after two weeks of gentle May rain."),
                ("The dairy", "Record milk; the oats look just as good.")],
      explanation=("May rain feeding both dairy and grain is the Scottish saying: May showers bring milk and meal. The Swedish "
                   "snow saying is about winter, and the Spanish April line is a month early. From Inwards' 1898 collection.")),

 dict(id="case-020", title="Wet May, Dry July", region="Germany", correct="wetmay",
      distractors=["mudmay", "wetjune", "dryspring"], difficulty=2,
      scenario=("May drowns a German village in rain. The innkeeper shrugs and says the summer will pay it back, "
                "especially July."),
      evidence=[("May", "Rain most days, fields soaked."),
                ("The innkeeper", "He predicts a dry July, as the old couplet says.")],
      explanation=("May rain traded for a dry July is the German rhyming couplet in Inwards: wet May, dry July. The Spanish "
                   "mud-May saying promises grain in August instead, and the French dry-spring saying starts dry, not wet. "
                   "Lore, not a seasonal forecast.")),

 dict(id="case-021", title="Mud Now, Grain Later", region="Spain", correct="mudmay",
      distractors=["wetmay", "mayshowers", "baramhat"], difficulty=2,
      scenario=("May turns the tracks of a Spanish farm to deep mud. The farmer slogs through it cheerfully: "
                "mud now, he says, is grain in August."),
      evidence=[("The track", "Ankle-deep mud after weeks of May rain."),
                ("The farmer", "He is already talking about the August harvest.")],
      explanation=("May mud as a down payment on the August harvest is the Spanish saying: mud in May, grain in August. The "
                   "German wet-May couplet predicts a dry July, not a granary. From Inwards' 1898 collection; a saying, not a "
                   "soil science result.")),

 dict(id="case-022", title="June's Bargain with September", region="Cornwall", correct="wetjune",
      distractors=["wetmay", "julysky", "drysummer"], difficulty=1,
      scenario=("June soaks a Cornish coastal farm. The farmer is unmoved: a wet June, he says, "
                "buys a dry September for the harvest."),
      evidence=[("June", "Persistent rain through the whole month."),
                ("The farmer", "He is counting on a dry September in exchange.")],
      explanation=("The trade of a wet June for a dry September is the Cornish saying in Inwards: a wet June makes a dry "
                   "September. The German couplet trades May for July, different months entirely. Traditional lore, not a "
                   "forecast.")),

 dict(id="case-023", title="The Liar Sky", region="Shetland", correct="julysky",
      distractors=["wetjune", "morningred", "autumn"], difficulty=1,
      scenario=("A flawless blue July morning in Shetland turns to driving rain by noon, "
                "then back to sun by supper. The fishermen just laugh."),
      evidence=[("The sky", "Three complete weather changes in one July day."),
                ("The crew", "Nobody trusted the beautiful morning; nobody ever does in July.")],
      explanation=("A July sky that cannot be trusted is the Shetland saying in Inwards: ne'er trust a July sky. The red-morning "
                   "sign reads one sunrise, not a fickle month. Lore from the islands, printed in 1898.")),

 dict(id="case-024", title="August's Insurance", region="Italy", correct="wetaug",
      distractors=["drysummer", "snowplenty", "heavyharvest"], difficulty=2,
      scenario=("August rain interrupts a hot Italian summer. Instead of cursing the storm, "
                "the village elders are reassured."),
      evidence=[("The rain", "Several soaking August days between heat waves."),
                ("The elders", "A wet August, they say, never brings want.")],
      explanation=("August rain as protection against scarcity is the Italian saying recorded by Inwards: a wet August never "
                   "brings dearth. The Somerset saying praises a dry summer overall, not an August reprieve. Lore, not "
                   "economics.")),

 dict(id="case-025", title="Green Christmas", region="Germany", correct="greenxmas",
      distractors=["heavyharvest", "snowplenty", "easterain"], difficulty=1,
      scenario=("Christmas in a German village comes green and mild, without a flake of snow. "
                "The old people exchange a look and start talking about Easter."),
      evidence=[("Christmas Day", "Green fields, no frost, no snow."),
                ("The prediction", "A green Christmas, they say, means a white Easter.")],
      explanation=("A snowless Christmas paired with a snowy Easter is the German proverb in Inwards: a green Christmas, a "
                   "white Easter. The Rutland version promises a heavy harvest instead, which this evidence does not mention. "
                   "Traditional lore, not a seasonal forecast.")),

 dict(id="case-026", title="Easter Rain", region="France", correct="easterain",
      distractors=["maymarry", "aprildrop", "drought"], difficulty=2,
      scenario=("Rain falls on an Easter morning in a French farming village. Far from ruining the holiday, "
                "it puts the farmers in a good mood."),
      evidence=[("Easter morning", "Steady rain through the service and the meal."),
                ("The talk at table", "Rain on Easter, they say, betokens a good harvest.")],
      explanation=("Easter rain as a harvest omen is the French saying in Inwards: a rainy Easter betokens a good harvest. The "
                   "April-drop and May sayings are about other dates on the calendar. Lore, not agronomy.")),

 dict(id="case-027", title="Red Morning", region="Germany", correct="morningred",
      distractors=["halo", "foam", "julysky"], difficulty=1,
      scenario=("Dawn over a German river valley burns deep red. The ferryman takes one look "
                "and secures everything loose on deck."),
      evidence=[("The sky", "A blood-red sunrise, clouds building from the west."),
                ("The ferryman", "Morning red, he says, means rain by midday.")],
      explanation=("A red sunrise read as a rain sign is the German line in Inwards: morning red, of rain's a sign, a cousin of "
                   "the wider red-sky family of sayings. The moon halo is a wind sign and the river foam a storm sign, neither "
                   "matches the red dawn. Traditional lore, printed 1898.")),

 dict(id="case-028", title="The Moon's Ring", region="China", correct="halo",
      distractors=["morningred", "whitemist", "eastwind"], difficulty=1,
      scenario=("Over a Chinese port, the moon rises with a wide pale ring around it. "
                "The boat crews check their rigging before turning in."),
      evidence=[("The moon", "A clear halo circles it through thin high cloud."),
                ("The crews", "They expect wind, not rain, and reef the sails accordingly.")],
      explanation=("A lunar halo read as a wind sign is the saying Inwards attributes to China: a halo round the moon is a sign "
                   "of wind. The red-morning saying points to rain instead, and the crews here expect wind. Lore, not "
                   "meteorology, though halo lore is among the better-known sky signs.")),

 dict(id="case-029", title="White Mist", region="Scotland", correct="whitemist",
      distractors=["mists", "snowhay", "wintersky"], difficulty=1,
      scenario=("A white mist hangs over a Scottish glen on a still winter morning. "
                "The keeper predicts a hard frost by nightfall."),
      evidence=[("The glen", "Thick white mist in midwinter, no wind."),
                ("The keeper", "White mist in winter, he says, means frost coming.")],
      explanation=("Winter white mist as a frost sign is the Scottish line in Inwards: white mist in winter indicates frost. "
                   "The Spanish mists saying is about water below, a different arrangement. Traditional lore, not a forecast.")),

 dict(id="case-030", title="After the Drought", region="Holland", correct="drought",
      distractors=["thunderrain", "febditches", "morningrain"], difficulty=1,
      scenario=("A Dutch polder endures its driest summer in memory. When the first great storm finally breaks in September, "
                "the dike master nods: this is how it always ends."),
      evidence=[("The summer", "Months of exceptional drought; canals at record lows."),
                ("The dike master", "Great droughts, he says, are paid back with great rains.")],
      explanation=("A drought broken by heavy rain is the Dutch saying in Inwards: after great droughts come great rains. The "
                   "French thunder and morning-rain sayings describe ordinary sequences, not the end of a drought. Lore, not a "
                   "climate rule.")),
]


def build():
    verify_pool()
    used = set()
    out = []
    for c in CASES:
        keys = [c["correct"]] + c["distractors"]
        used.update(keys)
        assert len(keys) == 4, c["id"]
        assert len(set(keys)) == 4, f"duplicate option in {c['id']}"
        rng = random.Random(c["id"])
        order = keys[:]
        rng.shuffle(order)
        letters = ["a", "b", "c", "d"]
        options = [dict(id=letters[i], text=option_text(k), origin=option_origin(k))
                   for i, k in enumerate(order)]
        answer = letters[order.index(c["correct"])]
        out.append(dict(
            id=c["id"], title=c["title"], region=c["region"], scenario=c["scenario"],
            evidence=[dict(title=t, text=x) for t, x in c["evidence"]],
            options=options, answer=answer,
            explanation=c["explanation"], sources=case_sources(c["correct"]),
            difficulty=c["difficulty"]))
    unused = set(POOL) - used
    if unused:
        print("unused pool entries (fine, kept for future cases):", sorted(unused))
    assert len(out) >= 30, "need at least 30 cases"
    ids = [c["id"] for c in out]
    assert len(set(ids)) == len(ids)
    for c in out:
        assert c["answer"] in [o["id"] for o in c["options"]]
        assert c["difficulty"] in (1, 2, 3)
        assert 2 <= len(c["evidence"]) <= 3
        assert all(len(o["text"]) >= 15 for o in c["options"])
    json.dump(out, open(OUT, "w"), ensure_ascii=False, indent=2)
    d = {1: 0, 2: 0, 3: 0}
    for c in out:
        d[c["difficulty"]] += 1
    print(f"wrote {len(out)} cases -> {OUT}; difficulty 1/2/3 = {d[1]}/{d[2]}/{d[3]}")


if __name__ == "__main__":
    build()
