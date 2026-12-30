import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'org.linuxandroidenv.fitness',
  appName: 'Fitness',
  webDir: 'www',
  // Capacitor logs every SQL statement with its values, which are personal data.
  loggingBehavior: 'none',
  plugins: {
    LocalNotifications: { smallIcon: 'ic_notification', iconColor: '#6a3fbf' },
  },
};

export default config;
