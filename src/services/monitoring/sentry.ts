import * as Sentry from '@sentry/react-native';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

/** True when a DSN is configured; without one, Sentry stays off (e.g. for other developers). */
export const monitoringEnabled = !!dsn;

/**
 * Starts crash and error reporting. Deliberately conservative: no default
 * PII, no session replay (it could capture what learners type), and light
 * performance sampling.
 */
export const initMonitoring = () => {
    if (!dsn) return;

    Sentry.init({
        dsn,
        environment: __DEV__ ? 'development' : 'production',
        sendDefaultPii: false,
        tracesSampleRate: __DEV__ ? 1.0 : 0.2,
    });
};

/**
 * Reports a handled error (one the app recovers from) with context, e.g.
 * a failed generation that shows "Unable to generate an exercise".
 */
export const reportError = (error: unknown, context: Record<string, unknown> = {}) => {
    if (!dsn) return;
    Sentry.captureException(error, { extra: context });
};

export const wrapRoot = Sentry.wrap;
