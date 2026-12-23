import * as Speech from 'expo-speech';

export type VoiceGender = 'female' | 'male';

export interface SpeakOptions {
    slow?: boolean;
    /** Preferred voice, e.g. to match a conversation partner's name. */
    gender?: VoiceGender;
    onDone?: () => void;
}

/**
 * Reads Italian aloud. On-device for now (expo-speech uses the phone's own
 * voices); a cloud voice can replace this one file later.
 */
export interface Speaker {
    speak(text: string, options?: SpeakOptions): Promise<void>;
    stop(): Promise<void>;
}

const NORMAL_RATE = 0.95;
const SLOW_RATE = 0.65;
/** Used when the phone has no voice of the wanted gender. */
const FALLBACK_PITCH: Record<VoiceGender, number> = { female: 1.15, male: 0.78 };

/*
 * Platforms don't report a voice's gender, so it is guessed from its name or
 * identifier: iOS uses names (Alice, Luca…), Google's Android voices use
 * codes (it-it-x-ita/itb are female, itc/itd male).
 */
const MALE_HINTS = /\bmale\b|itc|itd|luca|diego|paolo|marco|giorgio|cosimo/i;
const FEMALE_HINTS = /female|ita\b|itb|ita-|itb-|alice|federica|paola|elsa|emma|silvia|chiara/i;

const genderOf = (voice: Speech.Voice): VoiceGender | null => {
    const label = `${voice.identifier} ${voice.name}`;
    if (/female/i.test(label)) return 'female';
    if (MALE_HINTS.test(label)) return 'male';
    if (FEMALE_HINTS.test(label)) return 'female';
    return null;
};

let italianVoices: Promise<Speech.Voice[]> | null = null;

const loadItalianVoices = () => {
    italianVoices ??= Speech.getAvailableVoicesAsync()
        .then(voices => voices.filter(voice => voice.language.toLowerCase().replace('_', '-').startsWith('it')))
        .catch(() => []);
    return italianVoices;
};

/** Best Italian voice of the wanted gender, preferring enhanced quality. */
const pickVoice = async (gender: VoiceGender) => {
    const matches = (await loadItalianVoices()).filter(voice => genderOf(voice) === gender);
    return matches.find(voice => voice.quality === Speech.VoiceQuality.Enhanced) ?? matches[0] ?? null;
};

export const deviceSpeaker: Speaker = {
    async speak(text, { slow = false, gender, onDone } = {}) {
        const voice = gender ? await pickVoice(gender) : null;

        // speak() queues behind anything already playing; replace it instead.
        await Speech.stop();
        Speech.speak(text, {
            language: 'it-IT',
            rate: slow ? SLOW_RATE : NORMAL_RATE,
            voice: voice?.identifier,
            // No matching voice: shift the default voice's pitch instead.
            pitch: gender && !voice ? FALLBACK_PITCH[gender] : 1.0,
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
