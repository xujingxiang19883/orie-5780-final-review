'use strict';

const main = document.querySelector('#main');
const storageStatus = document.querySelector('#storage-status');
const answerKey = 'orie5780-v1-answer:';
const timerKey = 'orie5780-v1-timer:';
const completionKey = 'orie5780-v1-complete:';
const sessionData = new Map();
let persistent = true;
try {
  localStorage.setItem('orie5780-v1-probe', '1');
  localStorage.removeItem('orie5780-v1-probe');
} catch {
  persistent = false;
  storageStatus.textContent = 'This browser could not save your progress.';
}

const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function read(key) {
  if (sessionData.has(key)) return sessionData.get(key);
  if (!persistent) return '';
  try { return localStorage.getItem(key) ?? ''; }
  catch { return ''; }
}

function write(key, value) {
  sessionData.set(key, value);
  if (!persistent) return;
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    persistent = false;
    storageStatus.textContent = 'This browser could not save your progress.';
  }
}

function timer(exam) {
  try { return JSON.parse(read(timerKey + exam.id)) || {}; }
  catch { return {}; }
}

const testKeys = (exam, index) => exam.sections[index].questions.map((_, i) => `${exam.id}:${index}:${i}`);
const chapterKeys = chapter => chapter.questions.map((_, i) => `${chapter.id}:${i}`);
const answered = keys => keys.filter(key => read(answerKey + key).trim()).length;
const isComplete = key => sharedCompletion.ownerComplete(key) ?? (read(completionKey + key) === '1');
const completed = keys => keys.filter(isComplete).length;
const completionText = keys => `${completed(keys)}/${keys.length} complete · ${answered(keys)} answered`;
const points = section => section.questions.reduce((total, question) => total + question.points, 0);
const examPoints = exam => exam.sections.reduce((total, section) => total + points(section), 0);
const examKeys = exam => exam.sections.flatMap((_, i) => testKeys(exam, i));
const allCompletionKeys = [...chapters.flatMap(chapterKeys), ...exams.flatMap(examKeys)];
const sharedCompletion = createCompletionSync(allCompletionKeys, refreshCompletionViews);
const coreChapters = chapters.filter(chapter => !chapter.supplement);
const questionTotal = chapters.reduce((total, chapter) => total + chapter.questions.length, 0);
const choiceTotal = chapters.reduce((total, chapter) => total + chapter.questions.filter(question => question.type === 'Multiple choice').length, 0);
const num = n => String(n).padStart(2, '0');
const examLabel = e => `Mock exam ${num(exams.indexOf(e) + 1)}`;
const ext = (href, label) => `<a href="${h(href)}" target="_blank" rel="noopener noreferrer">${h(label)}</a>`;
const button = (route, title, cl = '') => `<a class="button ${cl}" href="#${route}">${title}</a>`;
const progress = (done, total) => `<progress class="card-progress" aria-label="Completion progress" value="${done}" max="${total}"></progress>`;
const figureData = [];

let activeExam = null;
let activeChapter = null;
let activeSection = 0;
let timerView = '';

function examCards() {
  return `<div class="exams-grid">${exams.map(exam => {
    const keys = examKeys(exam);
    const done = completed(keys);
    const state = timer(exam);
    const index = Number.isInteger(state.section) ? state.section : 0;
    return `<a class="exam-card" data-completion-exam="${h(exam.id)}" href="#exam/${exam.id}/${index + 1}">
      <span class="pill">${examLabel(exam)}</span>
      <h3>${h(exam.title)}</h3>
      <p>${h(exam.focus)}</p>
      <span class="card-meta">${exam.minutes} minutes · ${examPoints(exam)} points · <span data-personal-count>${done === keys.length ? 'Exam complete' : `${done}/${keys.length} Complete`}</span></span>
      ${progress(done,keys.length)}
    </a>`;
  }).join('')}</div>`;
}

function renderHome() {
  main.innerHTML = `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="kicker">CS 3780 / CS 5780 · FALL 2026</p>
        <h1 id="hero-title">Final Exam Review</h1>
        <p>Take five timed mock exams or practice one of ${coreChapters.length} exam topics. Draft your answers, then reveal worked solutions and explanations.</p>
        <div class="actions">${button('exams','Choose a mock exam','primary')}${button('chapters','Browse practice by topic','secondary')}</div>
      </div>
      <canvas class="hero-art" width="475" height="380" aria-hidden="true"></canvas>
    </section>
    <div class="exam-facts" aria-label="Final exam details">
      <div><span>Date and time</span><strong>Monday, December 14 · 2:00–4:30 p.m. ET</strong></div>
      <div><span>Location</span><strong>Barton Hall Room 100 · East / Center</strong></div>
      <div><span>Exam rules</span><strong>Closed book · One double-sided A4 sheet · No coding</strong></div>
    </div>
    <section class="block" aria-labelledby="home-exams">
      <div class="section-top"><h2 id="home-exams">Mock Exams</h2><a href="#sources">Exam scope</a></div>
      ${examCards()}
    </section>
    <section class="block" aria-labelledby="home-chapters">
      <div class="section-top"><h2 id="home-chapters">Practice by Topic</h2><a href="#chapters">All topics</a></div>
      ${chapterCards(['kernels','cnn','bv','boost','pca','gen'].map(id => chapters.find(chapter => chapter.id === id)))}
    </section>`;
  drawHero(main.querySelector('.hero-art'));
}

function renderExams() {
  main.innerHTML = `<header class="headline"><h1>Mock Exams</h1>
    <p class="lead">Each exam is 150 minutes and has seven sections worth 105 points. Explain false statements and show your work for calculations and derivations. The longer problems put slightly more emphasis on material after the prelim.</p>
  </header>${examCards()}`;
}

