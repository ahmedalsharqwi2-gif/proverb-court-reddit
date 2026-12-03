# IP and license audit: Daily Verdict

Review date: 2026-12-03 (Cairo). Branch: feature/v0.1.5-ux. Status: FIRST PASS, evidence-based, not legal advice.
Rule: nothing unconfirmed counts as compatible. Classes: **confirmed**, **needs documentation**, **needs permission**, **incompatible**.
Machine-made lists that back this file: THIRD_PARTY_NOTICES.md (shipped libraries with license texts), docs/ASSET_INVENTORY.csv (174 shipped files with hashes and first commit), docs/provenance/COPTIC_MONTH_WINDOWS.md.

## 1. Contest and platform rules (quoted, read 2026-12-03)

| Source | Quoted text | Effect on this project | Class |
|---|---|---|---|
| Reddit Game of the Day rules, https://redditgameofday2026.devpost.com/rules, s.4 | "Use only materials (including in the Project or demo video) that Entrant owns the rights to or otherwise have the necessary licenses or authorizations to use. The Submission must: (a) be your ... original work product; and (b) not violate the intellectual property rights ... of any other person or entity." | Every asset and text needs an owner or a license | needs documentation |
| same, s.4 "New & Existing" | "Projects must be either newly created by the Entrant or, if ... existed prior ... significantly updated" | First commit 2026-12-01, inside the period | confirmed |
| same, s.4 "Third Party Integrations" | "If a Project integrates any third-party SDK, APIs and/or data, Entrant must be authorized to use them in accordance with any terms and conditions or licensing requirements of the tool." | Devvit SDK and the libraries below. No runtime third-party API or data service found (see s.4 below) | confirmed for code; see s.4 for data |
| same, s.7 | "all Submissions remain the intellectual property of the individuals or organizations that developed them ... you own or have all necessary rights to all submitted content" and a warranty that content does not violate third-party rights | The warranty is the user's. It must not be made wider than the evidence | needs documentation |
| Reddit Developer Terms, https://redditinc.com/policies/developer-terms ("Effective September 24, 2024. Last Revised March 24, 2026"), s.6 | "you have obtained and will maintain all necessary rights to any software, code, materials, or other IP owned by a third party that is utilized in your App or App Content (including if you have used any large language, artificial intelligence, machine learning, algorithmic, and other models or services in the creation of your App) ... without any accreditation terms or access conditions that will be breached by the operation of your App" | AI tools used to make code, art or text are named explicitly. The terms of those tools' output must allow this use | needs documentation |
| same, license to Reddit | "non-exclusive, transferable, sublicensable, royalty-free, worldwide, revocable license to ... modify, host, ... your Devvit App (and any data, ... software, code, ... materials ... or other first- or third-party content that you provide" | Anything that cannot be sublicensed (some stock or model licenses) is incompatible | needs documentation |
| Kiroween rules (not this contest; see the Proverb Court audit) | n/a | n/a | n/a |

Not yet read in full: Devvit Rules (developers.reddit.com/docs/next/devvit_rules). A peer research note says apps with payments, fetching or LLMs need prior review. This is unverified by me.

## 2. Code ownership
- Repo history (git log, 2026-12-03): 127 commits by "Instinct Agent", 5 by Ahmed (two identities), 1 "Instinct", and about 15 other identities that are build-agent labels (for example integrator, puzzles, worker, share, duel-agent, campaign-ui-agent). No identity looks like an outside human developer.
- All of these are tools or agents working for the owner. No human contributor was found in git. This does not prove there were none. Text parts were applied from "Sanad" (commit messages: "Apply Sanad text parts", "Sanad round 2") and art from "Muse" (commit messages: "Muse Book + deduction-board art", "Muse props and district backdrops"). The repo does not say who or what Sanad and Muse are, what tools they used, or under what terms. **needs documentation**: the owner must state what they are and confirm they assign or grant all rights.
- AI tools: the code was written with AI assistants (Instinct). The terms of the underlying model providers for output ownership are not recorded in the repo. **needs documentation**.
- Copied code: no check yet of copied snippets from external repositories. The shipped libraries are listed below. **needs documentation** (a scan of src/ for license headers and copied blocks is still to do).
- LICENSE: MIT, "Copyright (c) 2026 Ahmed Alsharqwi". An MIT file alone does not prove exclusive ownership of every component. **needs documentation** for the whole.

