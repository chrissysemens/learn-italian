import { useFonts } from 'expo-font';
// Per-weight subpaths, so only the four faces we use are bundled.
import { InterTight_400Regular } from '@expo-google-fonts/inter-tight/400Regular';
import { InterTight_500Medium } from '@expo-google-fonts/inter-tight/500Medium';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';

/** Loads every family referenced in theme/typography.ts. */
export const useAppFonts = () => useFonts({
    InterTight_400Regular,
    InterTight_500Medium,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
});
