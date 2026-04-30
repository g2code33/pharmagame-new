import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.calcitonin.pharmagame',
  appName: 'pharmaGAME',
  webDir: 'www',
  server: {
    url: 'https://pharmagame.web.app',
    cleartext: true
  }
};

export default config;