## 3. Libraries (shipped vs development-only)
Source: package-lock.json (all 15 license expressions: MIT 392, BSD-3-Clause 39, ISC 25, Apache-2.0 18, MPL-2.0 12, BSD-2-Clause 4, 0BSD 2, MIT-0 1, BlueOak-1.0.0 1, and compound ones including "(MIT OR GPL-3.0-or-later)" and "(MIT OR CC0-1.0)").
Only 26 packages are bundled into the shipped files (determined from the build source maps): 22 BSD-3-Clause (the @devvit packages and protobufjs parts), 3 MIT (hono, @hono/node-server, jwt-decode) and 1 Apache-2.0 (long). The MPL-2.0, ISC, GPL-alternative and other licenses sit in development-only dependencies, not in the shipped files. Full list and license texts: THIRD_PARTY_NOTICES.md. Class: shipped libraries **confirmed** (license files present for all 26; notices file created). Development-only licenses: not shipped, **no action**. The statement in docs/COMPETITION_COMPLIANCE.md "Only Reddit's Devvit SDK + MIT-licensed libraries" was inaccurate and has been corrected.
Open point: the BSD-3 and Apache-2.0 terms require the copyright notice and license text to accompany redistribution. THIRD_PARTY_NOTICES.md is in the repo root. Whether Devvit's own packaging keeps it with the shipped app is **needs documentation**.

## 4. Data and research
- Weather data: Daily Verdict does not use Open-Meteo, ERA5 or Copernicus. Search of src, README and docs found no reference, and the server code has no outbound fetch. **confirmed** (as of this commit). The weather-lore cases are fictional vignettes plus real proverbs.
- Proverbs and translations: each daily case records its sources. The English translations: whether each is the project's own wording or copied from a source is not recorded per option. **needs documentation**. Press sources are cited by URL, not republished. A check that no press text is copied is still to do (**needs documentation**).
- Weather Lore (Richard Inwards, 1898): https://archive.org/details/weatherlorecolle00inwa lists "Inwards, Richard, 1840-1937", publication date 1898, London: E. Stock. Public-domain status is my reasoning from the dates, not a legal confirmation. **needs documentation**. Do not copy from modern reprints.
- Coptic month windows: Wikipedia "Coptic calendar" table. A second independent source is still to do (the owner asked for it). See docs/provenance/COPTIC_MONTH_WINDOWS.md. **needs documentation**.
- Reuse of research from Proverb Court: both projects belong to the same owner, but see the Proverb Court audit for the Kiroween "solely owned" wording and the contributor question. **needs documentation**.

## 5. Images, fonts, audio
- Fonts: none shipped. The CSS uses system stacks (Trebuchet MS, Segoe UI, Georgia, system-ui). **confirmed**. Arabic text renders with the device font.
- Audio: no audio files are shipped in src/client/public. Sounds are made in code (docs/AUDIO_QA.md and fx.ts). docs/ASSET_PROVENANCE.md says synthesized from scratch in Python for the V3 set. The shipped sound path should be checked against that statement. **needs documentation**.
- Images: 171 .webp files and 3 .json files are shipped (docs/ASSET_INVENTORY.csv). Directories: art/props 21, art/hoot 18, art/witness 16, art/scene 15, art/map 13, art/portraits 12, art/ev 11, board 11, hoot 9, art/city 8, book 31, art/puzzles-v3 6, scenes 1. The commit messages say: "supplied Hoot sprites, generated witness portraits and evidence props", "Muse Book + deduction-board art", "Muse props and district backdrops", "Sanad's six-region illustrated map". docs/ASSET_PROVENANCE.md describes only the V3 set (SVG drawn as code, no image model). It does not cover the files above. The generator tool, prompts, terms and permission for these are not recorded. **needs documentation**, and for any image made by a third-party model or supplied by another person, **needs permission or tool terms**. No AI-generated asset may be called exclusively owned unless that is legally certain.
- Promo videos and social posts: the trailer files are not in this repo. **needs documentation** (separate inventory).
- Trademarks: the game uses the Reddit/Devvit platform only through its SDK. No Reddit logo or Snoo art was found in the asset list (name check only; visual check not done). **needs documentation**.

