import type { Competency, Exercise, Lesson, NewLesson } from '../../domain';
import type { LessonGenerator, LessonRepo } from '../../interfaces';

export class LessonService {
  constructor(
    private readonly lessonGenerator: LessonGenerator,
    private readonly lessonRepo: LessonRepo,
  ) {}

  generate(exercise: Exercise, competencies: Competency[]): Promise<NewLesson> {
    return this.lessonGenerator.generate({ exercise, competencies });
  }

  /**
   * Adds a lesson to the learner's journal. Separate from generate(), so the
   * learner can read a lesson even if saving it fails.
   */
  save(learnerId: string, lesson: NewLesson): Promise<Lesson> {
    return this.lessonRepo.create(learnerId, lesson);
  }

  getLatest(learnerId: string): Promise<Lesson | null> {
    return this.lessonRepo.getLatest(learnerId);
  }

  getBySequence(learnerId: string, sequence: number): Promise<Lesson | null> {
    return this.lessonRepo.getBySequence(learnerId, sequence);
  }
}
