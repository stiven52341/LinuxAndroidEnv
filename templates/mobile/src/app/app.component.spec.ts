import { TestBed } from '@angular/core/testing';

import { AppComponent } from './app.component';
import { appConfig } from './app.config';

describe('AppComponent', () => {
  it('should create the app', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });

    expect(TestBed.createComponent(AppComponent).componentInstance).toBeTruthy();
  });
});
