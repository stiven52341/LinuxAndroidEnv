import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';

const START_ERROR = 'Finance could not start because its data could not be opened.';

platformBrowserDynamic()
  .bootstrapModule(AppModule)
  .catch((error) => {
    console.error(error);
    document.body.textContent = START_ERROR;
  });
