const parseSearchPriceRange = (value) => {
  if (!value) return {};
  const plus = value.match(/^\s*(\d+(?:\.\d+)?)\+\s*$/);
  if (plus) return { minPrice: Number(plus[1]) * 100_000 };
  const bounded = value.match(/^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*$/);
  if (!bounded) return {};
  const lower = Number(bounded[1]) * 100_000;
  const upper = Number(bounded[2]) * 100_000;
  return lower <= upper ? { minPrice: lower, maxPrice: upper } : {};
};

export function filterProperties(properties, filters) {
  if (!Array.isArray(properties)) return [];
  const range = parseSearchPriceRange(filters.priceRange);
  const minPrice = Math.max(range.minPrice ?? -Infinity, filters.minPrice ?? -Infinity);
  const maxPrice = Math.min(range.maxPrice ?? Infinity, filters.maxPrice ?? Infinity);
  return properties.filter((property) => {
    if (!property) return false;
    const locationTerm = filters.location?.trim().toLocaleLowerCase();
    if (locationTerm && ![property.location, property.city, property.locality].some((part) => part?.toLocaleLowerCase().includes(locationTerm))) return false;
    if (filters.city?.trim() && !property.city?.toLocaleLowerCase().includes(filters.city.trim().toLocaleLowerCase())) return false;
    if (filters.locality?.trim() && !property.locality?.toLocaleLowerCase().includes(filters.locality.trim().toLocaleLowerCase())) return false;
    if (filters.propertyType && filters.propertyType !== "all" && property.propertyType?.toLocaleLowerCase() !== filters.propertyType.toLocaleLowerCase()) return false;
    if (filters.propertyTypes?.length && !filters.propertyTypes.some((type) => type.toLocaleLowerCase() === property.propertyType?.toLocaleLowerCase())) return false;
    if (filters.constructionStatus && property.constructionStatus !== filters.constructionStatus) return false;
    if (filters.furnished && property.furnished !== filters.furnished) return false;
    if (filters.bhk?.length && !filters.bhk.includes(property.bhk ?? property.bedrooms)) return false;
    if (Number.isFinite(minPrice) && property.price < minPrice) return false;
    if (Number.isFinite(maxPrice) && property.price > maxPrice) return false;
    if (filters.bedrooms?.length && !filters.bedrooms.includes(property.bedrooms)) return false;
    if (filters.amenities?.length && !filters.amenities.every((amenity) => property.amenities?.some((item) => item.toLocaleLowerCase().includes(amenity.toLocaleLowerCase())))) return false;
    return true;
  });
}
