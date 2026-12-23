import type { User } from 'firebase/auth';

import { FSLearnerRepo } from '../../data/firestore/fs-learner-repo';
import type { Learner } from '../../domain';

const learnerRepo = new FSLearnerRepo();

export const saveLearner = (learner: Learner) => learnerRepo.save(learner);

/** Loads the signed-in user's learner (learners/{uid}), creating it at A1 on first sign-in. */
export const loadOrCreateLearner = async (user: User): Promise<Learner> => {
    const existing = await learnerRepo.get(user.uid);
    if (existing) return existing;

    const [firstName = '', ...rest] = (user.displayName ?? '').trim().split(/\s+/);
    const learner: Learner = {
        id: user.uid,
        firstName,
        surname: rest.join(' '),
        email: user.email ?? '',
        currentLevel: 'A1',
        createdAt: new Date().toISOString(),
    };
    await learnerRepo.save(learner);
    return learner;
};
