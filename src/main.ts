import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { TechneConstruccionesLandingComponent } from './app/techne-construcciones-landing.component';

bootstrapApplication(TechneConstruccionesLandingComponent, appConfig).catch((err) =>
  console.error(err)
);
