const whole = new Intl.NumberFormat('en-GB');
const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });

export const number = value => whole.format(value);
export const short = value => (value < 10_000 ? whole.format(value) : compact.format(value));

/** Single calls cost fractions of a cent, so small amounts keep more decimals. */
export const money = value => {
  if (value === 0) return '$0';
  if (value < 0.0001) return '<$0.0001';
  if (value < 0.1) return `$${value.toFixed(4)}`;
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/** Axis steps are round numbers, so they don't need the trailing zeros. */
export const axisMoney = value => `$${Number(value.toPrecision(3)).toLocaleString('en-US', { maximumFractionDigits: 8 })}`;

export const shortDay = day =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Makes an element. Text always goes in as text, never as HTML: reports hold learners' own words. */
export const element = (tag, { className, text } = {}, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  node.append(...children);
  return node;
};
