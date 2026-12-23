import { registerRootComponent } from 'expo';
import * as SplashScreen from 'expo-splash-screen';
import type { ComponentType } from 'react';

import { initMonitoring, wrapRoot } from './src/services/monitoring/sentry';

// Crash and error reporting; a no-op unless EXPO_PUBLIC_SENTRY_DSN is set.
initMonitoring();

// Keep the native splash up until fonts load (hidden in theme/fonts.ts).
void SplashScreen.preventAutoHideAsync();

// EXPO_PUBLIC_UI_GALLERY=true boots a Firebase-free gallery of every exercise
// component with sample content. `require` keeps Firebase (which needs its env
// vars at import time) out of the gallery path.
const Root: ComponentType = process.env.EXPO_PUBLIC_UI_GALLERY === 'true'
    ? require('./src/screens/gallery/gallery-app').GalleryApp
    : require('./App').default;

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(wrapRoot(Root));
