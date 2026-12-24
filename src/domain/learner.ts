import { CefrLevel } from '../../types';

export interface Learner {
  id: string;
  firstName: string;
  surname: string;
  email: string;
  currentLevel: CefrLevel;

  createdAt: string;
  /** When the learner finished the welcome card and chose a level. Unset: show them. */
  welcomedAt?: string;
  lastActiveAt?: string;
}