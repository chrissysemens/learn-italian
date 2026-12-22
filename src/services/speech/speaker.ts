import * as Speech from 'expo-speech';

/**
 * Reads Italian aloud. On-device for now (expo-speech uses the phone's own
 * voices); a cloud voice can replace this one file later.
 */
export interface Speaker {
    speak(text: string, options?: { slow?: boolean; onDone?: () => void }): Promise<void>;
    stop(): Promise<void>;
}

const NORMAL_RATE = 0.95;
const SLOW_RATE = 0.65;

export const deviceSpeaker: Speaker = {
    async speak(text, { slow = false, onDone } = {}) {
        // speak() queues behind anything already playing; replace it instead.
        await Speech.stop();
        Speech.speak(text, {
            language: 'it-IT',
            rate: slow ? SLOW_RATE : NORMAL_RATE,
            onDone,
            onStopped: onDone,
            onError: () => onDone?.(),
        });
    },
    async stop() {
        await Speech.stop();
    },
};

export const speaker: Speaker = deviceSpeaker;
