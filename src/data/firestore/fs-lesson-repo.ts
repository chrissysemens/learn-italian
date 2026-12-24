import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  where,
  type QueryConstraint,
} from 'firebase/firestore';

import { db } from '../../config/firebase';
import type { Lesson, NewLesson } from '../../domain';
import type { LessonRepo } from '../../interfaces';

/** The learning journal: learners/{uid}/lessons, numbered from 1. */
export class FsLessonRepo implements LessonRepo {
  async create(learnerId: string, lesson: NewLesson): Promise<Lesson> {
    const counterRef = doc(db, 'learners', learnerId, 'counters', 'lessons');
    const lessonRef = doc(this.lessons(learnerId));

    // The counter and the lesson are written together, so numbers never repeat.
    return runTransaction(db, async transaction => {
      const counter = await transaction.get(counterRef);
      const sequence = ((counter.data()?.last as number | undefined) ?? 0) + 1;
      const data = { ...lesson, sequence, createdAt: new Date().toISOString() };

      transaction.set(counterRef, { last: sequence });
      transaction.set(lessonRef, data);
      return { id: lessonRef.id, ...data };
    });
  }

  getLatest(learnerId: string): Promise<Lesson | null> {
    return this.first(learnerId, orderBy('sequence', 'desc'));
  }

  getBySequence(learnerId: string, sequence: number): Promise<Lesson | null> {
    return this.first(learnerId, where('sequence', '==', sequence));
  }

  private lessons(learnerId: string) {
    return collection(db, 'learners', learnerId, 'lessons');
  }

  private async first(learnerId: string, constraint: QueryConstraint): Promise<Lesson | null> {
    const snapshot = await getDocs(query(this.lessons(learnerId), constraint, limit(1)));
    const found = snapshot.docs[0];
    return found ? ({ id: found.id, ...found.data() } as Lesson) : null;
  }
}
