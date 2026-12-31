export interface PropertyFilterInput {
  location?: string;
  city?: string;
  locality?: string;
  propertyType?: string;
  propertyTypes?: string[];
  priceRange?: string;
  bedrooms?: number[];
  amenities?: string[];
  minPrice?: number;
  maxPrice?: number;
  constructionStatus?: "ready" | "under-construction";
  furnished?: "furnished" | "semi-furnished" | "unfurnished";
  bhk?: number[];
}
export interface PropertyFilterRecord {
  price: number;
  location?: string;
  city?: string;
  locality?: string;
  propertyType?: string;
  bedrooms: number;
  bhk?: number;
  amenities?: string[];
  constructionStatus?: "ready" | "under-construction";
  furnished?: "furnished" | "semi-furnished" | "unfurnished";
}
export function filterProperties<T extends PropertyFilterRecord>(properties: T[], filters: PropertyFilterInput): T[];
