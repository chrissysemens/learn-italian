import { doc, getDoc, runTransaction } from 'firebase/firestore';

import { db } from '../../config/firebase';
import type { DaySummary } from '../../domain';

const EMPTY: DaySummary = { answered: 0, changes: {} };

/** One document per practice day: learners/{uid}/days/{yyyy-mm-dd}. */
export class FsDayRepo {
  async get(learnerId: string, day: string): Promise<DaySummary> {
    const snapshot = await getDoc(this.ref(learnerId, day));
    return { ...EMPTY, ...(snapshot.data() as Partial<DaySummary> | undefined) };
  }

  /** Adds one answered exercise, keeping each competency's first "before" of the day. */
  async record(
    learnerId: string,
    day: string,
    changes: { competencyId: string; before: number; after: number }[],
  ): Promise<void> {
    const ref = this.ref(learnerId, day);

    await runTransaction(db, async transaction => {
      const snapshot = await transaction.get(ref);
      const summary = { ...EMPTY, ...(snapshot.data() as Partial<DaySummary> | undefined) };
      const merged = { ...summary.changes };
      for (const { competencyId, before, after } of changes) {
        merged[competencyId] = { before: merged[competencyId]?.before ?? before, after };
      }
      transaction.set(ref, { answered: summary.answered + 1, changes: merged });
    });
  }

  private ref(learnerId: string, day: string) {
    return doc(db, 'learners', learnerId, 'days', day);
  }
}
