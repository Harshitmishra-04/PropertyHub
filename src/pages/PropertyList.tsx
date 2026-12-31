import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BackButton from "@/components/BackButton";
import SearchBar, { type SearchFilters } from "@/components/SearchBar";
import PropertyCard from "@/components/PropertyCard";
import FilterSidebar from "@/components/FilterSidebar";
import { mapApiPropertyToProperty, type Property } from "@/contexts/PropertiesContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LayoutGrid, List, Map } from "lucide-react";
import type { PropertyFilters } from "@/hooks/usePropertyFilters";
import { apiGet } from "@/lib/api";
import AIChatAssistant from "@/components/AIChatAssistant";
import PropertyMapView from "@/components/PropertyMapView";

interface Pagination { page: number; limit: number; total: number; totalPages: number; hasNextPage: boolean; hasPreviousPage: boolean }
interface PropertyPage { data: unknown[]; pagination: Pagination }

function searchRange(value: string | undefined): { minPrice?: number; maxPrice?: number } {
  if (!value) return {};
  const plus = value.match(/^\s*(\d+(?:\.\d+)?)\+\s*$/);
  if (plus) return { minPrice: Number(plus[1]) * 100_000 };
  const range = value.match(/^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*$/);
  if (!range) return {};
  return { minPrice: Number(range[1]) * 100_000, maxPrice: Number(range[2]) * 100_000 };
}

