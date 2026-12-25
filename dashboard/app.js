import { dailyChart } from './chart.js';
import { axisMoney, element, money, number, short } from './format.js';

const REGION = 'us-central1';
const STAGES = [
  { key: 'generate', label: 'Writing exercises', colour: 'series-1' },
  { key: 'evaluate', label: 'Marking', colour: 'series-2' },
  { key: 'converse', label: 'Dialogo replies', colour: 'series-3' },
  { key: 'teach', label: 'Teach Me', colour: 'series-4' },
];
const OTHER = { key: 'other', label: 'Other', colour: 'series-other' };
const TYPES = {
  complete: 'Completa', translate_en_it: 'English to Italian', translate_it_en: 'Italian to English',
  respond: 'Rispondi', conversation: 'Dialogo', describe: 'Descrivi', word_search: 'Word search', other: 'Not recorded',
};
const REASONS = {
  italian_wrong: 'The Italian is wrong', answer_right: 'My answer was right',
  explanation_wrong: 'The explanation is wrong', other: 'Something else',
};

const $ = id => document.getElementById(id);
const typeName = type => (Object.hasOwn(TYPES, type) ? TYPES[type] : String(type));

let period = 30;
let latest = null;
let loadNumber = 0;

const say = text => { $('message').textContent = text; $('message').hidden = !text; };

/** Folds stages this page doesn't know into "Other", so each column still adds up. */
const foldStages = day => {
  const byStage = {};
  for (const [stage, used] of Object.entries(day.byStage)) {
    const key = STAGES.some(known => known.key === stage) ? stage : OTHER.key;
    const total = byStage[key] ??= { requests: 0, tokens: 0, costUsd: 0 };
    for (const measure of Object.keys(total)) total[measure] += used[measure];
  }
  return { ...day, byStage };
};

const table = (id, headings, rows, empty) => {
  if (rows.length === 0) return $(id).replaceChildren(element('caption', { className: 'note', text: empty }));
  const heading = text => { const cell = element('th', { text }); cell.scope = 'col'; return cell; };
  $(id).replaceChildren(
    element('thead', {}, element('tr', {}, ...headings.map(heading))),
    element('tbody', {}, ...rows.map(row => element('tr', {}, ...row.map(text => element('td', { text }))))),
  );
};

const showTiles = ({ days, learners }) => {
  const sum = field => days.reduce((total, day) => total + day[field], 0);
  // Exercises weren't counted at first. Leaving those days out keeps the average fair.
  const counted = days.filter(day => day.exercises > 0);
  const exercises = counted.reduce((total, day) => total + day.exercises, 0);
  const countedCost = counted.reduce((total, day) => total + day.costUsd, 0);
  const cost = sum('costUsd');

  $('tiles').replaceChildren(...[
    ['Total cost', money(cost)],
    ['Requests', short(sum('requests'))],
    ['Tokens', short(sum('tokens'))],
    ['Exercises', number(exercises)],
    ['Cost per exercise', exercises ? money(countedCost / exercises) : '—'],
    ['Active learners', number(learners.active)],
    ['Cost per learner', learners.active ? money(cost / learners.active) : '—'],
    ['Mistake reports', number(sum('reports'))],
  ].map(([label, value]) => element('div', { className: 'tile' },
    element('div', { className: 'label', text: label }),
    element('div', { className: 'value', text: value }))));

  const unpriced = sum('unpriced');
  $('unpriced').hidden = unpriced === 0;
  $('unpriced').textContent = `${number(unpriced)} ${unpriced === 1 ? 'request' : 'requests'} used a model with no price set, so the cost is too low. Add it to functions/src/usage/pricing.ts.`;
};

const showCharts = days => {
  const series = days.some(day => day.byStage.other) ? [...STAGES, OTHER] : STAGES;
  $('legend').replaceChildren(...series.map(({ label, colour }) =>
    element('li', {}, element('span', { className: `swatch ${colour}` }), label)));

  const width = Math.max(280, $('charts').clientWidth - 34);
  $('charts').replaceChildren(
    dailyChart({ title: 'Cost', days, series, measure: 'costUsd', format: money, axisFormat: axisMoney, width }),
    dailyChart({ title: 'Requests', days, series, measure: 'requests', format: short, wholeNumbers: true, width }),
    dailyChart({ title: 'Tokens', days, series, measure: 'tokens', format: short, wholeNumbers: true, width }),
  );
};

