import {
  BootstrapContext,
  bootstrapApplication,
} from '@angular/platform-browser';
import {TechneConstruccionesLandingComponent} from './app/techne-construcciones-landing.component';
import {config} from './app/app.config.server';

const bootstrap = (context: BootstrapContext) =>
  bootstrapApplication(TechneConstruccionesLandingComponent, config, context);

export default bootstrap;
