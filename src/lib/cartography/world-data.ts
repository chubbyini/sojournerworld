import type { Feature, FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesAtlas from "world-atlas/countries-110m.json";
import type { StopId } from "@/domain/types";
import { classifyCountry } from "./projection";

export interface ClassifiedCountry {
  feature: Feature<Geometry, { name?: string }>;
  stopId: StopId;
}

type CountriesTopology = Topology<{
  countries: GeometryCollection<{ name?: string }>;
}>;

let cachedCountries: ClassifiedCountry[] | null = null;

export function getWorldCountries(): ClassifiedCountry[] {
  if (cachedCountries) return cachedCountries;

  const topology = countriesAtlas as unknown as CountriesTopology;
  const collection = feature(
    topology,
    topology.objects.countries,
  ) as unknown as FeatureCollection<Geometry, { name?: string }>;

  cachedCountries = collection.features.map((countryFeature) => ({
    feature: countryFeature,
    stopId: classifyCountry(countryFeature),
  }));

  return cachedCountries;
}