function chapterCards(list) {
  return `<div class="chapter-grid">${list.map(chapter => {
    const keys = chapterKeys(chapter);
    const done = completed(keys);
    return `<a href="#chapter/${chapter.id}" class="chapter-card" data-completion-topic="${h(chapter.id)}"
        data-search="${h([`Lecture ${chapter.lecture.replace(/^L0?/,'')}`,chapter.lecture, chapter.title, chapter.focus, chapter.source, ...chapter.questions.flatMap(q => [q.title, q.type, q.source])].join(' ').toLowerCase())}">
      <span class="pill ${chapter.supplement ? 'neutral' : 'green'}">${h(chapter.lecture)}</span>
      <h3>${h(chapter.title)}</h3><p>${h(chapter.focus)}</p>
      <span data-personal-count class="card-meta ${done === keys.length ? 'complete-summary' : ''}">${done === keys.length ? 'Topic complete' : completionText(keys)}</span>
      ${progress(done,chapter.questions.length)}
    </a>`;
  }).join('')}</div>`;
}

function renderChapters() {
  const done = chapters.filter(chapter => completed(chapterKeys(chapter)) === chapter.questions.length).length;
  main.innerHTML = `
    <header class="headline"><h1>Practice by Topic</h1><p class="lead"><span id="personal-topic-total">${done}/${chapters.length}</span> topics complete · ${questionTotal} questions, including ${choiceTotal} multiple-choice questions</p></header>
    <div class="chapter-toolbar">
      <label for="search">Search topics</label>
      <input id="search" type="search" autocomplete="off" placeholder="e.g. PCA, Lecture 19, HW6">
      <span id="search-count" class="card-meta" aria-live="polite">${chapters.length} topics</span>
    </div>
    <section id="core-chapter-list" aria-label="Exam topics">${chapterCards(coreChapters)}</section>
    <section class="block" id="supplement-list" aria-labelledby="supplement-title"><h2 id="supplement-title">Projects and Supplementary Topics</h2>
      ${chapterCards(chapters.filter(chapter => chapter.supplement))}
    </section>`;
}

function figure(spec, location) {
  if (!spec) return '';
  const index = figureData.push(spec) - 1;
  const desc = spec.caption ?? (spec.kind === 'scatter'
    ? spec.points.map(([x,y,label]) => `${label} at (${x}, ${y})`).join('; ')
    : spec.values.map(([label,value]) => `${label}: ${value}${spec.unit}`).join('; '));
  return `<figure class="figure ${location}"><canvas width="400" height="210" data-figure="${index}" role="img" aria-label="${h(desc)}"></canvas><figcaption>${renderMathText(desc)}</figcaption></figure>`;
}

