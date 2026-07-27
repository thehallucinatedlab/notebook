/**
 * rough-diagrams.js — Hand-drawn plates using Rough.js.
 *
 * Passages are flowing prose; anything that needs to be *shown* rather than
 * said becomes a plate here. Renders into .diagram-container elements
 * carrying a data-diagram attribute.
 */
window.NBRoughDiagrams = (() => {
  const INK = '#16150f', PAPER = '#fcfbf7', ACCENT = '#6b675a';
  const BOX = { fill: PAPER, stroke: INK, strokeWidth: 1.5, roughness: 1.5, fillStyle: 'solid' };
  const SOFT = { fill: '#f1efe7', stroke: ACCENT, strokeWidth: 1, roughness: 1.6, fillStyle: 'solid' };
  const LINE = { stroke: INK, strokeWidth: 1.2, roughness: 1 };
  const HAIR = { stroke: ACCENT, strokeWidth: .7, roughness: .8 };
  const DASH = { stroke: ACCENT, strokeWidth: .9, roughness: .9, strokeLineDash: [6, 4] };

  const SC = 'font-family: IM Fell English SC, serif; font-size: 12px; fill: ' + INK + '; text-anchor: middle; letter-spacing: 1.5px;';
  const SCL = 'font-family: IM Fell English SC, serif; font-size: 11px; fill: ' + ACCENT + '; text-anchor: start; letter-spacing: 2px;';
  const IT = 'font-family: IM Fell English, serif; font-size: 12.5px; fill: ' + ACCENT + '; font-style: italic; text-anchor: middle;';
  const ITL = 'font-family: IM Fell English, serif; font-size: 12.5px; fill: ' + ACCENT + '; font-style: italic; text-anchor: start;';
  const MONO = 'font-family: Consolas, DejaVu Sans Mono, monospace; font-size: 13px; fill: ' + INK + '; text-anchor: middle;';
  const MONOL = 'font-family: Consolas, DejaVu Sans Mono, monospace; font-size: 13px; fill: ' + INK + '; text-anchor: start;';

  function renderAll() {
    document.querySelectorAll('[data-diagram]').forEach(container => {
      if (container.dataset.drawn) return;
      const fn = PLATES[container.getAttribute('data-diagram')];
      if (!fn) return;
      try { fn(container); container.dataset.drawn = 'true'; }
      catch (e) { console.warn('plate failed:', container.getAttribute('data-diagram'), e); }
    });
  }

  // ---------------------------------------------------------------- helpers

  function svgOf(container, W, H) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', '100%');
    container.appendChild(svg);
    svg._rc = rough.svg(svg);
    return svg;
  }

  function text(svg, x, y, str, style) {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', x); t.setAttribute('y', y);
    t.setAttribute('style', style); t.textContent = str;
    svg.appendChild(t);
    return t;
  }

  function box(svg, x, y, w, h, str, style, textStyle) {
    svg.appendChild(svg._rc.rectangle(x, y, w, h, style || BOX));
    if (str) text(svg, x + w / 2, y + h / 2 + 4.5, str, textStyle || SC);
  }

  function arrow(svg, x1, y1, x2, y2, style) {
    const s = style || LINE;
    svg.appendChild(svg._rc.line(x1, y1, x2, y2, s));
    const a = Math.atan2(y2 - y1, x2 - x1);
    svg.appendChild(svg._rc.line(x2, y2, x2 - 8 * Math.cos(a - .4), y2 - 8 * Math.sin(a - .4), s));
    svg.appendChild(svg._rc.line(x2, y2, x2 - 8 * Math.cos(a + .4), y2 - 8 * Math.sin(a + .4), s));
  }

  function caption(container, str) {
    const d = document.createElement('div');
    d.className = 'diagram-caption';
    d.textContent = str;
    container.appendChild(d);
  }

  /** A row of small boxed symbols — one cell per token piece. */
  function symbolRow(svg, x, y, pieces, cellH) {
    const h = cellH || 26;
    let cx = x;
    pieces.forEach(p => {
      const w = Math.max(24, p.length * 9 + 14);
      svg.appendChild(svg._rc.rectangle(cx, y, w, h, p.length > 1 ? SOFT : BOX));
      text(svg, cx + w / 2, y + h / 2 + 4.5, p, MONO);
      cx += w + 5;
    });
    return cx;
  }

  /**
   * A merge trace: successive states of a corpus as BPE merges pairs.
   * rows: [{ label, states: [[piece,…], …] }]  drawn one state per stage row.
   */
  function mergeTrace(container, spec) {
    const stages = spec.stages;
    const rowH = 34, stageGap = 22;
    const H = 46 + stages.length * (spec.words.length * rowH + stageGap);
    const svg = svgOf(container, 760, H);

    let y = 30;
    stages.forEach((stage, si) => {
      text(svg, 16, y - 10, stage.label, SCL);
      if (si) svg.appendChild(svg._rc.line(16, y - 26, 744, y - 26, HAIR));
      stage.words.forEach((pieces, wi) => {
        const end = symbolRow(svg, 150, y, pieces);
        text(svg, 140, y + 18, spec.words[wi], 'font-family: IM Fell English, serif; font-size: 14px; fill: ' + INK + '; text-anchor: end;');
        if (spec.counts) text(svg, end + 12, y + 18, '×' + spec.counts[wi], ITL);
        y += rowH;
      });
      y += stageGap;
    });
    caption(container, spec.caption);
  }

  // ----------------------------------------------------------------- plates

  const PLATES = {};

  /** № 1 — vocabulary training happens once; encoding happens every time. */
  PLATES.slm001 = (c) => {
    const svg = svgOf(c, 760, 300);
    text(svg, 380, 18, 'ONCE, BEFORE THE MODEL EXISTS', SC);
    [[40, 34, 170, 46, 'RAW CORPUS'], [295, 34, 170, 46, 'BPE'], [550, 34, 170, 46, 'VOCAB + MERGES']]
      .forEach(b => box(svg, ...b));
    arrow(svg, 210, 57, 295, 57); arrow(svg, 465, 57, 550, 57);
    text(svg, 635, 98, 'frozen files on disk', IT);

    svg.appendChild(svg._rc.line(20, 122, 740, 122, DASH));

    text(svg, 380, 150, 'EVERY TIME TEXT ENTERS THE MODEL', SC);
    [[20, 166, 130, 46, 'TEXT'], [200, 166, 140, 46, 'TOKENS'], [390, 166, 140, 46, 'INTEGER IDS'], [580, 166, 150, 46, 'VECTORS']]
      .forEach(b => box(svg, ...b));
    arrow(svg, 150, 189, 200, 189); arrow(svg, 340, 189, 390, 189); arrow(svg, 530, 189, 580, 189);
    text(svg, 175, 232, 'merge rules', IT);
    text(svg, 365, 232, 'vocabulary', IT);
    text(svg, 555, 232, 'embedding rows', IT);
    arrow(svg, 635, 84, 655, 164, DASH);
    text(svg, 380, 275, 'decoding runs the lower row backwards', IT);
    caption(c, 'The two phases');
  };

  /** № 2 — BPE merging its way through a small anatomy corpus. */
  PLATES.slm002 = (c) => mergeTrace(c, {
    words: ['femur', 'femoral', 'tibia', 'tibial'],
    counts: [5, 3, 4, 2],
    stages: [
      { label: 'START — LOOSE CHARACTERS', words: [
        ['f','e','m','u','r'], ['f','e','m','o','r','a','l'], ['t','i','b','i','a'], ['t','i','b','i','a','l'] ] },
      { label: 'AFTER f+e → fe, THEN fe+m → fem   (8, 8)', words: [
        ['fem','u','r'], ['fem','o','r','a','l'], ['t','i','b','i','a'], ['t','i','b','i','a','l'] ] },
      { label: 'AFTER FOUR MERGES ON t+i …   (6)', words: [
        ['fem','u','r'], ['fem','o','r','a','l'], ['tibia'], ['tibia','l'] ] },
      { label: 'SETTLED', words: [
        ['femur'], ['fem','oral'], ['tibia'], ['tibia','l'] ] }
    ],
    caption: 'fem emerges without being told'
  });

  /** № 3 — merge rules are an ordered list, and rank decides the split. */
  PLATES.slm003 = (c) => {
    const svg = svgOf(c, 760, 300);
    text(svg, 30, 20, 'merges.txt — RANK ORDER', SCL);
    const rules = ['Ġ t', 'Ġ a', 'h e', 'i n', 'r e', 'o n', 'Ġt he'];
    svg.appendChild(svg._rc.rectangle(30, 32, 250, 205, BOX));
    rules.forEach((r, i) => {
      text(svg, 48, 58 + i * 26, String(i + 1) + '.', ITL);
      text(svg, 80, 58 + i * 26, r, MONOL);
    });
    text(svg, 30, 262, 'Ġ marks a leading space', ITL);
    text(svg, 30, 282, 'rule 7 is built from rules 1 and 3', ITL);

    arrow(svg, 292, 130, 350, 130);
    text(svg, 380, 20, 'ENCODING "there"', SCL);
    const steps = [
      ['t','h','e','r','e'],
      ['t','he','r','e'],
      ['t','he','re']
    ];
    steps.forEach((s, i) => {
      symbolRow(svg, 380, 44 + i * 46, s);
      text(svg, 620, 62 + i * 46, i === 0 ? 'start' : 'rule ' + (i === 1 ? '3' : '5'), ITL);
    });
    svg.appendChild(svg._rc.line(380, 190, 730, 190, HAIR));
    text(svg, 380, 212, 'whichever rule ranks lower fires first —', ITL);
    text(svg, 380, 232, 'so "the"+"re" or "t"+"here", never both', ITL);
    caption(c, 'Rank, not grammar, decides the cut');
  };

  /** № 5 — the byte floor, and the fallback that cannot fail. */
  PLATES.slm005 = (c) => {
    const svg = svgOf(c, 760, 270);
    box(svg, 250, 22, 260, 40, 'MERGED TOKENS', BOX);
    text(svg, 380, 78, 'learned — thousands of them', IT);
    box(svg, 180, 96, 400, 40, 'PAIRS AND FRAGMENTS', SOFT);
    box(svg, 110, 170, 540, 44, 'ALL 256 BYTE VALUES', BOX);
    text(svg, 380, 234, 'the floor — nothing can fall through it', IT);
    arrow(svg, 380, 62, 380, 92, DASH);
    arrow(svg, 380, 136, 380, 166, DASH);

    text(svg, 30, 30, 'acetabulum', MONOL);
    text(svg, 30, 52, '→ acet ab ulum', ITL);
    text(svg, 640, 30, 'Ωπξ', MONOL);
    text(svg, 620, 52, '→ raw bytes', ITL);
    caption(c, 'Why out-of-vocabulary cannot happen');
  };

  /** № 6 — an ID is an address, not a value. */
  PLATES.slm006 = (c) => {
    const svg = svgOf(c, 760, 250);
    box(svg, 40, 40, 150, 44, '" fem"', BOX, MONO);
    text(svg, 115, 104, 'token string', IT);
    arrow(svg, 190, 62, 265, 62);
    box(svg, 265, 40, 130, 44, '22240', BOX, MONO);
    text(svg, 330, 104, 'vocabulary lookup', IT);
    arrow(svg, 395, 62, 470, 62);

    svg.appendChild(svg._rc.rectangle(470, 24, 250, 110, SOFT));
    for (let i = 1; i < 5; i++) svg.appendChild(svg._rc.line(470, 24 + i * 22, 720, 24 + i * 22, HAIR));
    svg.appendChild(svg._rc.rectangle(470, 68, 250, 22, BOX));
    text(svg, 595, 83, '[0.03, -0.71, 0.44, …]', MONO);
    text(svg, 595, 152, 'embedding matrix — row 22240', IT);
    svg.appendChild(svg._rc.line(430, 62, 465, 79, DASH));

    text(svg, 380, 198, 'the model never sees 22240 — only what is stored at it', IT);
    text(svg, 380, 222, 'shuffle every ID before training and the model is identical', IT);
    caption(c, 'The number is a house number');
  };

  /** № 7 — the two tables, and which one is searched. */
  PLATES.slm007 = (c) => {
    const svg = svgOf(c, 760, 290);
    text(svg, 180, 20, 'THE VOCABULARY', SC);
    svg.appendChild(svg._rc.rectangle(40, 32, 280, 150, BOX));
    [['" fem"', '22240'], ['"ur"', '333'], ['" with"', '351']].forEach((r, i) => {
      text(svg, 75, 62 + i * 34, r[0], MONOL);
      text(svg, 210, 62 + i * 34, '↔', MONOL);
      text(svg, 245, 62 + i * 34, r[1], MONOL);
    });
    text(svg, 180, 204, 'a file. nothing learned.', IT);
    text(svg, 180, 226, 'strings are matched here', IT);

    text(svg, 580, 20, 'THE EMBEDDING MATRIX', SC);
    svg.appendChild(svg._rc.rectangle(440, 32, 280, 150, SOFT));
    for (let i = 1; i < 6; i++) svg.appendChild(svg._rc.line(440, 32 + i * 25, 720, 32 + i * 25, HAIR));
    svg.appendChild(svg._rc.rectangle(440, 82, 280, 25, BOX));
    text(svg, 580, 99, '0.03  -0.71  0.44  …', MONO);
    text(svg, 580, 204, 'weights. learned.', IT);
    text(svg, 580, 226, 'never searched — only indexed', IT);

    arrow(svg, 325, 95, 435, 95);
    text(svg, 380, 86, 'ID', SCL);
    svg.appendChild(svg._rc.line(40, 258, 720, 258, HAIR));
    text(svg, 380, 280, 'neither table changes between one message and the next', IT);
    caption(c, 'Two tables, two jobs');
  };

  /** № 9 — what a bigger vocabulary buys and what it costs. */
  PLATES.slm009 = (c) => {
    const svg = svgOf(c, 760, 280);
    text(svg, 380, 20, 'EMBEDDING TABLE AT d = 768', SC);
    [['V = 32,000', 24.6, 150], ['V = 100,000', 76.8, 460]].forEach(([lab, m, x]) => {
      const w = m * 3.4;
      svg.appendChild(svg._rc.rectangle(x - w / 2, 40, w, 46, SOFT));
      text(svg, x, 68, m + 'M params', MONO);
      text(svg, x, 106, lab, SC);
    });

    svg.appendChild(svg._rc.line(60, 136, 700, 136, HAIR));
    text(svg, 380, 162, 'AND ON THE OTHER SIDE', SC);
    box(svg, 60, 178, 300, 40, 'PARAMETERS — LINEAR IN V', BOX);
    box(svg, 400, 178, 300, 40, 'ATTENTION — QUADRATIC IN n', SOFT);
    text(svg, 210, 240, 'a bigger vocabulary costs here', IT);
    text(svg, 550, 240, 'and saves here', IT);
    text(svg, 380, 268, 'which is why the optimum sits in the tens of thousands', IT);
    caption(c, 'The trade that sets vocabulary size');
  };

  /** № 10 — renumbering breaks every learned row. */
  PLATES.slm010 = (c) => {
    const svg = svgOf(c, 760, 250);
    text(svg, 190, 20, 'AS TRAINED', SC);
    box(svg, 60, 34, 260, 40, '" fem"  →  22240', BOX, MONO);
    arrow(svg, 190, 74, 190, 108);
    box(svg, 60, 108, 260, 40, 'row 22240 — femur lore', SOFT, MONO);
    text(svg, 190, 176, 'the row means what the ID meant', IT);

    text(svg, 570, 20, 'AFTER RENUMBERING', SC);
    box(svg, 440, 34, 260, 40, '" ren"  →  22240', BOX, MONO);
    arrow(svg, 570, 74, 570, 108);
    box(svg, 440, 108, 260, 40, 'row 22240 — femur lore', SOFT, MONO);
    text(svg, 570, 176, 'kidneys, answered with femurs', IT);
    svg.appendChild(svg._rc.line(455, 122, 685, 136, { stroke: INK, strokeWidth: 1.6, roughness: 1.8 }));

    svg.appendChild(svg._rc.line(380, 30, 380, 190, DASH));
    text(svg, 380, 226, 'appending new IDs is safe; renumbering old ones is not', IT);
    caption(c, 'Why the numbering is frozen');
  };

  /** № 11 — extension appends rows, it never renumbers. */
  PLATES.slm011 = (c) => {
    const svg = svgOf(c, 760, 260);
    svg.appendChild(svg._rc.rectangle(210, 30, 340, 120, SOFT));
    for (let i = 1; i < 5; i++) svg.appendChild(svg._rc.line(210, 30 + i * 24, 550, 30 + i * 24, HAIR));
    text(svg, 380, 96, 'rows 0 … 31,999 — untouched', MONO);
    text(svg, 380, 20, 'THE EXISTING EMBEDDING TABLE', SC);

    svg.appendChild(svg._rc.rectangle(210, 150, 340, 52, BOX));
    text(svg, 380, 172, 'rows 32,000 +', MONO);
    text(svg, 380, 192, 'acetabulum, articulates, …', MONO);
    arrow(svg, 600, 120, 555, 172, DASH);
    text(svg, 610, 112, 'appended', ITL);

    text(svg, 380, 228, 'initialised as the mean of the pieces they replace,', IT);
    text(svg, 380, 250, 'then trained alone before anything else is unfrozen', IT);
    caption(c, 'Vocabulary extension');
  };

  /** № 13 — the lineage, as a dated line. */
  PLATES.slm013 = (c) => {
    const svg = svgOf(c, 760, 220);
    svg.appendChild(svg._rc.line(50, 110, 715, 110, LINE));
    const marks = [
      [70, '1994', 'Gage — BPE', 'as file compression'],
      [215, '2012', 'WordPiece', 'voice search'],
      [360, '2015', 'Sennrich', 'BPE for rare words'],
      [505, '2018', 'SentencePiece', 'no pre-tokenizer'],
      [660, '2019', 'byte-level BPE', 'UNK made impossible']
    ];
    marks.forEach(([x, yr, name, sub], i) => {
      svg.appendChild(svg._rc.circle(x, 110, 11, i === 2 ? { ...BOX, fill: INK } : BOX));
      const up = i % 2 === 0;
      svg.appendChild(svg._rc.line(x, up ? 104 : 116, x, up ? 76 : 144, HAIR));
      text(svg, x, up ? 66 : 162, yr, SC);
      text(svg, x, up ? 48 : 180, name, IT);
      text(svg, x, up ? 32 : 196, sub, IT);
    });
    caption(c, 'A compression trick, borrowed');
  };

  /** № 14 — the classic worked example. */
  PLATES.slm014 = (c) => mergeTrace(c, {
    words: ['low_', 'lower_', 'newest_', 'widest_'],
    counts: [5, 2, 6, 3],
    stages: [
      { label: 'START', words: [
        ['l','o','w','_'], ['l','o','w','e','r','_'], ['n','e','w','e','s','t','_'], ['w','i','d','e','s','t','_'] ] },
      { label: 'MERGES 1–3 — es, est, est_   (9 each)', words: [
        ['l','o','w','_'], ['l','o','w','e','r','_'], ['n','e','w','est_'], ['w','i','d','est_'] ] },
      { label: 'MERGES 4–8 — lo, low, ne, new, newest_', words: [
        ['low','_'], ['low','e','r','_'], ['newest_'], ['w','i','d','est_'] ] }
    ],
    caption: 'low, and the superlative est_, fall out on their own'
  });

  /** № 15 — a Greek root out of pure counting. */
  PLATES.slm015 = (c) => mergeTrace(c, {
    words: ['cardio', 'cardiac', 'carditis'],
    counts: [3, 2, 1],
    stages: [
      { label: 'START', words: [
        ['c','a','r','d','i','o'], ['c','a','r','d','i','a','c'], ['c','a','r','d','i','t','i','s'] ] },
      { label: 'MERGES 1–4 — ca, car, card, cardi   (6 each)', words: [
        ['cardi','o'], ['cardi','a','c'], ['cardi','t','i','s'] ] },
      { label: 'MERGE 5 — cardi + o   (3)', words: [
        ['cardio'], ['cardi','a','c'], ['cardi','t','i','s'] ] }
    ],
    caption: 'cardi — heart — found by counting alone'
  });

  /** № 16 — the rule set for problem two. */
  PLATES.slm016 = (c) => {
    const svg = svgOf(c, 760, 240);
    text(svg, 250, 20, 'P2 — MERGE RULES, IN RANK ORDER', SC);
    svg.appendChild(svg._rc.rectangle(230, 32, 300, 178, BOX));
    ['e s', 'es t', 'b a', 'ba t', 't i', 'ti n', 'tin g'].forEach((r, i) => {
      text(svg, 262, 58 + i * 22, String(i + 1) + '.', ITL);
      text(svg, 300, 58 + i * 22, r, MONOL);
    });
    text(svg, 380, 234, 'encode  batting,  then  besting', IT);
    caption(c, 'Rank order decides — not what looks natural');
  };

  /** № 17 — the asymmetry that rules out e. */
  PLATES.slm017 = (c) => {
    const svg = svgOf(c, 760, 250);
    const x0 = 90, y0 = 190, w = 250, h = 150;
    [[x0, 'COST OF VOCABULARY'], [x0 + 340, 'COST OF LENGTH']].forEach(([x, lab], k) => {
      svg.appendChild(svg._rc.line(x, y0, x + w, y0, LINE));
      svg.appendChild(svg._rc.line(x, y0, x, y0 - h, LINE));
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        pts.push([x + t * w, y0 - (k ? t * t : t) * (h - 20)]);
      }
      svg.appendChild(svg._rc.linearPath(pts, { stroke: INK, strokeWidth: 1.8, roughness: 1.2 }));
      text(svg, x + w / 2, y0 + 26, lab, SC);
      text(svg, x + w / 2, y0 + 46, k ? 'quadratic in n' : 'linear in V', IT);
    });
    text(svg, 380, 232, 'punished quadratically on one side only — so the optimum runs large', IT);
    caption(c, 'Why the radix argument does not carry over');
  };

  /** № 18 — total cost against vocabulary size, with its minimum. */
  PLATES.slm018 = (c) => {
    const svg = svgOf(c, 760, 260);
    const x0 = 150, y0 = 200, w = 460, h = 160;
    svg.appendChild(svg._rc.line(x0, y0, x0 + w, y0, LINE));
    svg.appendChild(svg._rc.line(x0, y0, x0, y0 - h, LINE));
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = 0.06 + (i / 40) * 0.94;
      const cost = (0.9 * Math.exp(2.4 * t) + 0.55) / t;
      pts.push([x0 + t * w, y0 - Math.min(h - 12, (cost / 9) * h)]);
    }
    svg.appendChild(svg._rc.linearPath(pts, { stroke: INK, strokeWidth: 1.8, roughness: 1.1 }));

    let best = pts[0];
    pts.forEach(p => { if (p[1] > best[1]) best = p; });
    svg.appendChild(svg._rc.circle(best[0], best[1], 10, { ...BOX, fill: INK }));
    svg.appendChild(svg._rc.line(best[0], best[1] + 8, best[0], y0, DASH));
    text(svg, best[0], y0 + 24, 'V d (ln V − 1) = N', SC);

    text(svg, x0 + w / 2, y0 + 52, 'vocabulary size  V', IT);
    text(svg, 80, 40, 'TOTAL', SCL); text(svg, 80, 56, 'COMPUTE', SCL);
    text(svg, 250, 60, 'sequences too long', IT);
    text(svg, 560, 60, 'table too heavy', IT);
    caption(c, 'The minimum moves with the model, so it is no constant');
  };

  /** № 19 — parameters grew five orders of magnitude; vocabulary barely moved. */
  PLATES.slm019 = (c) => {
    const svg = svgOf(c, 760, 270);
    const rows = [
      ['GPT-2', '1.5 B', 50257, 40],
      ['Llama 2', '70 B', 32000, 92],
      ['Llama 3', '405 B', 128256, 144],
      ['frontier', '10² – 10³ B', 256000, 196]
    ];
    text(svg, 130, 24, 'MODEL', SCL); text(svg, 300, 24, 'PARAMETERS', SCL); text(svg, 470, 24, 'VOCABULARY', SCL);
    svg.appendChild(svg._rc.line(120, 32, 700, 32, HAIR));
    rows.forEach(([n, p, v, y]) => {
      text(svg, 130, y + 4, n, 'font-family: IM Fell English, serif; font-size: 15px; fill: ' + INK + '; text-anchor: start;');
      text(svg, 300, y + 4, p, MONOL);
      svg.appendChild(svg._rc.rectangle(470, y - 12, (v / 256000) * 200, 20, SOFT));
      text(svg, 690, y + 4, v.toLocaleString(), 'font-family: Consolas, monospace; font-size: 12px; fill: ' + ACCENT + '; text-anchor: end;');
    });
    svg.appendChild(svg._rc.line(120, 222, 700, 222, HAIR));
    text(svg, 380, 248, 'parameters up by five orders of magnitude; vocabulary about fourfold', IT);
    caption(c, 'The parameters are in the layers, not the vocabulary');
  };

  /** № 21 — the cup and the head that sits in it. */
  PLATES.slm021 = (c) => {
    const svg = svgOf(c, 760, 280);
    const rc = svg._rc;
    // pelvis fragment with the socket cut into it
    svg.appendChild(rc.path('M 250 40 L 430 40 Q 470 110 430 180 L 250 180 Q 210 110 250 40 Z',
      { fill: '#f1efe7', stroke: INK, strokeWidth: 1.6, roughness: 1.8, fillStyle: 'hachure', hachureAngle: 55, hachureGap: 6 }));
    svg.appendChild(rc.arc(430, 110, 96, 132, -Math.PI / 2, Math.PI / 2, true,
      { fill: PAPER, stroke: INK, strokeWidth: 1.8, roughness: 1.5, fillStyle: 'solid' }));
    // femoral head and neck
    svg.appendChild(rc.circle(452, 110, 62, { fill: PAPER, stroke: INK, strokeWidth: 1.8, roughness: 1.4, fillStyle: 'solid' }));
    svg.appendChild(rc.path('M 474 132 L 560 214 L 596 186 L 506 108 Z',
      { fill: PAPER, stroke: INK, strokeWidth: 1.6, roughness: 1.6, fillStyle: 'solid' }));

    svg.appendChild(rc.line(300, 118, 250, 150, HAIR));
    text(svg, 244, 158, 'ilium · ischium · pubis, fused', ITL);
    svg.appendChild(rc.line(424, 92, 470, 44, HAIR));
    text(svg, 474, 40, 'acetabulum — the cup', ITL);
    svg.appendChild(rc.line(560, 150, 626, 128, HAIR));
    text(svg, 632, 124, 'head of the femur', ITL);

    text(svg, 380, 252, 'acetum, vinegar  +  -abulum, a small vessel', IT);
    caption(c, 'A little vinegar cup');
  };

  return { renderAll };
})();
