import { Routes } from '@angular/router';

import { requireNoProfile, requireProfile } from './profile/profile.guard';

const weighInForm = () => import('./weigh-ins/weigh-in-form.page').then((m) => m.WeighInFormPage);
const workoutForm = () => import('./workouts/workout-form.page').then((m) => m.WorkoutFormPage);
const routineForm = () => import('./routines/routine-form.page').then((m) => m.RoutineFormPage);

/** Pages that need to know the user, which is all of them except the welcome page. */
const pages: Routes = [
  {
    path: 'tabs',
    loadComponent: () => import('./tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'today',
        loadComponent: () => import('./today/today.page').then((m) => m.TodayPage),
      },
      {
        path: 'workouts',
        loadComponent: () => import('./workouts/workouts.page').then((m) => m.WorkoutsPage),
      },
      {
        path: 'routines',
        loadComponent: () => import('./routines/routines.page').then((m) => m.RoutinesPage),
      },
      {
        path: 'progress',
        loadComponent: () => import('./weigh-ins/progress.page').then((m) => m.ProgressPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('./profile/profile.page').then((m) => m.ProfilePage),
      },
    ],
  },
  { path: 'timer', loadComponent: () => import('./timer/timer.page').then((m) => m.TimerPage) },
  { path: 'weigh-ins/new', loadComponent: weighInForm },
  { path: 'weigh-ins/:id', loadComponent: weighInForm },
  { path: 'workouts/new', loadComponent: workoutForm },
  { path: 'workouts/:id', loadComponent: workoutForm },
  { path: 'routines/new', loadComponent: routineForm },
  { path: 'routines/:id', loadComponent: routineForm },
];

/** Pages of the app. Each one is loaded on its own. */
export const routes: Routes = [
  { path: '', redirectTo: 'tabs/today', pathMatch: 'full' },
  {
    path: 'welcome',
    canActivate: [requireNoProfile],
    loadComponent: () => import('./profile/welcome.page').then((m) => m.WelcomePage),
  },
  // Also from the welcome page, to recover the data in a new phone.
  { path: 'backup', loadComponent: () => import('./backup/backup.page').then((m) => m.BackupPage) },
  ...pages.map((page) => ({ ...page, canActivate: [requireProfile] })),
];