const PropertyList = () => {
  const { type } = useParams<{ type: string }>();
  const location = useLocation();
  const [viewMode, setViewMode] = useState<"grid" | "list" | "map">("grid");
  const [searchFilters, setSearchFilters] = useState<SearchFilters | null>(null);
  const [sidebarFilters, setSidebarFilters] = useState<PropertyFilters>({});
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");
  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const previousType = useRef(type);

  useEffect(() => {
    const state = location.state as { searchFilters?: SearchFilters } | null;
    if (state?.searchFilters) {
      setSearchFilters(state.searchFilters);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const filters = useMemo(() => ({
    ...sidebarFilters,
    ...(searchFilters ? { location: searchFilters.location, propertyType: searchFilters.propertyType, priceRange: searchFilters.priceRange } : {}),
  }), [sidebarFilters, searchFilters]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "20", summary: "true", type: type === "rent" || type === "leasing" ? type : "sale", sort });
    const range = searchRange(filters.priceRange);
    if (filters.location?.trim()) params.set("q", filters.location.trim());
    const propertyType = filters.propertyType && filters.propertyType !== "all" ? filters.propertyType : undefined;
    if (propertyType) params.set("propertyType", propertyType[0].toUpperCase() + propertyType.slice(1).toLowerCase());
    if (filters.propertyTypes?.length) params.set("propertyTypes", filters.propertyTypes.join(","));
    if (filters.city) params.set("city", filters.city);
    if (filters.locality) params.set("locality", filters.locality);
    const minPrice = Math.max(filters.minPrice ?? 0, range.minPrice ?? 0);
    const maxPrice = Math.min(filters.maxPrice ?? Number.MAX_SAFE_INTEGER, range.maxPrice ?? Number.MAX_SAFE_INTEGER);
    if (Number.isFinite(minPrice) && (filters.minPrice !== undefined || range.minPrice !== undefined)) params.set("minPrice", String(minPrice));
    if (Number.isFinite(maxPrice) && maxPrice !== Number.MAX_SAFE_INTEGER && (filters.maxPrice !== undefined || range.maxPrice !== undefined)) params.set("maxPrice", String(maxPrice));
    if (filters.bhk?.length) params.set("bhk", filters.bhk.join(","));
    if (filters.amenities?.length) params.set("amenities", filters.amenities.join(","));
    if (filters.constructionStatus) params.set("constructionStatus", filters.constructionStatus);
    if (filters.furnished) params.set("furnished", filters.furnished);
    return params.toString();
  }, [filters, page, sort, type]);

  const hasConflictingPriceRange = useMemo(() => {
    const range = searchRange(filters.priceRange);
    return Math.max(filters.minPrice ?? 0, range.minPrice ?? 0) > Math.min(filters.maxPrice ?? Number.MAX_SAFE_INTEGER, range.maxPrice ?? Number.MAX_SAFE_INTEGER);
  }, [filters]);

  useEffect(() => {
    if (previousType.current !== type && page !== 1) {
      previousType.current = type;
      setPage(1);
      return;
    }
    previousType.current = type;
    if (hasConflictingPriceRange) {
      setProperties([]);
      setPagination({ page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
      setLoading(false);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    void apiGet<PropertyPage>(`/properties?${queryString}`, { signal: controller.signal }).then((result) => {
      setProperties(result.data.map(mapApiPropertyToProperty));
      setPagination(result.pagination);
    }).catch((requestError: unknown) => {
      if (requestError instanceof Error && requestError.message === "Request cancelled") return;
      setError(requestError instanceof Error ? requestError.message : "Could not load properties.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [queryString, hasConflictingPriceRange, page, type]);

  const applySearch = useCallback((value: SearchFilters) => { setSearchFilters(value); setPage(1); }, []);
  const applySidebar = useCallback((value: PropertyFilters) => { setSidebarFilters(value); setPage(1); }, []);
  const clearFilters = () => { setSearchFilters(null); setSidebarFilters({}); setPage(1); };

  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "smooth" }); }, [searchFilters, sidebarFilters, viewMode, page]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="border-b bg-muted/30 py-6"><div className="container mx-auto px-4">
        <BackButton label="Back to Home" to="/" className="mb-4" />
        <h1 className="mb-4 text-3xl font-bold">Properties for {type === "rent" ? "Rent" : type === "leasing" ? "Leasing" : "Sale"}</h1>
        <SearchBar variant="compact" onSearch={applySearch} />
      </div></div>
      <div className="container mx-auto px-4 py-8"><div className="flex flex-col gap-8 lg:flex-row">
        <aside className="w-full lg:w-64"><FilterSidebar onFilterChange={applySidebar} /></aside>
        <main className="flex-1">
          {error && <p role="alert" className="mb-4 rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground">{pagination.total} properties found</p>
            <div className="flex gap-2">
              <Select value={sort} onValueChange={(value) => { setSort(value); setPage(1); }}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>
                <SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem><SelectItem value="priceAsc">Price: low to high</SelectItem><SelectItem value="priceDesc">Price: high to low</SelectItem><SelectItem value="areaAsc">Area: low to high</SelectItem><SelectItem value="areaDesc">Area: high to low</SelectItem>
              </SelectContent></Select>
              <Button variant={viewMode === "grid" ? "default" : "outline"} size="icon" aria-label="Grid view" onClick={() => setViewMode("grid")}><LayoutGrid className="h-4 w-4" /></Button>
              <Button variant={viewMode === "list" ? "default" : "outline"} size="icon" aria-label="List view" onClick={() => setViewMode("list")}><List className="h-4 w-4" /></Button>
              <Button variant={viewMode === "map" ? "default" : "outline"} size="icon" aria-label="Map view" onClick={() => setViewMode("map")}><Map className="h-4 w-4" /></Button>
            </div>
          </div>
          {loading ? <p className="py-12 text-center text-muted-foreground">Loading properties...</p> : properties.length === 0 ? <div className="py-12 text-center"><p className="text-muted-foreground">No properties found matching your criteria.</p><Button variant="outline" className="mt-4" onClick={clearFilters}>Clear Filters</Button></div> : viewMode === "map" ? <PropertyMapView properties={properties} /> : <div className={`grid gap-6 ${viewMode === "grid" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>{properties.map((property) => <PropertyCard key={property.id} property={property} />)}</div>}
          {!loading && pagination.totalPages > 1 && <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Property pages"><Button variant="outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((current) => current - 1)}>Previous</Button><span className="text-sm text-muted-foreground">Page {pagination.page} of {pagination.totalPages}</span><Button variant="outline" disabled={!pagination.hasNextPage} onClick={() => setPage((current) => current + 1)}>Next</Button></nav>}
        </main>
      </div></div>
      <AIChatAssistant />
    </div>
  );
};

export default PropertyList;
