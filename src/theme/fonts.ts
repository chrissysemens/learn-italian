import { useEffect } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
// Per-weight subpaths, so only the four faces we use are bundled.
import { InterTight_400Regular } from '@expo-google-fonts/inter-tight/400Regular';
import { InterTight_500Medium } from '@expo-google-fonts/inter-tight/500Medium';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';

/**
 * Loads every family referenced in theme/typography.ts, and keeps the native
 * splash (held in index.ts) up until they are ready so text never renders in
 * a fallback font.
 */
export const useAppFonts = () => {
    const result = useFonts({
        InterTight_400Regular,
        InterTight_500Medium,
        JetBrainsMono_400Regular,
        JetBrainsMono_500Medium,
    });
    const [loaded, error] = result;

    useEffect(() => {
        if (loaded || error) void SplashScreen.hideAsync();
    }, [loaded, error]);

    return result;
};
