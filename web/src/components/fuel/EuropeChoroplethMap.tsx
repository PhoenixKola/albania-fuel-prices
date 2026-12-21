import { useMemo, useState } from "react";
import { feature } from "topojson-client";
import { geoAzimuthalEqualArea, geoPath } from "d3-geo";
import countriesTopo from "world-atlas/countries-110m.json";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { TDict } from "../../locales";
import type { Lang } from "../../models/i18n";
import { fuelLabel } from "../../utils/fuel";
import { countryLabel } from "../../utils/countryLabel";
import { formatNumber } from "../../utils/localeFormat";
import type { LatestEurope, FuelType } from "../../models/fuel";
import { getEurPrice } from "../../utils/fuel";
import { isEuropeanCountry } from "../../utils/regions";

type Props = {
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  fuelType: FuelType;
  currentCountry?: string;
  onOpen: (country: string) => void;
};

const W = 760;
const H = 420;
const EUROPE_BOUNDS = {
  minLon: -25,
  maxLon: 46,
  minLat: 34,
  maxLat: 72,
};

const ATLAS_TO_DATA: Record<string, string> = {
  "Bosnia and Herz.": "Bosnia and Herzegovina",
  Czechia: "Czechia",
  Netherlands: "The Netherlands",
  Russia: "Russia",
  Serbia: "Serbia",
  Slovakia: "Slovakia",
  Slovenia: "Slovenia",
  Turkey: "Türkiye",
  Ukraine: "Ukraine",
  "United Kingdom": "United Kingdom",
};

function colorFor(value: number | null, min: number, max: number) {
  if (value == null) return "rgba(129, 173, 153, 0.20)";
  const t = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  if (t < 0.25) return "#99f6e4";
  if (t < 0.5) return "#2dd4bf";
  if (t < 0.75) return "#0f766e";
  return "#134e4a";
}

function pointInEuropeWindow(point: number[]) {
  const [lon, lat] = point;
  return (
    lon >= EUROPE_BOUNDS.minLon &&
    lon <= EUROPE_BOUNDS.maxLon &&
    lat >= EUROPE_BOUNDS.minLat &&
    lat <= EUROPE_BOUNDS.maxLat
  );
}

function ringInEuropeWindow(ring: number[][]) {
  return ring.some(pointInEuropeWindow);
}

function keepEuropeanGeometry(geometry: Geometry): Geometry | null {
  if (geometry.type === "Polygon") {
    const rings = geometry.coordinates.filter(ringInEuropeWindow);
    return rings.length ? { ...geometry, coordinates: rings } : null;
  }

  if (geometry.type === "MultiPolygon") {
    const polygons = geometry.coordinates
      .map((polygon) => polygon.filter(ringInEuropeWindow))
      .filter((polygon) => polygon.length > 0);
    return polygons.length ? { ...geometry, coordinates: polygons } : null;
  }

  return geometry;
}

export default function EuropeChoroplethMap({ t, lang, data, fuelType, currentCountry, onOpen }: Props) {
  const [zoom, setZoom] = useState(1.15);
  const model = useMemo(() => {
    if (!data) return null;

    const byCountry = new Map(
      data.countries
        .filter((row) => isEuropeanCountry(row.country))
        .filter((row) => row.country !== "Russia")
        .map((row) => [row.country, getEurPrice(row, fuelType)])
    );

    const values = [...byCountry.values()].filter((value): value is number => typeof value === "number");
    if (!values.length) return null;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const atlas = countriesTopo as unknown as Topology<{ countries: GeometryCollection<{ name?: string }> }>;
    const fc = feature(atlas, atlas.objects.countries);
    const europeFeatures = fc.features
      .map((f) => {
        const atlasName = String(f.properties?.name ?? "");
        const dataName = ATLAS_TO_DATA[atlasName] ?? atlasName;
        if (!byCountry.has(dataName)) return null;

        const geometry = keepEuropeanGeometry(f.geometry as Geometry);
        if (!geometry) return null;

        return {
          feature: { ...(f as Feature<Geometry>), geometry },
          atlasName,
          dataName,
          value: byCountry.get(dataName) ?? null,
        };
      })
      .filter((row): row is { feature: Feature<Geometry>; atlasName: string; dataName: string; value: number | null } => !!row);

    const projection = geoAzimuthalEqualArea().rotate([-20, -52, 0]).fitExtent([[18, 18], [W - 18, H - 18]], {
      type: "FeatureCollection",
      features: europeFeatures.map((row) => row.feature),
    } as FeatureCollection);
    const path = geoPath(projection);

    return {
      min,
      max,
      rows: europeFeatures.map((row) => ({ ...row, d: path(row.feature) ?? "" })),
    };
  }, [data, fuelType]);

  if (!model) return null;
  const sq = lang === "sq";
  const price = (value: number) => formatNumber(value, lang, { min: 3, max: 3 });

  return (
    <section className="card choroplethCard" aria-label={sq ? "Harta e çmimeve në BE" : "EU fuel price map"}>
      <div className="choroplethHeader">
        <div>
          <div className="cardTitle">{sq ? "Harta e çmimeve në BE" : "EU price map"}</div>
          <div className="cardSubtle">{sq ? "Vendet më të errëta janë më të shtrenjta. Prek një vend për ta hapur." : "Darker countries are more expensive. Select a country to open it."}</div>
        </div>
        <div className="choroplethHeaderTools">
          <div className="choroplethScale">
            <span>{price(model.min)}</span>
            <span className="choroplethGradient" />
            <span>{price(model.max)} EUR/L</span>
          </div>
          <div className="mapZoomControls" aria-label={sq ? "Zmadhimi i hartës" : "Map zoom controls"}>
            <button type="button" aria-label={sq ? "Zvogëlo" : "Zoom out"} onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}>−</button>
            <span>{Math.round(zoom * 100)}%</span>
            <button type="button" aria-label={sq ? "Zmadho" : "Zoom in"} onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))}>+</button>
          </div>
        </div>
      </div>

      <div className="choroplethMapWrap">
        <svg className="choroplethMap" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${sq ? "Harta e çmimeve" : "Map of prices by country"}: ${fuelLabel(t, fuelType)}`}>
          <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-W / 2} ${-H / 2})`}>
            {model.rows.map((row) => {
              const active = row.dataName === currentCountry;
              return (
                <path
                  key={row.dataName}
                  d={row.d}
                  className={`choroplethCountry ${active ? "choroplethCountryActive" : ""}`}
                  fill={colorFor(row.value, model.min, model.max)}
                  onClick={() => onOpen(row.dataName)}
                >
                  <title>
                    {countryLabel(row.dataName, lang)}: {row.value == null ? t.notAvailable : `${price(row.value)} EUR/L`}
                  </title>
                </path>
              );
            })}
          </g>
        </svg>
      </div>
    </section>
  );
}
