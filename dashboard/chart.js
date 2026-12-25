import { element, shortDay } from './format.js';

const HEIGHT = 200;
const MARGIN = { top: 10, right: 4, bottom: 24, left: 58 };
const GAP = 2;

const svg = (tag, attributes, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
};

/** A round step that splits the axis into two to five parts. */
const axisStep = (max, wholeNumbers) => {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find(size => size * power >= rough) * power;
  return wholeNumbers ? Math.max(1, step) : step;
};

/** Square at the bottom, rounded at the top. */
const column = (x, y, width, height, radius) => {
  const r = Math.min(radius, width / 2, height);
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
};

const tooltip = document.getElementById('tooltip');
const hideTooltip = () => { tooltip.hidden = true; };

const showTooltip = (band, day, series, measure, format) => {
  const rows = series.map(({ key, label, colour }) => element('div', {},
    element('span', { className: `key ${colour}` }),
    element('strong', { text: format(day.byStage[key]?.[measure] ?? 0) }),
    element('span', { text: label })));
  tooltip.replaceChildren(
    element('div', { text: shortDay(day.day) }),
    element('div', {}, element('strong', { text: format(day[measure]) }), element('span', { text: 'total' })),
    ...rows,
  );
  tooltip.hidden = false;
  const at = band.getBoundingClientRect();
  const { width, height } = tooltip.getBoundingClientRect();
  const right = at.right + 8;
  tooltip.style.left = `${Math.max(8, right + width > innerWidth ? at.left - width - 8 : right)}px`;
  tooltip.style.top = `${Math.max(8, Math.min(at.top, innerHeight - height - 8))}px`;
};

/** Daily columns, stacked by stage. `width` is in real pixels so text keeps its size. */
export const dailyChart = ({ title, days, series, measure, format, axisFormat = format, wholeNumbers, width }) => {
  const max = Math.max(...days.map(day => day[measure]));
  const step = max > 0 ? axisStep(max, wholeNumbers) : 1;
  const top = max > 0 ? Math.ceil(max / step) * step : 1;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const bandWidth = (width - MARGIN.left - MARGIN.right) / days.length;
  const barWidth = Math.min(24, Math.max(1, bandWidth - GAP));
  const y = value => MARGIN.top + plotHeight * (1 - value / top);

  const chart = svg('svg', {
    viewBox: `0 0 ${width} ${HEIGHT}`, tabindex: 0, role: 'img',
    'aria-label': `${title} per day. Use the left and right arrow keys to read each day.`,
  });

  for (let i = 0; i <= Math.round(top / step); i += 1) {
    const value = i * step;
    if (max === 0 && i > 0) break;
    chart.append(
      svg('line', { class: 'grid', x1: MARGIN.left, x2: width - MARGIN.right, y1: y(value), y2: y(value) }),
      svg('text', { x: MARGIN.left - 8, y: y(value) + 4, 'text-anchor': 'end' }, axisFormat(value)),
    );
  }

  const labelEvery = Math.ceil(days.length / Math.max(2, Math.floor(width / 90)));
  const bands = days.map((day, i) => {
    const left = MARGIN.left + i * bandWidth;
    const band = svg('rect', { class: 'band', x: left, y: MARGIN.top, width: bandWidth, height: plotHeight });
    chart.append(band);

    const parts = series
      .map(({ key, colour }) => ({ colour, value: day.byStage[key]?.[measure] ?? 0 }))
      .filter(({ value }) => value > 0);
    let base = 0;
    parts.forEach(({ colour, value }, part) => {
      const isTop = part === parts.length - 1;
      const bottom = y(base);
      base += value;
      const full = bottom - y(base);
      // Leave a gap above each part except the last, but never lose a small part.
      const height = Math.max(0.75, isTop ? full : full - GAP);
      chart.append(svg('path', {
        class: colour, 'pointer-events': 'none',
        d: column(left + (bandWidth - barWidth) / 2, bottom - height, barWidth, height, isTop ? 4 : 0),
      }));
    });

    // Count back from today, so the newest day always has its label.
    if ((days.length - 1 - i) % labelEvery === 0) {
      const last = i === days.length - 1;
      chart.append(svg('text', {
        x: last ? left + bandWidth : left + bandWidth / 2, y: HEIGHT - 6, 'text-anchor': last ? 'end' : 'middle',
      }, shortDay(day.day)));
    }
    return band;
  });

  let active = -1;
  const select = i => {
    bands[active]?.classList.remove('active');
    active = i;
    if (i < 0) return hideTooltip();
    bands[i].classList.add('active');
    showTooltip(bands[i], days[i], series, measure, format);
  };
  bands.forEach((band, i) => band.addEventListener('pointerenter', () => select(i)));
  chart.addEventListener('pointerleave', () => select(-1));
  chart.addEventListener('blur', () => select(-1));
  chart.addEventListener('focus', () => { if (chart.matches(':focus-visible')) select(days.length - 1); });
  chart.addEventListener('keydown', event => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (event.key === 'Escape') select(-1);
    if (!move) return;
    event.preventDefault();
    select(Math.min(days.length - 1, Math.max(0, (active < 0 ? days.length : active) + move)));
  });

  return element('div', { className: 'card' }, element('h2', { text: `${title} per day` }), chart);
};
