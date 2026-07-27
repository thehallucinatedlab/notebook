# Notebook Rules

This notebook is the running record of building a small language model (SLM).
Each day's session is written up here — serially numbered, grouped by topic.

## The Voice (READ THIS FIRST)

**Passages are flowing prose. This is a book.**

A passage is three to six paragraphs that run on from one another. It carries
**no subheadings, no bullet lists, no numbered lists, no tables, no callout
boxes and no monospace blocks.** Equations sit inside the sentences, as KaTeX.
Definitions are made in the run of the prose, not in a glossary row.

Anything that genuinely must be *shown* rather than said becomes a hand-drawn
plate — see Plates below. That is the only permitted break in the text.

The reference passage is № 2, *Byte-Pair Encoding*. Match its density and rhythm.
If a draft has a heading in it, it is not finished.

## Content Policy (STRICT)
1. Only refine what is in the source notes or session transcript. Do not add concepts, examples, or explanations not present in the source.
2. Only fix grammar — spelling, punctuation, sentence structure. Nothing more.
3. Questions, ideas, observations, rabbit holes — anything the learner raised — goes in the spark section, **never** in the prose. The prose teaches the subject; it does not narrate the conversation. No "the instinct that…", no "you asked", no restating a question before answering it.
4. If something feels like it should be added, list it under "Explore Further" at the end of the passage.
5. Passages must be faithful to the source. If the notes are 3 bullet points, the passage is 3 sentences.
6. Never add extra sections, tangents, or elaborations beyond what the source contains.
7. Spark sections are for questions, ideas, and observations. Each spark item gets a "Promote to Passage" button (admin-only).
8. **Edit sparks into written English.** This is a book, not a transcript. Keep the substance and whose question it was; drop the spoken filler — "you know", "I get it", "and all of that stuff", false starts, repetition. One or two clean sentences.

## Spark Markup

```html
<div class="spark-item" data-spark-type="question" data-spark-by="Divyansh" data-spark-status="open">
  <div class="spark-label">Question &middot; Divyansh<span class="spark-status">open</span></div>
  <div class="spark-text">…</div>
  <button class="spark-promote">Promote to Passage</button>
</div>
```

- `data-spark-type` — `question`, `guess`, `idea`, `correction`, `request`, `rabbit-hole`, `todo`, `next`.
- `data-spark-by` — the person's name, or empty when it cannot be attributed with certainty. Never guess.
- `data-spark-status` — `answered` if the passage it sits on resolves it, `open` if it is still live.

These attributes exist so sparks can be gathered and worked through independently of the prose.

## Adding a New Day

Content lives under `passages/<subject>/<NN-chapter-slug>/`.

1. **Passage IDs are serial and never reused.** The SLM subject uses `slm001`, `slm002`, … and `no` follows reading order across the whole subject.
2. **Group topic-wise.** A day's session usually spans several chapters. Put each passage where the topic belongs, not where the session ended; the `date` field preserves the serial record.
3. **Register the passage** in that chapter's `_chapter.json`:
   ```json
   { "id": "slm022", "no": 22, "title": "…", "tags": ["topic", "Day 2"],
     "date": "YYYY-MM-DD", "links": ["slm008"] }
   ```
   - `tags[0]` is what shows in the index meta line.
   - `links` are cross-references; they drive the Atlas graph and the "Bound to" footer.
4. **New chapter?** Create the directory with a `_chapter.json`, then add its slug to `passages/<subject>/_subject.json`.
   **New subject?** Create `_subject.json` and add the directory to `passages/subjects.json`.
5. **Passage HTML** is a fragment, not a document. The whole of the permitted skeleton:
   ```html
   <h2>Title</h2>
   <div class="passage-meta">№ N · subject · tag</div>
   <p><span style="float: left; font-size: 76px; line-height: .68; padding: 10px 12px 0 0;">X</span>…</p>
   <p>…</p>
   <div class="diagram-container" data-diagram="slmNNN"></div>
   <div class="spark-section">…</div>
   <div class="artifact-container"></div>
   <div class="bound" id="bound-slmNNN"></div>
   ```
   The opening capital is set as a drop cap, so the first paragraph is written
   without it. Inside the prose only `<strong>`, `<em>`, `<a>` and `$…$` are used.

## Plates

Structure is shown, never listed. A plate is a Rough.js drawing registered as
`PLATES.slmNNN` in `js/diagrams/rough-diagrams.js` and placed with
`<div class="diagram-container" data-diagram="slmNNN"></div>`.

Reusable pieces already in that file: `mergeTrace` for BPE traces, plus
`box`, `arrow`, `symbolRow`, `text` and `caption`. Every plate ends with a
`caption()` — a short small-caps line, not a sentence.

Reach for a plate when the content is a trace, a pipeline, a comparison of
magnitudes, a timeline or an anatomical figure. Everything else is prose.
