import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.elecburkina.app',
  appName: 'ElecBurkina',
  webDir: 'build',
  plugins: {
    FirebaseAuthentication: {
      // La session est gérée par le SDK JavaScript de Firebase ;
      // le plugin sert uniquement à ouvrir la fenêtre Google native.
      skipNativeAuth: true,
      providers: ['google.com']
    }
  }
};

export default config;
