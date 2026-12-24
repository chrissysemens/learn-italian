import { doc, getDoc, setDoc } from 'firebase/firestore';

import type { CefrLevel } from '../../../types';
import { db } from '../../config/firebase';
import { EMPTY_LEVEL_PROGRESS } from '../../domain';
import type { LevelProgress } from '../../domain';

/** One document per level the learner has practised: learners/{uid}/levels/{level}. */
export class FsLevelRepo {
  async get(learnerId: string, level: CefrLevel): Promise<LevelProgress> {
    const snapshot = await getDoc(this.ref(learnerId, level));
    return { ...EMPTY_LEVEL_PROGRESS, ...(snapshot.data() as Partial<LevelProgress> | undefined) };
  }

  async save(learnerId: string, level: CefrLevel, progress: LevelProgress): Promise<void> {
    await setDoc(this.ref(learnerId, level), progress);
  }

  private ref(learnerId: string, level: CefrLevel) {
    return doc(db, 'learners', learnerId, 'levels', level);
  }
}
