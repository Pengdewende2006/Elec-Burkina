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
    },
    CapacitorUpdater: {
      // Mises à jour « à chaud » pilotées par l'application elle-même :
      // on télécharge le paquet depuis GitHub puis on recharge l'interface.
      // Aucune communication avec le cloud Capgo.
      autoUpdate: false,
      statsUrl: ''
    }
  }
};

export default config;
