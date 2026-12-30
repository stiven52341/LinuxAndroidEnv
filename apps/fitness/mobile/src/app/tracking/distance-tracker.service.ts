import { Injectable, InjectionToken, inject } from '@angular/core';
import { registerPlugin } from '@capacitor/core';

import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';

/** Distance measured so far. */
export interface Distance {
  meters: number;
  /** Whether it can be measured now, or what prevents it. */
  signal: 'good' | 'searching' | 'off' | 'denied';
}

/** Native plugin of this app, in `DistancePlugin.java`. */
export interface DistancePlugin {
  /** Measures, or continues after a stop. It asks for the location if it has no permission. */
  start(): Promise<void>;
  /** Stops measuring and keeps the distance. */
  stop(): Promise<void>;
  /** Stops measuring and forgets the distance. */
  reset(): Promise<void>;
  read(): Promise<Distance>;
}

/** Access to the native plugin. */
export const DISTANCE_PLUGIN = new InjectionToken<DistancePlugin>('DISTANCE_PLUGIN', {
  providedIn: 'root',
  factory: () => registerPlugin<DistancePlugin>('Distance'),
});

/**
 * Measures the distance of a workout with the GPS. A failure is only logged, because the time still
 * counts and the user can type the distance.
 */
@Injectable({ providedIn: 'root' })
export class DistanceTracker {
  private readonly plugin = inject(DISTANCE_PLUGIN);
  private readonly isNativePlatform = inject(IS_NATIVE_PLATFORM);

  /** Measures, or continues after a stop. */
  async start(): Promise<void> {
    await this.attempt(() => this.plugin.start());
  }

  /** Stops measuring and keeps the distance. */
  async stop(): Promise<void> {
    await this.attempt(() => this.plugin.stop());
  }

  /** Stops measuring and forgets the distance. */
  async reset(): Promise<void> {
    await this.attempt(() => this.plugin.reset());
  }

  /** Distance measured so far. A browser cannot measure it. */
  read(): Promise<Distance | undefined> {
    return this.attempt(() => this.plugin.read());
  }

  private async attempt<Result>(action: () => Promise<Result>): Promise<Result | undefined> {
    if (!this.isNativePlatform) {
      return undefined;
    }
    try {
      return await action();
    } catch (error) {
      console.error(error);
      return undefined;
    }
  }
}
