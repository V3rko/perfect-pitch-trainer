import { Capacitor } from '@capacitor/core';
import type { App } from './ui/app';

/** Android app: hardware back goes to Learn, then exits. Browser: offline support via service worker. */
export function setupPlatform(app: App): void {
  if (Capacitor.isNativePlatform()) {
    void import('@capacitor/app').then(({ App: CapApp }) => {
      void CapApp.addListener('backButton', () => {
        if (app.tab !== 'learn') app.go('learn');
        else void CapApp.exitApp();
      });
    });
    return;
  }
  void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
