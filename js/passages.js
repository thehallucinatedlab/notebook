/**
 * passages.js — Loads subjects, chapters, and passages lazily.
 * Metadata is loaded upfront; passage HTML is fetched only when scrolled into view.
 */
window.NBPassages = (() => {
  const PASSAGES_ROOT = 'passages/';
  let allPassages = [];
  let allChapters = [];
  let lazyObserver = null;

  async function loadAll() {
    const content = document.getElementById('fl-content');
    if (!content) return;

    const [frontHTML, indexHTML, colophonHTML] = await Promise.all([
      fetchHTML('components/frontispiece.html'),
      fetchHTML('components/index-section.html'),
      fetchHTML('components/colophon.html')
    ]);

    content.innerHTML = frontHTML + indexHTML;

    const registry = await fetchJSON(PASSAGES_ROOT + 'subjects.json');
    const romanLabels = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

    for (const subjectDir of registry.subjects) {
      const subjects = await fetchJSON(PASSAGES_ROOT + subjectDir + '/_subject.json');

      content.innerHTML += '<section id="subject-' + subjectDir + '" style="padding: 0;">';
      content.innerHTML += '<div class="subject-header"><div style="font-family: \'IM Fell English SC\', serif; font-size: 14px; letter-spacing: 5px; color: #6b675a;">Subject</div><h2>' + subjects.title + '</h2></div>';

      for (let ci = 0; ci < subjects.chapters.length; ci++) {
        const chSlug = subjects.chapters[ci];
        const chapter = await fetchJSON(PASSAGES_ROOT + subjectDir + '/' + chSlug + '/_chapter.json');
        chapter.slug = chSlug;
        chapter._subjectTitle = subjects.title;
        chapter._subjectDir = subjectDir;
        chapter._chapterLabel = 'Chapter ' + (romanLabels[ci] || (ci + 1));
        allChapters.push(chapter);

        content.innerHTML += '<div class="chapter" id="ch-' + chSlug + '">';
        content.innerHTML += '<div class="chapter-header"><div style="font-family: \'IM Fell English SC\', serif; font-size: 13px; letter-spacing: 4px; color: #6b675a;">' + chapter._chapterLabel + '</div><h3>' + chapter.title + '</h3></div>';

        for (let i = 0; i < chapter.passages.length; i++) {
          const pm = chapter.passages[i];
          pm._subjectDir = subjectDir;
          pm._chapterSlug = chSlug;
          pm._chapterTitle = chapter.title;
          pm._htmlPath = PASSAGES_ROOT + subjectDir + '/' + chSlug + '/' + pm.id + '.html';
          allPassages.push(pm);

          const article = document.createElement('article');
          article.id = pm.id;
          article.innerHTML = '<div class="passage-lazy" data-src="' + pm._htmlPath + '">'
            + '<h2>' + pm.title + '</h2>'
            + '<div class="passage-meta">№ ' + pm.no + ' · ' + (pm.tags[0] || '') + '</div>'
            + '<div style="color: #6b675a; font-style: italic; padding: 20px 0; font-size: 15px;">Loading…</div>'
            + '</div>';
          content.appendChild(article);

          if (i < chapter.passages.length - 1) {
            content.innerHTML += '<div class="divider"><span class="divider-line"></span><span class="divider-mark">❦</span><span class="divider-line"></span></div>';
          }
        }

        content.innerHTML += '</div>';
        content.innerHTML += '<div class="divider"><span class="divider-line"></span><span class="divider-mark">❦</span><span class="divider-line"></span></div>';
      }

      content.innerHTML += '</section>';
      content.innerHTML += '<div class="divider"><span class="divider-line"></span><span class="divider-mark">❦</span><span class="divider-line"></span></div>';
    }

    content.innerHTML += colophonHTML;

    buildIndex();
    buildRailItems();
    setupLazyLoading();

    return { allPassages, allChapters };
  }

  function setupLazyLoading() {
    lazyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          loadPassage(el);
          lazyObserver.unobserve(el);
        }
      });
    }, { rootMargin: '400px' });

    document.querySelectorAll('.passage-lazy').forEach(el => lazyObserver.observe(el));
  }

  function loadPassage(el) {
    const src = el.getAttribute('data-src');
    if (!src || el.dataset.loaded) return;
    el.dataset.loaded = 'loading';

    fetchHTML(src).then(html => {
      el.innerHTML = html;
      el.dataset.loaded = 'true';

      if (typeof renderMathInElement !== 'undefined') {
        renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true }
          ],
          throwOnError: false
        });
      }

      try { NBRoughDiagrams.renderAll(); } catch (e) {}
      try { NBD3Plots.renderAll(); } catch (e) {}
      try { NBMetricsViz.renderAll(); } catch (e) {}

      const article = el.closest('article');
      if (article) buildBoundsForPassage(article.id);

      if (typeof io !== 'undefined') {
        el.querySelectorAll('[data-reveal]').forEach(child => io.observe(child));
      }
    }).catch(err => {
      el.innerHTML = '<div style="color: #8b4513; padding: 20px; font-style: italic;">Passage could not be loaded.</div>';
      console.warn('Lazy load failed:', src, err);
    });
  }

  function loadPassageById(id) {
    const el = document.querySelector('#' + id + ' .passage-lazy');
    if (el && !el.dataset.loaded) {
      loadPassage(el);
    }
  }

  /**
   * Builds the hierarchical index:
   *   Subject  ▸  Chapter  ▸  Passage  ▸  Subtopic
   * Every level above a passage is a collapsible dropdown.
   */
  function buildIndex() {
    const box = document.getElementById('fl-index');
    if (!box) return;
    box.innerHTML = '';

    const grouped = {};
    for (const ch of allChapters) {
      const key = ch._subjectTitle;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(ch);
    }

    for (const [subjectTitle, chapters] of Object.entries(grouped)) {
      const totalPassages = chapters.reduce((s, ch) => s + ch.passages.length, 0);

      const subj = document.createElement('div');
      subj.className = 'index-subject';
      subj.innerHTML = '<span class="caret">▶</span>'
        + '<span class="subj-title">' + subjectTitle + '</span>'
        + '<span class="subj-count">' + chapters.length + ' chapters · ' + totalPassages + ' passages</span>';
      box.appendChild(subj);

      const chaptersDiv = document.createElement('div');
      chaptersDiv.className = 'index-chapters';

      for (const ch of chapters) {
        const chHead = document.createElement('div');
        chHead.className = 'index-chapter';
        chHead.innerHTML = '<span class="caret">▶</span>'
          + '<span class="ch-label">' + ch._chapterLabel + '</span>'
          + '<span class="ch-title">' + ch.title + '</span>'
          + '<span class="ch-count">' + ch.passages.length + '</span>';
        chaptersDiv.appendChild(chHead);

        const passagesDiv = document.createElement('div');
        passagesDiv.className = 'index-passages';

        for (const pm of ch.passages) {
          const sections = pm.sections || [];

          const row = document.createElement('div');
          row.className = 'index-passage-row';

          const sub = document.createElement('span');
          sub.className = 'sub-caret';
          sub.textContent = sections.length ? '▸' : '';

          const a = document.createElement('a');
          a.href = '#' + pm.id;
          a.className = 'index-passage';
          a.innerHTML = '<span class="pass-title">' + pm.title + '</span>'
            + '<span class="pass-dots"></span>'
            + '<span class="pass-meta">' + (pm.tags[0] || '') + ' · №' + pm.no + '</span>';
          a.addEventListener('click', () => loadPassageById(pm.id));

          row.appendChild(sub);
          row.appendChild(a);
          passagesDiv.appendChild(row);

          if (sections.length) {
            const subsDiv = document.createElement('div');
            subsDiv.className = 'index-subtopics';
            for (const sec of sections) {
              const sa = document.createElement('a');
              sa.href = '#' + sec.id;
              sa.className = 'index-subtopic';
              sa.textContent = sec.title;
              sa.addEventListener('click', (e) => {
                e.preventDefault();
                jumpToSection(pm.id, sec.id);
              });
              subsDiv.appendChild(sa);
            }
            passagesDiv.appendChild(subsDiv);

            sub.onclick = (e) => {
              e.stopPropagation();
              const open = subsDiv.classList.toggle('open');
              sub.classList.toggle('open', open);
            };
          }
        }

        chaptersDiv.appendChild(passagesDiv);

        chHead.onclick = () => {
          const open = passagesDiv.classList.toggle('open');
          chHead.classList.toggle('open', open);
        };
      }

      box.appendChild(chaptersDiv);

      subj.onclick = () => {
        const isOpen = chaptersDiv.classList.toggle('open');
        subj.classList.toggle('open', isOpen);
      };
    }

    wireIndexControls();
  }

  function wireIndexControls() {
    const expand = document.getElementById('fl-index-expand');
    const collapse = document.getElementById('fl-index-collapse');
    const sel = '.index-subject, .index-chapters, .index-chapter, .index-passages, .index-subtopics, .sub-caret';
    if (expand) expand.onclick = () => document.querySelectorAll(sel).forEach(el => el.classList.add('open'));
    if (collapse) collapse.onclick = () => document.querySelectorAll(sel).forEach(el => el.classList.remove('open'));
  }

  /** Loads a passage if needed, then scrolls to one of its subtopic anchors. */
  function jumpToSection(passageId, anchorId) {
    loadPassageById(passageId);
    let tries = 0;
    (function attempt() {
      if (document.getElementById(anchorId)) { NBNav.jump(anchorId); return; }
      if (++tries > 50) { NBNav.jump(passageId); return; }
      setTimeout(attempt, 60);
    })();
  }

  function buildRailItems() {
    const items = [{ id: 'index', label: 'Index', glyph: '·' }];

    let lastSubject = null;
    for (const ch of allChapters) {
      if (ch._subjectTitle !== lastSubject) {
        items.push({ id: 'ch-' + ch.slug, label: ch._subjectTitle, glyph: '§', isSubject: true });
        lastSubject = ch._subjectTitle;
      }
      items.push({ id: 'ch-' + ch.slug, label: ch.title, glyph: '§' });
      for (const pm of ch.passages) {
        items.push({ id: pm.id, label: '№' + pm.no + ' · ' + pm.title, glyph: '·' });
      }
    }

    items.push({ id: 'colophon', label: 'Colophon', glyph: '·' });
    NBNav.init(items);
  }

  function buildBoundsForPassage(passageId) {
    const bound = document.getElementById('bound-' + passageId);
    if (!bound || bound.dataset.built) return;
    bound.dataset.built = 'true';

    const pm = allPassages.find(p => p.id === passageId);
    if (!pm || !(pm.links || []).length) return;

    const label = document.createElement('span');
    label.className = 'bound-label';
    label.textContent = 'Bound to';
    bound.appendChild(label);

    const row = document.createElement('div');
    row.style.cssText = 'display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px;';

    for (const linkId of pm.links) {
      const target = allPassages.find(p => p.id === linkId);
      if (!target) continue;
      const a = document.createElement('a');
      a.href = '#' + linkId;
      a.className = 'bound-link';
      a.textContent = target.title + ' · №' + target.no;
      a.addEventListener('click', () => loadPassageById(linkId));
      row.appendChild(a);
    }

    if (row.children.length) bound.appendChild(row);
  }

  function getAllPassages() { return allPassages; }
  function getPassageMeta() {
    const meta = {};
    allPassages.forEach(p => { meta[p.id] = p; });
    return meta;
  }

  async function fetchHTML(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load ' + url + ': ' + res.status);
    return res.text();
  }

  async function fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load ' + url + ': ' + res.status);
    return res.json();
  }

  return { loadAll, getAllPassages, getPassageMeta };
})();
