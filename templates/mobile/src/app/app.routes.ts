import { Routes } from '@angular/router';

/** Pages of the app. Each one is loaded on its own. */
export const routes: Routes = [
  { path: 'home', loadComponent: () => import('./home/home.page').then((m) => m.HomePage) },
  { path: '', redirectTo: 'home', pathMatch: 'full' },
];