const showTypes = days => {
  const types = new Map();
  for (const day of days) {
    for (const [type, used] of Object.entries(day.byType)) {
      const total = types.get(type) ?? { requests: 0, tokens: 0, costUsd: 0 };
      for (const measure of Object.keys(total)) total[measure] += used[measure];
      types.set(type, total);
    }
  }
  const all = days.reduce((total, day) => total + day.costUsd, 0);
  table('types', ['Type', 'Requests', 'Tokens', 'Cost', 'Share of cost'],
    [...types].sort(([, a], [, b]) => b.costUsd - a.costUsd).map(([type, used]) => [
      typeName(type), number(used.requests), number(used.tokens), money(used.costUsd),
      all ? `${Math.round(100 * used.costUsd / all)}%` : '—',
    ]), 'No requests in this period.');
};

const prettyDetails = details => {
  try { return JSON.stringify(JSON.parse(details), null, 2); } catch { return String(details); }
};

const showReports = reports => {
  if (reports.length === 0) {
    return $('reports').replaceChildren(element('p', { className: 'note', text: 'No reports yet.' }));
  }
  $('reports').replaceChildren(...reports.map(report => element('div', { className: 'report' },
    element('p', { text: REASONS[report.reason] ?? String(report.reason) }),
    ...(report.note ? [element('p', { text: `“${report.note}”` })] : []),
    element('p', {
      className: 'meta',
      text: [new Date(report.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }),
        typeName(report.type), report.level, `from the ${String(report.source).replace('_', ' ')}`, report.model]
        .filter(Boolean).join(' · '),
    }),
    element('details', {}, element('summary', { text: 'What was on screen' }),
      element('pre', { text: prettyDetails(report.details) })))));
};

const show = () => {
  const days = latest.days.map(foldStages);
  showTiles({ days, learners: latest.learners });
  showCharts(days);
  showTypes(days);
  table('learners', ['Learner (start of uid)', 'Requests', 'Tokens', 'Cost'],
    latest.learners.top.map(used => [used.learner, number(used.requests), number(used.tokens), money(used.costUsd)]),
    'No learners in this period.');
  showReports(latest.reports);
  table('daily', ['Day', 'Cost', 'Requests', ...STAGES.map(stage => stage.label), 'Tokens', 'Exercises', 'Learners', 'Reports'],
    [...days].reverse().map(day => [
      day.day, money(day.costUsd), number(day.requests),
      ...STAGES.map(({ key }) => number(day.byStage[key]?.requests ?? 0)),
      number(day.tokens), number(day.exercises), number(day.activeLearners), number(day.reports),
    ]), '');
};

const load = async () => {
  const thisLoad = loadNumber += 1;
  for (const button of document.querySelectorAll('[data-days]')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.days) === period));
  }
  $('dashboard').classList.add('loading');
  if (!latest) say('Loading…');
  try {
    const { data } = await firebase.app().functions(REGION).httpsCallable('spendingDashboard')({ days: period });
    if (thisLoad !== loadNumber) return;
    latest = data;
    say('');
    $('dashboard').hidden = false;
    show();
  } catch (error) {
    if (thisLoad !== loadNumber) return;
    if (error.code === 'functions/permission-denied') {
      latest = null;
      $('dashboard').hidden = true;
      say('This account can’t open the dashboard. Check DASHBOARD_EMAILS in functions/.env, or sign out and use another account.');
    } else {
      say(`Couldn’t load the figures (${error.code ?? error.message}). Try again.`);
      // Leave the period and Refresh buttons there to try again with.
      $('dashboard').hidden = false;
    }
  } finally {
    if (thisLoad === loadNumber) $('dashboard').classList.remove('loading');
  }
};

const start = async () => {
  const config = await fetch('/__/firebase/init.json').then(response => {
    if (!response.ok) throw new Error('no Firebase config');
    return response.json();
  });
  firebase.initializeApp(config);

  $('sign-in').addEventListener('click', async () => {
    try {
      await firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider());
    } catch (error) {
      say(`Sign-in didn’t finish (${error.code ?? error.message}).`);
    }
  });
  $('sign-out').addEventListener('click', () => firebase.auth().signOut());
  $('refresh').addEventListener('click', load);
  for (const button of document.querySelectorAll('[data-days]')) {
    button.addEventListener('click', () => { period = Number(button.dataset.days); load(); });
  }

  let resizing;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => { if (latest) show(); }, 150);
  });

  firebase.auth().onAuthStateChanged(user => {
    $('sign-in').hidden = Boolean(user);
    $('sign-out').hidden = !user;
    latest = null;
    loadNumber += 1;
    $('dashboard').hidden = true;
    if (user) load();
    else say('Only the owner can open this page.');
  });
};

start().catch(error => say(`The page couldn’t start: ${error.message}.`));
