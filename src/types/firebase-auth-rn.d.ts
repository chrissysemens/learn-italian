/*
 * @firebase/auth ships getReactNativePersistence in its React Native build
 * (dist/rn, which Metro resolves), but its package "types" entry points at the
 * web typings, so TypeScript can't see it. This augmentation declares it.
 */
import type { Persistence } from 'firebase/auth';

declare module '@firebase/auth' {
    export function getReactNativePersistence(storage: {
        setItem(key: string, value: string): Promise<void>;
        getItem(key: string): Promise<string | null>;
        removeItem(key: string): Promise<void>;
    }): Persistence;
}
