import { addIcons } from 'ionicons';
import {
  add,
  barbell,
  body,
  checkmarkCircle,
  chevronBack,
  chevronForward,
  close,
  footsteps,
  list,
  pause,
  person,
  play,
  scale,
  stopwatch,
  today,
  trendingUp,
  walk,
} from 'ionicons/icons';

/** Makes the icons available by name. Only these are part of the app: add here any new one. */
export function registerIcons(): void {
  addIcons({
    add,
    barbell,
    body,
    checkmarkCircle,
    chevronBack,
    chevronForward,
    close,
    footsteps,
    list,
    pause,
    person,
    play,
    scale,
    stopwatch,
    today,
    trendingUp,
    walk,
  });
}