function studyDiagram(key, fallback) {
  const spec = studyDiagrams[key];
  if (!spec || spec.kind === 'scatter') return figure(spec ?? fallback, 'solution-figure');
  let content;
  if (spec.kind === 'grids') {
    content = `<div class="matrix-panels">${spec.grids.map(({name,values,selected=[],winners=[]}) => `
      <div class="diagram-scroll"><table class="diagram-matrix">
        <caption>${h(name)}</caption>
        <tbody>${values.map((row,i) => `<tr>${row.map((cell,j) => {
          const position = i * row.length + j;
          const style = winners.includes(position) ? 'winner' : selected.includes(position) ? 'highlight' : '';
          return `<td class="${style}">${h(cell)}</td>`;
        }).join('')}</tr>`).join('')}</tbody>
      </table></div>`).join('')}</div>`;
  } else {
    content = `<div class="diagram-scroll"><table class="attention-matrix">
      <caption>Causal attention weights</caption>
      <thead><tr><th scope="col">Query ↓ / Key →</th>${spec.values.map((_,i) => `<th scope="col">Key ${i + 1}</th>`).join('')}</tr></thead>
      <tbody>${spec.values.map((_,i) => `<tr class="${i === spec.row ? 'active-query' : ''}">
        <th scope="row">Pos. ${i + 1}</th>
        ${spec.values.map((_,j) => j > i
          ? `<td class="masked">Masked${i === spec.row ? ' · 0' : ''}</td>`
          : `<td>${i === spec.row ? renderMathText(spec.weights[j]) : 'Visible'}</td>`).join('')}
      </tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Value</th>${spec.values.map(value => `<td>${renderMathText(value)}</td>`).join('')}</tr></tfoot>
    </table></div>`;
  }
  return `<figure class="study-diagram">${content}<figcaption>${renderMathText(spec.caption)}</figcaption></figure>`;
}

function solutionTable(key) {
  const data = solutionTables[key];
  if (!data) return '';
  const [caption, headers, rows] = data;
  return `<div class="solution-table-wrap"><table class="solution-table">
    <caption>${renderMathText(caption)}</caption>
    <thead><tr>${headers.map(cell => `<th scope="col">${renderMathText(cell)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([label,...values]) => `<tr><th scope="row">${renderMathText(label)}</th>${values.map(cell => `<td>${renderMathText(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function renderCheatSheetIndex(key) {
  const references = lookupCheatSheet(key);
  const note = cheatSheetNotes[key];
  const entries = references.map(({section,page,column,title,points}) => `<li>
    ${ext(cheatSheetPDF + '#page=' + page, `Page ${page}, ${column} column · §${section} ${title}`)}
    <span>${h(points.join(' · '))}</span>
  </li>`).join('');
  return `<div class="solution-block cheat-sheet-index">
    <h4>Cheat Sheet Index</h4>
    ${entries ? `<ul>${entries}</ul>` : '<p>This topic has no corresponding entry on the final cheat sheet.</p>'}
    ${note ? `<p class="cheat-sheet-note">${h(note)}</p>` : ''}
  </div>`;
}

function renderDetailedSolution(question, key, isMixed) {
  const {lesson, steps, check} = detailedSolutions.get(key);
  const verdict = isMixed ? `<span class="solution-verdict">${renderMathText(question.steps[0].replace(/\.$/,''))}</span>` : '';
  const intuition = question.intuition || lesson.picture;
  const equations = workedEquations[key];
  return `
    <header class="solution-header">
      <div><span class="solution-label">Concepts Tested</span><h4>${h(lesson.name)}</h4></div>${verdict}
    </header>
    ${renderCheatSheetIndex(key)}
    <div class="solution-block">
      <h4>What to Know</h4>
      <ul>${lesson.foundations.map(point => `<li>${renderMathText(point)}</li>`).join('')}</ul>
    </div>
    <div class="solution-block">
      <h4>Step-by-Step Solution</h4>
      <ol class="worked-steps">${steps.map(step => `<li>${renderMathText(step)}</li>`).join('')}</ol>
      ${equations ? latexMarkup(equations,equations,true) : ''}
      ${solutionTable(key)}
      ${studyDiagram(key,question.visual)}
    </div>
    <div class="solution-block solution-intuition">
      <h4>Intuition</h4><p>${renderMathText(intuition)}</p>
    </div>
    <div class="solution-block solution-check">
      <h4>How to Check Your Answer</h4><p>${renderMathText(check)}</p>
    </div>
    <details class="solution-reference">
      <summary>${question.check ? 'Short Answer and Grading Notes' : 'Short Answer'}</summary>
      <ol>${question.steps.map(step => `<li>${renderMathText(step)}</li>`).join('')}</ol>
      ${question.check ? `<p class="rubric">${renderMathText(question.check)}</p>` : ''}
    </details>
    ${question.source ? `<p class="rubric">Adapted from · ${h(question.source)}</p>` : ''}`;
}

function questionCard(question, key, label, isMixed = false) {
  const answerId = 'answer-' + key.replaceAll(':', '-');
  const solutionId = 'solution-' + answerId;
  const title = isMixed ? '' : renderMathText(question.title);
  const checked = isComplete(key);
  return `<article class="question" id="q-${h(answerId)}" aria-labelledby="title-${h(answerId)}" data-complete="${checked}" tabindex="-1">
    <div class="question-head"><h3 id="title-${h(answerId)}"><span class="question-label">${h(label)}</span>${title}</h3>
    ${question.points && !isMixed ? `<span class="points">${question.points} pts</span>` : question.type ? `<span class="points">${h(question.type)}</span>` : ''}</div>
    <p class="question-text">${renderMathText(question.prompt)}</p>
    <label class="answer-label" for="${h(answerId)}">Your answer <span class="sr-only">${h(label)}</span></label>
    <textarea id="${h(answerId)}" data-key="${h(key)}" rows="${isMixed ? 2 : 4}" spellcheck="false" placeholder="${isMixed ? 'Write True or False. Explain any false statement.' : question.type === 'Multiple choice' ? 'Give your choice and explain why…' : 'Show your work or jot down a draft…'}">${h(read(answerKey + key))}</textarea>
    <div class="answer-buttons">
      <button class="button reveal-button" data-action="reveal" type="button" aria-controls="${h(solutionId)}" aria-expanded="false">Reveal solution</button>
      <label class="complete-toggle"><input type="checkbox" data-completion-key="${h(key)}" aria-label="Mark question ${h(label)} complete" ${checked ? 'checked' : ''}><span>${checked ? 'Complete' : 'Mark complete'}</span></label>
      <span class="shared-mark" data-shared-mark="${h(key)}" ${sharedCompletion.sharedComplete(key) ? '' : 'hidden'}>✓ Owner completed</span>
    </div>
    <section class="solution" id="${h(solutionId)}" aria-label="Worked solution" hidden>
      ${renderDetailedSolution(question,key,isMixed)}
    </section>
  </article>`;
}

function renderExam(exam,index) {
  activeExam = exam;
  activeSection = index;
  timerView = '';
  const section = exam.sections[index];
  const keys = testKeys(exam,index);
  const data = timer(exam);
  if (data.section !== index) write(timerKey + exam.id, JSON.stringify({...data, section:index}));
  main.innerHTML = `<div class="exercise-shell">
    <aside class="work-sidebar" aria-label="Exam section navigation"><h2>Exam Sections</h2><div class="work-links">
      ${exam.sections.map((other, i) => `<a href="#exam/${exam.id}/${i + 1}" aria-label="Section ${i+1} ${h(other.title)}"
        data-section="${i}" ${i === index ? 'aria-current="page"' : ''}>
        <span class="work-num">${num(i + 1)}</span><span class="work-name">${h(other.title)}</span></a>`).join('')}
      </div><p class="sidebar-summary" id="exam-progress" aria-live="polite"></p><p class="shared-count" id="shared-exam-count"></p>
    </aside>
    <div class="work-main">
      <header class="exam-head">
        <a href="#exams" class="breadcrumb">All mock exams</a>
        <h1>${examLabel(exam)} · ${h(exam.title)}</h1>
        <p class="lead">${exam.minutes} minutes · ${examPoints(exam)} points · 7 sections · One double-sided A4 sheet</p>
      </header>
      <div class="timer-box" id="timer-box"></div>
      <div class="prompt-panel"><div class="section-meta">Section ${index + 1} · ${points(section)} points</div><h2>${h(section.title)}</h2>
        <p>${renderMathText(section.stem)}</p>${figure(section.visual,'question-figure')}
      </div>
      ${section.questions.map((question,i) => questionCard(question,keys[i],index === 0 ? `1.${i+1}` : `${index+1}(${String.fromCharCode(97+i)})`,index === 0)).join('')}
      <div class="next-row">${index > 0 ? button(`exam/${exam.id}/${index}`,'Previous section') : ''}
        ${index < exam.sections.length-1 ? button(`exam/${exam.id}/${index+2}`,'Next section','primary') : button('exams','All mock exams','primary')}
      </div>
      <p class="sidebar-summary">Adapted from · ${h(section.source)}</p>
    </div>
  </div>`;
  updateExamProgress();
  updateTimer();
}

function renderChapter(chapter) {
  activeChapter = chapter;
  const keys = chapterKeys(chapter);
  const index = chapters.indexOf(chapter);
  main.innerHTML = `<article class="work-main">
    <header class="exam-head"><a href="#chapters" class="breadcrumb">All topics</a>
      <p class="kicker">${h(chapter.lecture)}</p><h1>${h(chapter.title)}</h1>
      <p class="lead">${h(chapter.focus)}</p>
      <div class="chapter-progress" aria-live="polite"><span id="chapter-progress"></span>${progress(completed(keys),keys.length)}</div>
      <p class="shared-count" id="shared-topic-count"></p>
    </header>
    ${chapter.id === 'ethics' ? '<p class="notice">AI and Ethics is outside the final exam scope. This topic is supplementary.</p>' : ''}
    ${chapter.id === 'projects' ? '<p class="notice">The final excludes programming and PyTorch. These questions cover distance calculations, gradient diagnostics, and validation design from the projects.</p>' : ''}
    <nav class="chapter-jump" aria-label="Jump to a question">
      <span>Jump to</span>${chapter.questions.map((question, i) => `<button type="button" class="button" data-action="jump" data-jump-key="${h(keys[i])}" data-target="q-answer-${h(chapter.id)}-${i}" aria-label="Question ${i + 1} ${h(question.title)}">${num(i + 1)}</button>`).join('')}
    </nav>
    ${chapter.questions.map((question,i) => questionCard(question,keys[i],num(i+1))).join('')}
    <p class="sidebar-summary">Adapted from · ${h(chapter.source)}</p>
    <div class="next-row">${chapters[index-1] ? button(`chapter/${chapters[index-1].id}`,'Previous topic') : ''}
      ${chapters[index+1] ? button(`chapter/${chapters[index+1].id}`,'Next topic','primary') : button('chapters','All topics','primary')}
    </div>
  </article>`;
  updateChapterProgress(chapter);
}

const completionGroups = [
  ['Topics', chapters.map(chapter => [chapter.title, 'chapter/' + chapter.id, chapterKeys(chapter)])],
  ['Mock Exams', exams.map(exam => [examLabel(exam) + ' · ' + exam.title, 'exam/' + exam.id + '/1', examKeys(exam)])]
];

function completionCountLabel(count, total) {
  return `${count}/${total}${count === total ? ' · Complete' : ''}`;
}

function renderProgressGroups(countForKeys) {
  return completionGroups.map(([label, entries]) => `
    <section class="source-card">
      <h2>${h(label)}</h2>
      <ul>${entries.map(([title, route, keys]) => `
        <li><a href="#${h(route)}">${h(title)}</a><span data-progress-group="${h(route)}">
          ${completionCountLabel(countForKeys(keys), keys.length)}
        </span></li>`).join('')}</ul>
    </section>`).join('');
}

function renderPersonalProgress() {
  main.innerHTML = `
    <header class="headline">
      <h1>My Progress</h1>
      <p class="lead">Choose Mark complete under any practice or mock exam question to track your progress.</p>
    </header>
    <section class="source-card" aria-label="Your completion">
      <h2 id="my-progress-count" aria-live="polite"></h2>
      <progress id="my-progress-bar" class="card-progress" aria-label="Your completion" max="${allCompletionKeys.length}" value="0"></progress>
      <p id="my-progress-storage" class="card-meta"></p>
    </section>
    <div id="my-progress-details" class="shared-progress-grid">${renderProgressGroups(completed)}</div>`;
}

function refreshPersonalProgress() {
  const summary = document.querySelector('#my-progress-count');
  if (!summary) return;
  const count = completed(allCompletionKeys);
  const total = allCompletionKeys.length;
  const label = `${count}/${total} complete`;
  if (summary.textContent !== label) summary.textContent = label;
  document.querySelector('#my-progress-bar').value = count;
  document.querySelector('#my-progress-storage').textContent = sharedCompletion.state.connected
    ? 'This tab is connected as the owner. Completion changes appear in Shared Progress after syncing.'
    : (persistent ? 'Your checkmarks are private to this browser and stay saved when you return.' : 'This browser is saving your checkmarks for this tab only.');
  const rows = document.querySelectorAll('#my-progress-details [data-progress-group]');
  const groups = completionGroups.flatMap(([, entries]) => entries);
  rows.forEach((row, index) => {
    const [, , keys] = groups[index];
    row.textContent = completionCountLabel(completed(keys), keys.length);
  });
}

function sharedProgressCount(keys) {
  return keys.filter(sharedCompletion.sharedComplete).length;
}

function renderSharedProgress() {
  main.innerHTML = `
    <header class="headline"><h1>Shared Progress</h1>
      <p class="lead">The site owner’s published completion across all topics and mock exams. Drafts and answer text stay in each browser.</p>
    </header>
    <section class="source-card" aria-label="Shared completion">
      <h2 id="shared-progress-count">Loading progress…</h2>
      <progress id="shared-progress-bar" class="card-progress" aria-label="Shared completion" max="${allCompletionKeys.length}" value="0" hidden></progress>
      <div class="shared-toolbar">
        <p id="shared-progress-updated" class="card-meta" role="status"></p>
        <button type="button" class="button" data-action="refresh-progress">Refresh</button>
      </div>
    </section>
    <div id="shared-progress-details" class="shared-progress-grid" hidden></div>
    <details class="source-card owner-settings">
      <summary>Owner Sync Settings</summary>
      <p>Connect the owner’s GitHub account to publish completion changes from this tab.</p>
      <form id="owner-connect">
        <p>${ext(progressTokenSetup,'Create a fine-grained token on GitHub')}. Set repository access to <strong>Only select repositories</strong>, select <strong>orie-5780-completion</strong>, and grant <strong>Contents: Read and write</strong>.</p>
        <label for="owner-token">Fine-grained token</label>
        <input type="password" id="owner-token" name="token" required autocomplete="off" autocapitalize="none" spellcheck="false">
        <label class="import-marks"><input type="checkbox" name="import-marks"> Include completion marks already saved in this browser</label>
        <button type="submit" class="button primary">Connect for this tab</button>
      </form>
      <p id="owner-progress-status" class="card-meta" role="status"></p>
      <div class="shared-toolbar">
        <button type="button" class="button" data-action="retry-progress" hidden>Retry publishing</button>
        <button type="button" class="button" data-action="disconnect-progress" hidden>Disconnect owner</button>
      </div>
    </details>`;
}

function refreshSharedProgress() {
  const panel = document.querySelector('#shared-progress-count');
  if (!panel) return;
  const {snapshot, connected, pending, reading, writing, ownerMessage, readError} = sharedCompletion.state;
  const bar = document.querySelector('#shared-progress-bar');
  const detail = document.querySelector('#shared-progress-details');
  const progressTimestamp = snapshot?.updatedAt ? new Date(snapshot.updatedAt) : null;
  const time = progressTimestamp && Number.isFinite(progressTimestamp.getTime()) ? new Intl.DateTimeFormat(undefined, {dateStyle:'medium',timeStyle:'short'}).format(progressTimestamp) : '';
  panel.textContent = snapshot ? `${snapshot.complete.size}/${allCompletionKeys.length} complete` : (readError ? 'Shared progress unavailable' : 'Loading progress…');
  document.querySelector('#shared-progress-updated').textContent = readError
    ? (snapshot ? 'Showing the last loaded progress. Refresh to try again.' : 'Could not load the owner’s progress. Try refreshing.')
    : (time ? `Last published ${time}` : (snapshot ? 'No completion changes have been published yet.' : ''));
  bar.hidden = detail.hidden = !snapshot;
  if (snapshot) bar.value = snapshot.complete.size;
  if (snapshot && detail.dataset.revision !== String(snapshot.revision)) {
    detail.dataset.revision = String(snapshot.revision);
    detail.innerHTML = renderProgressGroups(sharedProgressCount);
  }
  document.querySelector('#owner-connect').hidden = connected;
  document.querySelector('#owner-progress-status').textContent = ownerMessage || (pending ? 'Unpublished changes are saved in this browser. Connect to continue.' : '');
  document.querySelector('[data-action="refresh-progress"]').disabled = reading;
  const disconnect = document.querySelector('[data-action="disconnect-progress"]');
  disconnect.hidden = !connected;
  disconnect.disabled = writing;
  const retry = document.querySelector('[data-action="retry-progress"]');
  retry.hidden = !connected || !pending;
  retry.disabled = writing;
}

function refreshCompletionViews() {
  const {snapshot, connected, pending} = sharedCompletion.state;
  const waiting = connected && pending ? " · " + pending + " waiting to sync" : "";
  for (const input of main.querySelectorAll('[data-completion-key]')) {
    input.checked = isComplete(input.dataset.completionKey);
    updateCompletionControl(input);
  }
  for (const mark of main.querySelectorAll('[data-shared-mark]')) {
    mark.hidden = !sharedCompletion.sharedComplete(mark.dataset.sharedMark);
  }
  if (activeChapter && snapshot) {
    const keys = chapterKeys(activeChapter);
    document.querySelector('#shared-topic-count').textContent = `Owner progress · ${sharedProgressCount(keys)}/${keys.length} complete${waiting}`;
  }
  if (activeExam && snapshot) {
    const keys = examKeys(activeExam);
    document.querySelector('#shared-exam-count').textContent = `Owner progress · ${sharedProgressCount(keys)}/${keys.length} complete${waiting}`;
  }
  const topicTotal = document.querySelector('#personal-topic-total');
  if (topicTotal) topicTotal.textContent = `${chapters.filter(c => chapterKeys(c).every(isComplete)).length}/${chapters.length}`;
  for (const card of main.querySelectorAll('[data-completion-topic],[data-completion-exam]')) {
    const chapter = chapters.find(c => c.id === card.dataset.completionTopic);
    const keys = chapter ? chapterKeys(chapter) : examKeys(exams.find(e => e.id === card.dataset.completionExam));
    const done = completed(keys);
    const label = card.querySelector('[data-personal-count]');
    label.classList.toggle('complete-summary', done === keys.length);
    label.textContent = done === keys.length ? (chapter ? 'Topic complete' : 'Exam complete') : (chapter ? completionText(keys) : `${done}/${keys.length} Complete`);
    card.querySelector('progress').value = done;
  }
  refreshQuestionProgress();
  refreshPersonalProgress();
  refreshSharedProgress();
}

function renderSources() {
  const ed = 'https://edstem.org/us/courses/102224/discussion/';
  const canvas = 'https://canvas.cornell.edu/courses/88821/';
  const link = (url, label) => ext(url,label);
  main.innerHTML = `
    <header class="headline"><h1>Exam Scope and Resources</h1>
      <p class="lead">Course announcements, practice materials, and the final cheat sheet indexed in each solution.</p></header>
    <div class="source-grid">
      <section class="source-card"><h2>Final Exam</h2>
        <ul>
          <li>Monday, December 14, 2:00–4:30 p.m. ET (150 minutes). Barton Hall, main level, Room 100, East and Center. ${link(canvas+'discussion_topics/1101181','Canvas announcement')} · ${link(ed+'8393438','Exam duration')}</li>
          <li>Closed book. One double-sided A4 sheet is allowed. The instructor said a calculator was unnecessary. ${link(ed+'8567805?comment=19915235','A4 sheet rule')} · ${link(ed+'8600020','Calculator discussion')}</li>
          <li>The final covers the full semester with slightly more emphasis on post-prelim material, including lectures after PCA and language model watermarking. AI and Ethics, PyTorch, and programming are outside the scope. ${link(ed+'8595354','Exam scope')} · ${link(ed+'8571464','Post-PCA material')} · ${link(ed+'8607799','PyTorch')}</li>
          <li>Expect applications, explanations, short arguments, and derivations. ${link(ed+'8572837','Question formats')}</li>
        </ul>
      </section>
      <section class="source-card"><h2>Mock Exam Format</h2>
        <ul>
          <li>Each exam has 150 minutes, seven sections, and 33 answer boxes for a total of 105 points. A correct True or False earns one point. A correct reason for False earns one additional point.</li>
          <li>The seven-section format follows Final Practice 4. The mock exams use a mix of conceptual questions, analysis, and multi-step calculations. Point values are specific to these mocks.</li>
          <li>Difficulty is based on past practice exams and this semester’s homework.</li>
        </ul>
      </section>
      <section class="source-card"><h2>Reference Materials and Corrections</h2>
        <ul>
          <li>${link(cheatSheetPDF, 'Final Cheat Sheet (two-page A4 PDF)')}. Worked solutions link to the relevant page and name the exact column and section.</li>
          <li>Final Practice 1–4 and answer keys. ${link(canvas+'modules/items/4015826','Practice ZIP')} · ${link(canvas+'modules/items/4015825','Solutions ZIP')}</li>
          <li>Final Practice 1, Question 3: split on ${renderMathText('x=1/2')} at the root and on ${renderMathText('y=1/2')} in both children. ${link(ed+'8602247','Ed correction')}</li>
          <li>Other question sources include the current prelim and solutions, practice prelim, lecture quizzes, HW1–6, and the available P0–P5 and PokéWars project materials. The individual topic and exam pages identify their sources.</li>
          <li>Multiple-choice questions draw on the reviews of completed Class Poll quizzes, including KCLST, PCATX, AUECD, ADA, BIASVAR, SCALE, LT, and LMTAB.</li>
        </ul>
      </section>
      <section class="source-card"><h2>How to Practice</h2>
        <ul>
          <li>Type in the answer box to save a draft. Use Mark complete to track your work in <a href="#my-progress">My Progress</a>. <a href="#progress">Shared Progress</a> shows the site owner’s published completion marks.</li>
          <li>Practice untimed or start a timer. By default the timer locks solutions until it ends. You can turn off that setting before starting.</li>
          <li>Choose Reveal solution for a cheat sheet reference, a step-by-step derivation, an intuitive explanation, and an answer check.</li>
        </ul>
      </section>
    </div>`;
}

function updateExamProgress() {
  if (!activeExam) return;
  const all = examKeys(activeExam);
  document.querySelector('#exam-progress').textContent = completed(all) === all.length ? `Exam complete · ${completionText(all)}` : completionText(all);
  main.querySelectorAll('[data-section]').forEach(link => {
    const keys = testKeys(activeExam, Number(link.dataset.section));
    const complete = completed(keys) === keys.length;
    link.dataset.complete = String(complete);
    link.title = completionText(keys);
  });
}

function updateChapterProgress(chapter) {
  const keys = chapterKeys(chapter);
  const done = completed(keys);
  const label = document.querySelector('#chapter-progress');
  label.textContent = done === keys.length ? `Topic complete · ${completionText(keys)}` : completionText(keys);
  label.classList.toggle('complete-summary',done === keys.length);
  document.querySelector('.chapter-progress progress').value = done;
  for (const button of main.querySelectorAll('[data-jump-key]')) {
    const checked = isComplete(button.dataset.jumpKey);
    button.dataset.complete = String(checked);
    button.title = checked ? 'Complete' : 'Incomplete';
  }
}

function refreshQuestionProgress() {
  if (activeExam) updateExamProgress();
  if (activeChapter) updateChapterProgress(activeChapter);
}

function updateCompletionControl(input) {
  input.closest('.question').dataset.complete = String(input.checked);
  input.nextElementSibling.textContent = input.checked ? 'Complete' : 'Mark complete';
}

function displayTime(seconds) {
  return [Math.floor(seconds / 3600),Math.floor((seconds % 3600) / 60),seconds % 60].map(num).join(':');
}

function updateTimer() {
  if (!activeExam) return;
  const box = document.querySelector('#timer-box');
  const data = timer(activeExam);
  const expired = Boolean(data.end && !data.finished && data.end <= Date.now());
  const running = Boolean(data.end && !data.finished && !expired);
  const mode = running ? 'running' : expired ? 'expired' : data.finished ? 'finished' : 'idle';
  if (mode !== timerView) {
    timerView = mode;
    box.dataset.active = String(running);
    box.dataset.expired = String(expired);
    const labels = {running:'Time remaining',expired:'Time up · Ready for review',finished:'Finished · Ready for review',idle:'Exam duration'};
    const controls = running
      ? `<span class="timer-label">${data.lock ? 'Solutions locked' : 'Solutions available'}</span><button type="button" class="button" data-action="finish">End timer</button>`
      : `<label class="lock-setting"><input type="checkbox" id="lock-solutions" ${data.lock !== false ? 'checked' : ''}>Lock solutions during the exam</label>
        <button type="button" class="button primary" data-action="start">${mode === 'idle' ? 'Start timer' : 'Restart timer'}</button>`;
    box.innerHTML = `<div class="timer-readout"><span class="timer-label" role="status">${labels[mode]}</span><span id="timer-value" class="timer-value"></span></div><div class="actions">${controls}</div>`;
    main.querySelectorAll('[data-action="reveal"]').forEach(btn => {
      btn.disabled = running && Boolean(data.lock);
      if (btn.disabled) setSolution(btn,false);
      btn.title = btn.disabled ? 'Solutions are available when the timer ends.' : '';
    });
  }
  const seconds = expired || mode === 'finished' ? 0 : running
    ? Math.max(0,Math.ceil((data.end-Date.now())/1000)) : activeExam.minutes*60;
  box.querySelector('#timer-value').textContent = displayTime(seconds);
}

function setSolution(btn, opened) {
  const solution = document.getElementById(btn.getAttribute('aria-controls'));
  btn.setAttribute('aria-expanded',String(opened));
  btn.textContent = opened ? 'Hide solution' : 'Reveal solution';
  solution.hidden = !opened;
  if (opened) drawFigures(solution);
}

function finishTimer() {
  const exam = activeExam;
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `<form method="dialog"><h2>End the timed exam?</h2><p>Your drafts will be kept. You can reveal each solution once the timer ends.</p>
    <div class="actions"><button class="button" value="cancel" autofocus>Keep working</button><button class="button primary" value="finish">End timer</button></div></form>`;
  document.body.append(dialog);
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'finish') {
      write(timerKey + exam.id, JSON.stringify({...timer(exam), finished:true}));
      updateTimer();
      document.querySelector('[data-action="start"]')?.focus();
    }
    dialog.remove();
  },{once:true});
  dialog.showModal();
}

main.addEventListener('click', event => {
  const btn = event.target.closest('button[data-action]');
  if (!btn || btn.disabled) return;
  if (btn.dataset.action === 'refresh-progress') sharedCompletion.refresh();
  if (btn.dataset.action === 'retry-progress') sharedCompletion.flush();
  if (btn.dataset.action === 'disconnect-progress') sharedCompletion.disconnect();
  if (btn.dataset.action === 'reveal') setSolution(btn,btn.getAttribute('aria-expanded') !== 'true');
  if (btn.dataset.action === 'start' && activeExam) {
    const lock = Boolean(document.querySelector('#lock-solutions')?.checked);
    write(timerKey + activeExam.id, JSON.stringify({end:Date.now()+activeExam.minutes*60000,lock,section:activeSection}));
    updateTimer();
    document.querySelector('[data-action="finish"]')?.focus();
  }
  if (btn.dataset.action === 'finish' && activeExam) finishTimer();
  if (btn.dataset.action === 'jump') {
    const target = document.getElementById(btn.dataset.target);
    target?.scrollIntoView({block:'start'});
    target?.focus({preventScroll:true});
  }
});

main.addEventListener('input', event => {
  if (event.target.matches('textarea[data-key]')) {
    write(answerKey+event.target.dataset.key,event.target.value);
    refreshQuestionProgress();
  }
  if (event.target.id === 'search') {
    const terms = event.target.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const cards = [...main.querySelectorAll('[data-search]')];
    cards.forEach(card => { card.hidden = !terms.every(term => card.dataset.search.includes(term)); });
    const count = cards.filter(card => !card.hidden).length;
    document.querySelector('#search-count').textContent = count ? `${count} topics` : 'No matching topics';
    const supplement = main.querySelector('#supplement-list');
    supplement.hidden = !supplement.querySelector('.chapter-card:not([hidden])');
  }
});

main.addEventListener('submit', event => {
  if (event.target.id !== 'owner-connect') return;
  event.preventDefault();
  const field = event.target.elements.namedItem('token');
  const submit = event.target.querySelector('button[type="submit"]');
  const importMarks = event.target.elements.namedItem('import-marks').checked;
  const keys = importMarks ? allCompletionKeys.filter(key => read(completionKey + key) === '1') : [];
  const token = field.value.trim();
  field.value = '';
  submit.disabled = true;
  sharedCompletion.connect(token, keys).finally(() => { submit.disabled = false; });
});

main.addEventListener('change', event => {
  const input = event.target;
  if (!input.matches('input[data-completion-key]')) return;
  const key = input.dataset.completionKey;
  if (!sharedCompletion.mark(key,input.checked)) write(completionKey + key,input.checked ? '1' : '');
  updateCompletionControl(input);
  refreshQuestionProgress();
});

window.addEventListener('storage', event => {
  if (event.storageArea !== localStorage || !event.key?.startsWith(completionKey)) return;
  sessionData.delete(event.key);
  refreshCompletionViews();
});

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

function drawHero(canvas) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const w = canvas.width, hh = canvas.height;
  const grad = c.createLinearGradient(0,0,w,hh);
  grad.addColorStop(0,'#12284f'); grad.addColorStop(1,'#1e4175');
  c.fillStyle = grad; c.fillRect(0,0,w,hh);
  c.strokeStyle = '#355586'; c.lineWidth = 1;
  for (let x=35;x<w;x+=33) {c.beginPath();c.moveTo(x,27);c.lineTo(x,hh-30);c.stroke();}
  for (let y=27;y<hh-20;y+=33) {c.beginPath();c.moveTo(35,y);c.lineTo(w-30,y);c.stroke();}
  c.fillStyle = 'rgba(93,154,236,.12)';
  c.beginPath();c.moveTo(40,327);c.bezierCurveTo(119,315,210,70,430,72);c.lineTo(430,327);c.closePath();c.fill();
  c.strokeStyle = '#9fe7cd';c.lineWidth = 2.5;
  c.beginPath();c.moveTo(41,327);c.bezierCurveTo(126,319,200,75,430,72);c.stroke();
  const groups = [
    ['#a1c8ff',[[86,147],[118,91],[132,170],[174,119],[196,81],[208,132],[245,70],[164,191],[103,206]]],
    ['#a7f4d4',[[233,247],[278,188],[314,238],[357,187],[390,145],[415,222],[277,291],[345,282],[394,266]]]
  ];
  for (const [color,ps] of groups) {
    for (const [x,y] of ps) {
      c.fillStyle = color; c.beginPath(); c.arc(x,y,4.8,0,2*Math.PI); c.fill();
    }
  }
}

function drawFigures(scope) {
  for (const canvas of scope.querySelectorAll('canvas[data-figure]')) {
    if (canvas.closest('[hidden]') || canvas.dataset.drawn) continue;
    const c = canvas.getContext('2d');
    if (!c) continue;
    const spec = figureData[Number(canvas.dataset.figure)];
    c.font = '13px system-ui';
    c.fillStyle = '#173452';
    if (spec.kind === 'bars') {
      for (const [[label,value],i] of spec.values.map((entry,index)=>[entry,index])) {
        const y = 42+i*54;
        c.fillStyle='#173452';c.fillText(label,16,y);
        c.fillStyle='#dbe9ff';c.fillRect(136,y-13,212,16);
        c.fillStyle='#2861cb';c.fillRect(136,y-13,value*2.12,16);
        c.fillStyle='#173452';c.fillText(value+spec.unit,355,y);
      }
    } else {
      const lines = spec.lines ?? [];
      const residuals = spec.residuals ?? [];
      const all = [...spec.points,...[...lines,...residuals].flatMap(([x,y,a,b])=>[[x,y],[a,b]])];
      const xs = all.map(p=>p[0]), ys = all.map(p=>p[1]);
      const left = Math.min(...xs)-.35, right = Math.max(...xs)+.35;
      const bottom = Math.min(...ys)-.35, top = Math.max(...ys)+.35;
      const scale = Math.min(342/(right-left),158/(top-bottom));
      const px = x => 200+(x-(left+right)/2)*scale;
      const py = y => 105-(y-(bottom+top)/2)*scale;
      c.strokeStyle='#b6c7e1';c.lineWidth=1;
      for (let x=Math.ceil(left);x<=right;x++) {c.beginPath();c.moveTo(px(x),py(bottom));c.lineTo(px(x),py(top));c.stroke();}
      for (let y=Math.ceil(bottom);y<=top;y++) {c.beginPath();c.moveTo(px(left),py(y));c.lineTo(px(right),py(y));c.stroke();}
      c.strokeStyle='#315ea6';c.lineWidth=2;
      c.setLineDash(spec.residuals ? [] : [5,4]);
      for (const [x,y,a,b] of lines) {c.beginPath();c.moveTo(px(x),py(y));c.lineTo(px(a),py(b));c.stroke();}
      c.strokeStyle='#a34f18';
      c.setLineDash([5,4]);
      for (const [x,y,a,b] of residuals) {c.beginPath();c.moveTo(px(x),py(y));c.lineTo(px(a),py(b));c.stroke();}
      c.setLineDash([]);
      for (const [x,y,label] of spec.points) {
        c.fillStyle=label==='−'?'#a04300':'#1559b8';c.beginPath();c.arc(px(x),py(y),5,0,2*Math.PI);c.fill();
        c.fillStyle='#173452';c.fillText(label,px(x)+8,py(y)+5);
      }
    }
    canvas.dataset.drawn = 'true';
  }
}

function navigate(moveFocus = false) {
  const [route,id,part] = location.hash.slice(1).split('/');
  activeExam = null;
  activeChapter = null;
  figureData.length = 0;
  let nav = route;
  const mock = route === 'exam' && exams.find(exam => exam.id === id);
  const topic = route === 'chapter' && chapters.find(chapter => chapter.id === id);
  if (mock) {
    nav = 'exams';
    const n = Number(part);
    renderExam(mock,(Number.isInteger(n) && n > 0 && n <= mock.sections.length) ? n-1 : 0);
  } else if (topic) {
    nav = 'chapters';
    renderChapter(topic);
  } else if (route === 'exams') renderExams();
  else if (route === 'chapters') renderChapters();
  else if (route === 'sources') renderSources();
  else if (route === 'progress') renderSharedProgress();
  else if (route === 'my-progress') renderPersonalProgress();
  else { nav = 'home'; renderHome(); }
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === nav) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  drawFigures(main);
  refreshCompletionViews();
  if (moveFocus) {
    window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }
}

window.addEventListener('hashchange',() => navigate(true));
window.addEventListener('visibilitychange',updateTimer);
setInterval(updateTimer,300);
navigate();
sharedCompletion.start();
