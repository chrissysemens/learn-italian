import { registerRootComponent } from 'expo';
import type { ComponentType } from 'react';

// EXPO_PUBLIC_UI_GALLERY=true boots a Firebase-free gallery of every exercise
// component with sample content. `require` keeps Firebase (which needs its env
// vars at import time) out of the gallery path.
const Root: ComponentType = process.env.EXPO_PUBLIC_UI_GALLERY === 'true'
    ? require('./src/screens/gallery/gallery-app').GalleryApp
    : require('./App').default;

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(Root);
