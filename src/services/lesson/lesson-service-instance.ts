import { FsLessonRepo } from '../../data/firestore/fs-lesson-repo';
import { FirebaseLessonGenerator } from './firebase-lesson-generator';
import { LessonService } from './lesson-service';

export const lessonService = new LessonService(
  new FirebaseLessonGenerator(),
  new FsLessonRepo(),
);
