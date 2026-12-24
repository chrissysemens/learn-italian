import { Competency, Topic } from '../domain';
import { CefrLevel } from '../../types';
import a1Competencies from './A1/competencies.json';
import a1Topics from './A1/topics.json';
import a2Competencies from './A2/competencies.json';
import a2Topics from './A2/topics.json';

/** Levels that can be practised, lowest first. */
export const availableLevels: CefrLevel[] = ['A1', 'A2'];

export const getCompetencies = (
  level: CefrLevel,
): Competency[] => {
  switch (level) {
    case 'A1':
      return a1Competencies as Competency[];
    case 'A2':
      return a2Competencies as unknown as Competency[];

    default:
      return [];
  }
};

export const getTopics = (
  level: CefrLevel,
): Topic[] => {
  switch (level) {
    case 'A1':
      return a1Topics as Topic[];
    case 'A2':
      return a2Topics as Topic[];
    default:
      return [];
  }
};

/** The level above, or null if there isn't one with a curriculum yet. */
export const levelAbove = (level: CefrLevel): CefrLevel | null =>
  availableLevels.includes(level) ? availableLevels[availableLevels.indexOf(level) + 1] ?? null : null;

export const levelBelow = (level: CefrLevel): CefrLevel | null =>
  availableLevels[availableLevels.indexOf(level) - 1] ?? null;
