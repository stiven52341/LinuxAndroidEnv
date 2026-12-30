import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';

import { PROFILE, provideMemoryDatabase } from '../../testing/fixtures';
import { requireNoProfile, requireProfile } from './profile.guard';
import { ProfileRepository } from './profile.repository';

describe('ProfileRepository', () => {
  let profiles: ProfileRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    profiles = TestBed.inject(ProfileRepository);
  });

  /** Result of a guard: `true` or the page to open instead. */
  async function check(guard: typeof requireProfile): Promise<string | true> {
    const result = await TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    return result === true || TestBed.inject(Router).serializeUrl(result as never);
  }

  it('has no profile at first', async () => {
    expect(await profiles.find()).toBeUndefined();
    await expect(profiles.get()).rejects.toThrow('no profile');
  });

  it('replaces the profile', async () => {
    await profiles.save(PROFILE);
    await profiles.save({ ...PROFILE, height: 1800, weightUnit: 'lb' });

    expect(await profiles.get()).toEqual({ ...PROFILE, height: 1800, weightUnit: 'lb' });
  });

  it('asks for the profile only the first time', async () => {
    expect(await check(requireProfile)).toBe('/welcome');
    expect(await check(requireNoProfile)).toBe(true);

    await profiles.save(PROFILE);

    expect(await check(requireProfile)).toBe(true);
    expect(await check(requireNoProfile)).toBe('/');
  });
});
