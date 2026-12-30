import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';

import { HomePage } from './home.page';

describe('HomePage', () => {
  it('should create', async () => {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Example group');
  });
});
