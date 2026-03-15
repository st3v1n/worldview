import { Routes } from '@angular/router';
import { WorldMapComponent } from './features/world-map/world-map.component';

export const routes: Routes = [
  { path: '', component: WorldMapComponent, title: 'Worldview' },
  { path: '**', redirectTo: '' },
];
