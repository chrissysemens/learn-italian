import { CefrLevel } from '../../types';

export interface Learner {
  id: string;
  firstName: string;
  surname: string;
  email: string;
  currentLevel: CefrLevel;

  createdAt: string;
  /** When the learner dismissed the welcome card. Unset: show it. */
  welcomedAt?: string;
  lastActiveAt?: string;
}