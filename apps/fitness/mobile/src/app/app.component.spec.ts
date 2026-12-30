import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { AppComponent } from './app.component';
import { WeighInReminder } from './weigh-ins/weigh-in-reminder.service';

describe('AppComponent', () => {
  it('opens the form of the weight when a reminder is tapped', () => {
    const reminder = { onTap: vi.fn() };
    const navigation = { navigateForward: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: WeighInReminder, useValue: reminder },
        { provide: NavController, useValue: navigation },
      ],
    }).overrideTemplate(AppComponent, '');
    TestBed.createComponent(AppComponent).detectChanges();

    const [[openForm]] = reminder.onTap.mock.calls;
    openForm();

    expect(navigation.navigateForward).toHaveBeenCalledWith('/weigh-ins/new');
  });
});
