import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { geoEqualEarth, geoGraticule10, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';

export interface MapShape {
  id: string;
  name: string;
  d: string;
}

export interface WorldGeometry {
  shapes: MapShape[];
  graticule: string;
  sphere: string;
}

const VIEWBOX_WIDTH = 960;
const VIEWBOX_HEIGHT = 470;

@Injectable({ providedIn: 'root' })
export class GeoService {
  private readonly http = inject(HttpClient);
  private request: Promise<WorldGeometry> | null = null;

  load(): Promise<WorldGeometry> {
    this.request ??= this.fetchGeometry().catch((error) => {
      this.request = null;
      throw error;
    });
    return this.request;
  }

  private async fetchGeometry(): Promise<WorldGeometry> {
    const topology = await firstValueFrom(
      this.http.get<Topology>('/data/countries-110m.json'),
    );

    const collection = topology.objects['countries'] as GeometryCollection<{
      name?: string;
    }>;
    const geo = feature(topology, collection) as unknown as FeatureCollection<
      Geometry,
      { name?: string }
    >;

    const projection = geoEqualEarth().fitSize(
      [VIEWBOX_WIDTH, VIEWBOX_HEIGHT],
      geo,
    );
    const path = geoPath(projection);

    const sphere: Feature = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Sphere' } as unknown as Geometry,
    };

    const shapes = geo.features
      .map((shape) => ({
        id: String(shape.id ?? ''),
        name: shape.properties?.name ?? '',
        d: path(shape) ?? '',
      }))
      .filter((shape) => shape.d.length > 0);

    return {
      shapes,
      graticule: path(geoGraticule10()) ?? '',
      sphere: path(sphere) ?? '',
    };
  }
}
