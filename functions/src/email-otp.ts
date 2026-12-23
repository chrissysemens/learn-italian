import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { defineSecret, defineString } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';

/*
 * Email one-time-code sign-in:
 * requestEmailCode emails a 6-digit code; verifyEmailCode checks it and
 * returns a Firebase custom token, which the app exchanges with
 * signInWithCustomToken. The same email always maps to the same Firebase
 * user, including one created by Google sign-in.
 */

const resendApiKey = defineSecret('RESEND_API_KEY');
/** Verified Resend sender, e.g. "Percoso <ciao@yourdomain.com>". */
const emailFrom = defineString('EMAIL_FROM', {
    default: 'Percoso <onboarding@resend.dev>',
});

/** Where replies go (the sender may be a no-reply style address). */
const emailReplyTo = defineString('EMAIL_REPLY_TO', {
    default: 'hello@percoso.com',
});

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;
/** Per email address. */
const MAX_SENDS_PER_HOUR = 5;
/** Across all addresses: protects the email quota from abuse. */
const MAX_SENDS_PER_DAY = 300;

const db = () => {
    if (getApps().length === 0) initializeApp();
    return getFirestore();
};

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const codeSchema = z.string().trim().regex(/^\d{6}$/);

const hash = (value: string) => createHash('sha256').update(value).digest('hex');

/** Server-only: emailOtp/{sha256(email)}. The email itself isn't stored. */
const otpRef = (email: string) => db().collection('emailOtp').doc(hash(email));
const dailyRef = () => db().collection('emailOtpDaily').doc(new Date().toISOString().slice(0, 10));

const sendEmail = async (to: string, code: string) => {
    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${resendApiKey.value()}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from: emailFrom.value(),
            to: [to],
            reply_to: emailReplyTo.value(),
            subject: `${code} è il tuo codice Percoso`,
            text: [
                `Ciao!`,
                ``,
                `Your Percoso sign-in code is: ${code}`,
                ``,
                `It expires in 10 minutes. If you didn't ask for it, you can ignore this email.`,
            ].join('\n'),
        }),
    });

    if (!response.ok) {
        console.error('EMAIL SEND FAILED', { status: response.status, body: await response.text() });
        throw new HttpsError('unavailable', 'Could not send the email. Try again.');
    }
};

export const requestEmailCode = onCall(
    { secrets: [resendApiKey] },
    async request => {
        const parsed = emailSchema.safeParse(request.data?.email);
        if (!parsed.success) {
            throw new HttpsError('invalid-argument', 'Enter a valid email address.');
        }
        const email = parsed.data;
        const now = Date.now();

        const daily = await dailyRef().get();
        if (((daily.get('sends') as number | undefined) ?? 0) >= MAX_SENDS_PER_DAY) {
            console.error('EMAIL OTP DAILY LIMIT REACHED');
            throw new HttpsError('resource-exhausted', 'Email sign-in is busy right now. Try Google, or try again later.');
        }

        const ref = otpRef(email);
        const existing = await ref.get();
        const windowStart = (existing.get('windowStart') as Timestamp | undefined)?.toMillis() ?? 0;
        const inWindow = now - windowStart < 60 * 60 * 1000;
        const sends = inWindow ? ((existing.get('sends') as number | undefined) ?? 0) : 0;

        if (sends >= MAX_SENDS_PER_HOUR) {
            throw new HttpsError('resource-exhausted', 'Too many codes requested. Try again in an hour.');
        }

        const code = String(randomInt(0, 1_000_000)).padStart(6, '0');

        await sendEmail(email, code);

        await ref.set({
            codeHash: hash(`${email}:${code}`),
            expiresAt: Timestamp.fromMillis(now + CODE_TTL_MS),
            attempts: 0,
            sends: sends + 1,
            windowStart: inWindow ? Timestamp.fromMillis(windowStart) : Timestamp.fromMillis(now),
        });
        await dailyRef().set({ sends: FieldValue.increment(1) }, { merge: true });

        return { sent: true };
    },
);

export const verifyEmailCode = onCall(async request => {
    const email = emailSchema.safeParse(request.data?.email);
    const code = codeSchema.safeParse(request.data?.code);
    if (!email.success || !code.success) {
        throw new HttpsError('invalid-argument', 'Enter the 6-digit code from the email.');
    }

    const ref = otpRef(email.data);
    const snapshot = await ref.get();
    const expired = (snapshot.get('expiresAt') as Timestamp | undefined)?.toMillis() ?? 0;
    const attempts = (snapshot.get('attempts') as number | undefined) ?? 0;

    if (!snapshot.exists || Date.now() > expired || !snapshot.get('codeHash')) {
        throw new HttpsError('failed-precondition', 'That code has expired. Request a new one.');
    }
    if (attempts >= MAX_VERIFY_ATTEMPTS) {
        throw new HttpsError('resource-exhausted', 'Too many wrong codes. Request a new one.');
    }

    const expected = Buffer.from(snapshot.get('codeHash') as string, 'hex');
    const actual = Buffer.from(hash(`${email.data}:${code.data}`), 'hex');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
        await ref.update({ attempts: FieldValue.increment(1) });
        throw new HttpsError('permission-denied', 'That code isn\'t right. Check the email and try again.');
    }

    // One use only.
    await ref.update({ codeHash: FieldValue.delete(), attempts: 0 });

    const auth = getAuth();
    const user = await auth.getUserByEmail(email.data).catch(async error => {
        if ((error as { code?: string }).code !== 'auth/user-not-found') throw error;
        return auth.createUser({ email: email.data, emailVerified: true });
    });

    if (!user.emailVerified) {
        await auth.updateUser(user.uid, { emailVerified: true });
    }

    // Needs the "Service Account Token Creator" role on the functions' service account.
    return { token: await auth.createCustomToken(user.uid) };
});
