# Pick It Up

A Japanese vocabulary study app for iPad, built for handwriting practice with an Apple Pencil and quick reading/meaning recall.

> **Attribution:** The Japanese vocabulary dataset powering this application is provided by the Tokyo University of Foreign Studies and Kenta Li.

For technical/architecture documentation, see [ARCHITECTURE.md](ARCHITECTURE.md).

## Two Study Modes

Switch between these any time from the top of the menu screen — both share the same lesson selection, so the terms in play never change out from under you.

### Production

A handwriting loop: you're shown a meaning, then write the term by hand on the canvas.

1. Write your answer, then tap **Reveal Answer**.
2. Compare your writing to the correct term (shown with furigana and pitch accent) and self-grade:
   - **Correct** — moves on to the next term immediately.
   - **Incorrect** — the canvas unlocks again so you can correct your writing on top of it. Once you're done, tap **Proceed** to move on.

A term stays in rotation until it's **mastered** — either by getting it right on the very first try, or by building up a streak of 2 correct answers in a row. Getting one wrong resets its streak and sends it to the back of the rotation. The session ends once every term in scope is mastered.

Tap **Exit Session** at any time to return to the menu — this is just a quick way to check the terms list or browse lessons; your session keeps running in the background, and the menu's **Resume Session** button picks up right where you left off. To actually end a session early, use the **Discard Session** button on the home screen instead.

### Reading Recognition

A 15-question multiple-choice quiz per session, testing reading↔meaning recall (question direction is randomized each time), with an optional 0–6 pitch accent selector alongside every question. The session always has exactly 15 questions — if you have at least 8 terms in scope, no term appears more than twice per session; with fewer terms they repeat as needed to fill the 15 slots. Terms you tend to get wrong show up more often.

## Filters

Pick one or more lessons from the grid on the main screen, and choose which word types to include right below it: **Verbs**, **な-adj**, **い-adj**, **Nouns**, and **Others** — any combination, independently. Both modes pull from the same filters — you can't scope them separately.

These filters stay editable even while a Production session is running, but they only affect the Terms Viewer (and whatever session you start next) — they never change the scope of a session that's already in progress.

## Settings

- **Verb Form (辞書形):** toggles every verb between ます form and dictionary form, across both modes and the Terms Viewer.
- **Strict Pitch Accent** *(Reading Recognition only)*: require selecting a pitch accent before advancing.
- **Working Terms Range** *(Production only)*: a slider controlling how many terms stay active in the rotation at once (1–30). Drag either handle; the app keeps the low end at or below the high end automatically.

While a Production session is in progress, this card is replaced by a **Session Status** card instead — a single line showing a live mastered-terms count alongside the **Discard Session** button.

## Terms Viewer

Tap **View Terms** to browse every term in your current lesson selection as a searchable list (search matches term, reading, or meaning). Tap any row to mark it with a highlight — this is just a personal reminder and has no effect on drills. While a Production session is in progress, a **Practicing** tab also appears, filtering the list down to terms you haven't mastered yet.

## Lessons

Lessons 1–18 are included, all from the same teacher's vocabulary lists.

Six travel lessons (400 terms, none repeated from Lessons 1–18) come after them, with extra words for Osaka, Kyoto and Kobe:

- **T1** Airport, customs and money
- **T2** Trains, buses and taxis
- **T3** Hotel and ryokan
- **T4** Restaurants and food
- **T5** Shopping and convenience stores
- **T6** Sightseeing, directions and trouble

Each entry is the smallest unit worth knowing by itself (乗り遅れます, not 飛行機に乗り遅れる). Full phrases appear only when they're used whole in a specific situation.

These were written for this app rather than taken from the teacher's lists. Where a pitch accent couldn't be confirmed in a dictionary, the app shows "Pitch Accent N/A".

## Apple Pencil: known issue

If your palm touches the screen just before the Pencil and the stroke starts very lightly, Safari can throw that stroke away. iPadOS rejects the palm and drops the Pencil along with it, so the app never sees it. This is a Safari limitation, and other web drawing apps such as Excalidraw do the same. Starting strokes with firmer contact, or touching the Pencil down before resting your hand, avoids it.

To see what the iPad is reporting, open the app with `?penlog` at the end of the address. A live event log then appears on the canvas.

## Managing your vocabulary list

There's no in-app way to permanently hide or delete a term — if you want one gone for good, it needs to be removed from the underlying dataset directly.
