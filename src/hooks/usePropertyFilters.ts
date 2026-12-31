import { useMemo } from "react";
import type { Property } from "@/contexts/PropertiesContext";
import { filterProperties, type PropertyFilterInput } from "@/lib/filterProperties.mjs";

export type PropertyFilters = PropertyFilterInput;

export const usePropertyFilters = (properties: Property[], filters: PropertyFilters): Property[] => {
  return useMemo(() => filterProperties(properties, filters), [properties, filters]);
};