## 6. Conflicts with contest terms
1. Developer Terms s.6 names AI tools. A blanket "all original" statement is not supported.
2. Art and text supplied by "Sanad" and "Muse" have no recorded origin or terms.
3. Best Ported Daily Game: not declared (inquiry sent 2026-12-03 to devvit-support@reddit.com, no reply yet).

## 7. Unconfirmed items
Identity and rights of Sanad and Muse. The AI tools and the terms for each. The tool and license behind each of the 171 images. Whether any code or text was copied. Public-domain status of Inwards. Per-option translation authorship. A second Coptic source. Devvit Rules review. Trailer and social assets.

## 8. Corrective actions
1. Owner confirms who or what Sanad and Muse are and states in writing that all their output is his to license.
2. Record, per image folder, the generator, date and terms. Replace any image whose terms prevent sublicensing.
3. Keep THIRD_PARTY_NOTICES.md in the repo and in the app description.
4. Add a README "AI use and credits" section (draft below). Not applied to Devpost.
5. Finish the scan for copied code and press text.

## 9. Proposed ownership declaration (draft, not applied anywhere)
"Daily Verdict was built by Ahmed Alsharqwi with AI assistants (code, text and illustration assistance). The project code is released under the MIT License. Third-party libraries keep their own licenses (see THIRD_PARTY_NOTICES.md). The proverbs are traditional sayings, cited to their published sources. Illustrations and text were made with AI assistance; their rights status is described in docs/ASSET_PROVENANCE.md. The weather-lore cases use no external weather data service." Replace the last two sentences only after items 1 and 2 above are done.

## 10. AI-tool outputs: one terms review per tool (owner policy, 2026-12-03)

Owner position: the owner directs and decides; AI tools and agents are execution tools, not co-owners. Outputs are documented per tool and plan once, in batches. Being AI-generated is not a reason to replace an asset.

### OpenAI / ChatGPT (verified live 2026-12-03, https://openai.com/policies/terms-of-use/, "Effective: January 1, 2026")
- "Ownership of content": "As between you and OpenAI, and to the extent permitted by applicable law, you (a) retain your ownership rights in Input and (b) own the Output. We hereby assign to you all our right, title, and interest, if any, in and to Output."
- "Similarity of content": output "may not be unique"; the assignment "does not extend to other users' output or any Third Party Output".
- Users must follow the Sharing & Publication Policy and Usage Policies, and must evaluate Output before use.
- What this does NOT show: that the output is copyrightable (that depends on applicable law and human authorship), that it is exclusive, or what plan the images were made on.
- Classification: commercial/use rights from the provider = confirmed (as to OpenAI only). Exclusive ownership and copyright = not claimed. No extra permission request needed.

### Still to fill by batch (owner/agents to state, not guessed)
| Batch | Files | Tool and plan | Status |
|---|---|---|---|
| Hoot sprites, witness portraits, map, Muse art (171 .webp) | see ASSET_INVENTORY.csv | not recorded | needs the tool name per batch; then one terms check per tool |
| V3 SVG set | see ASSET_PROVENANCE.md | drawn as code | documented |
| Sounds | generated in code | not fully checked | to verify |
