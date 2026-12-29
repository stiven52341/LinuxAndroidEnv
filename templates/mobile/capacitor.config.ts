import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'org.linuxandroidenv.mobile',
  appName: 'mobile',
  webDir: 'www',
  // Capacitor logs every SQL statement with its values, which are personal data.
  loggingBehavior: 'none',
};

export default config;
