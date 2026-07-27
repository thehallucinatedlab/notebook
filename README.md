# The Notebook

The running record of building a small language model — what we learn each day,
written up serially and grouped by topic.

**Live:** https://thehallucinatedlab.github.io/notebook/

## Layout

```
index.html                 the whole book, assembled client-side
components/                frontispiece, index section, colophon
css/notebook.css           design system
js/                        loading, navigation, search, admin, overlays, diagrams
passages/
  subjects.json            which subjects exist, in order
  <subject>/
    _subject.json          subject title + chapter order
    <NN-chapter>/
      _chapter.json        chapter title + passage metadata
      slmNNN.html          passage body (an HTML fragment)
```

Passage metadata is loaded upfront; passage bodies are fetched lazily as you scroll.

## The Index

Subject ▸ Chapter ▸ Passage ▸ Subtopic — every level above a passage is a dropdown.
"Open all" / "Close all" expand the whole book at once.

## Adding content

See [AGENTS.md](AGENTS.md).

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which publishes the
repository root to GitHub Pages.
