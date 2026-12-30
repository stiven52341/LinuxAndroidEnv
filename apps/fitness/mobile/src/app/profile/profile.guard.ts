import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { ProfileRepository } from './profile.repository';

/** Sends the user to the welcome page until they have a profile. */
export const requireProfile: CanActivateFn = async () => {
  const router = inject(Router);
  return (await inject(ProfileRepository).find()) ? true : router.parseUrl('/welcome');
};

/** The welcome page is only for the first time. */
export const requireNoProfile: CanActivateFn = async () => {
  const router = inject(Router);
  return (await inject(ProfileRepository).find()) ? router.parseUrl('/') : true;
};
