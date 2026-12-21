/**
 * "Strumento" palette: a dark matte instrument surface with one signal colour.
 * Signal orange is reserved for focus, the primary key and the weakest/incorrect state.
 */
export const colours = {
  background: '#151618',
  display: '#0E0F10',
  panel: '#222326',
  panelEdge: '#2E2F33',
  line: '#2A2B2E',
  meterOff: '#26272A',

  text: '#E8E6E1',
  secondary: '#A9A7A1',
  muted: '#8B8A86',
  faint: '#55544F',

  signal: '#FF6A2B',
  signalInk: '#1A0F08',
  correct: '#9CCB8F',

  button: '#222326',
  buttonPressed: '#2E2F33',
  buttonDisabled: '#1C1D20',
  buttonDisabledText: '#55544F',
} as const;
