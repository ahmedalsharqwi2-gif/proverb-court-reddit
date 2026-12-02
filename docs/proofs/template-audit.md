# Inactive template audit (2026-12-02)

Automated: 40 seeds per template, validateCase + determinism + leak check.
Human review still required before activation (recorded gate).

## means-presence-2
built 40/40, rejected 0, validateCase problems 0, nondeterministic 0, leaks 0, distinct titles 3

### means-presence-2 sample 1
- title: The Picked Crate
- intro: The crate is gone from the packing shed. One of three people named below is responsible. 4 people can tell you something. You may ask 6 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s2
- decisive: ["e:f1","e:lockcheck","q:f3","q:f5"]
- proverbs cited: []

### means-presence-2 sample 2
- title: The Tea House Takings
- intro: The tin is gone from the tea house. One of three people named below is responsible. 4 people can tell you something. You may ask 5 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s2
- decisive: ["e:lockcheck","q:f0","q:f2"]
- proverbs cited: []

## timeline-window-2
built 40/40, rejected 0, validateCase problems 0, nondeterministic 0, leaks 0, distinct titles 3

### timeline-window-2 sample 1
- title: The Bag in the Stable Yard
- intro: The bag vanished from the stable yard within a short window of time. One of three people named below is responsible. 4 people can tell you something. You may ask 5 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s1
- decisive: ["e:f1","e:window","q:f0","q:f3"]
- proverbs cited: []

### timeline-window-2 sample 2
- title: The Bag in the Stable Yard
- intro: The bag vanished from the stable yard within a short window of time. One of three people named below is responsible. 4 people can tell you something. You may ask 5 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s2
- decisive: ["e:f1","e:window","q:f0","q:f2"]
- proverbs cited: []

## arrival-order-2
built 40/40, rejected 0, validateCase problems 0, nondeterministic 0, leaks 0, distinct titles 3

### arrival-order-2 sample 1
- title: The Flour Account Tin
- intro: The tin was lost from the mill house. Exactly three people came to the mill house that morning, one after another, and one of them is responsible. 4 people can tell you something. You may ask 5 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s1
- decisive: ["e:checked","q:f0","q:f2"]
- proverbs cited: []

### arrival-order-2 sample 2
- title: The Short Weighing Post
- intro: The purse was lost from the weighing post. Exactly three people came to the weighing post that morning, one after another, and one of them is responsible. 4 people can tell you something. You may ask 5 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s0
- decisive: ["e:checked","q:f0","q:f3"]
- proverbs cited: []

## backdated-record
built 40/40, rejected 0, validateCase problems 0, nondeterministic 0, leaks 0, distinct titles 3

### backdated-record sample 1
- title: The Granary Withdrawal Slip
- intro: Sacks left the granary and the withdrawal slip for them carries a date that does not fit. One of three people named below is responsible. 4 people can tell you something. You may ask 6 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s2
- decisive: ["e:f1","e:basis","q:f0","q:f2"]
- proverbs cited: []

### backdated-record sample 2
- title: The Order Written After the Barge
- intro: A barge cargo left the wharf and the release order for it turns up with a date that does not fit. One of three people named below is responsible. 4 people can tell you something. You may ask 6 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s1
- decisive: ["e:f2","e:basis","q:f0","q:f3"]
- proverbs cited: []

## overheard-access
built 40/40, rejected 0, validateCase problems 0, nondeterministic 0, leaks 0, distinct titles 3

### overheard-access sample 1
- title: The Tray Behind the Screen
- intro: A prize tray went missing from a school hall store, and a wooden screen is all that divides the two sides. One of three people named below is responsible. 4 people can tell you something. You may ask 6 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s2
- decisive: ["e:f0","e:basis","q:f1","q:f2"]
- proverbs cited: []

### overheard-access sample 2
- title: The Ferry Cabin Strongbox
- intro: A strongbox was taken from a locked cabin on the night ferry, and the cabin panels are thin. One of three people named below is responsible. 4 people can tell you something. You may ask 6 questions in all, so choose with care. Evidence is free to inspect.
- verdict: s2
- decisive: ["e:f1","e:basis","q:f2","q:f4"]
- proverbs cited: []

## Proverb integrity (all 5 inactive templates, 200 generated cases)

Every generated case's cited proverb comes from the real proverb pool:
200/200 checked, 0 invented, 90 distinct proverbs used.

## Recommendation

Automated gates pass for all five inactive templates (build, validateCase,
determinism, no leaks, real proverbs). Remaining concerns for the required
human review before activation: variety is thin (3 distinct titles per template
across 40 seeds) and the fiction is formulaic. Activation stays gated on
Ahmed's review of the samples above; no template was activated in this pass.
