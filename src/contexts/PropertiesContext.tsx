import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api";

export interface SellerInfo {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: "owner" | "broker" | "builder";
  company?: string;
  rating?: number;
  totalListings?: number;
}

export interface NeighborhoodInsights {
  schools?: string[];
  hospitals?: string[];
  shoppingMalls?: string[];
  connectivity?: string[];
  rating?: number;
}

export interface Property {
  id: string;
  sellerId?: string;
  title: string;
  price: number;
  location: string;
  city: string;
  locality: string;
  bedrooms: number;
  bathrooms: number;
  area: number;
  image: string;
  type: "sale" | "rent" | "leasing";
  propertyType: "Apartment" | "Villa" | "Plot" | "Commercial" | "House";
  description: string;
  amenities: string[];
  images: string[];
  coordinates: { lat: number; lng: number };
  approvalStatus: "pending" | "approved" | "rejected";
  constructionStatus: "ready" | "under-construction";
  floorPlan?: string;
  virtualTour?: string;
  sellerInfo: Partial<SellerInfo>;
  featured: boolean;
  listingPackage?: "free" | "featured" | "premium" | "banner";
  createdAt: string;
  updatedAt: string;
  views: number;
  enquiries: number;
  neighborhood?: NeighborhoodInsights;
  facing?: string;
  furnished?: "furnished" | "semi-furnished" | "unfurnished";
  parking?: number;
  floor?: number;
  totalFloors?: number;
  age?: number;
  bhk?: number;
}

interface PropertiesContextType {
  properties: Property[];
  totalProperties: number;
  propertiesTruncated: boolean;
  loading: boolean;
  error: string | null;
  addProperty: (property: Omit<Property, 'id' | 'approvalStatus' | 'createdAt' | 'updatedAt' | 'views' | 'enquiries'>) => Promise<void>;
  deleteProperty: (propertyId: string) => Promise<void>;
  updateProperty: (propertyId: string, updates: Partial<Property>) => Promise<void>;
  approveProperty: (propertyId: string) => Promise<void>;
  rejectProperty: (propertyId: string) => Promise<void>;
  incrementViews: (propertyId: string) => Promise<void>;
}

const PropertiesContext = createContext<PropertiesContextType | undefined>(undefined);

// Helper function to convert API property (Prisma) to app property
// eslint-disable-next-line react-refresh/only-export-components
export const mapApiPropertyToProperty = (value: unknown): Property => {
  const apiProp = typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
  const stringValue = (input: unknown, fallback = "") => typeof input === "string" ? input : fallback;
  const optionalNumber = (input: unknown) => input === null || input === undefined || input === "" ? undefined : Number.isFinite(Number(input)) ? Number(input) : undefined;
  const parseJsonRecord = (input: unknown): Record<string, unknown> => {
    if (typeof input === "string") {
      try { input = JSON.parse(input) as unknown; } catch { return {}; }
    }
    return typeof input === "object" && input !== null && !Array.isArray(input) ? input as Record<string, unknown> : {};
  };
  const parseJsonArray = (input: unknown): string[] => {
    if (typeof input === "string") {
      try { input = JSON.parse(input) as unknown; } catch { return []; }
    }
    return Array.isArray(input) ? input.filter((item): item is string => typeof item === "string") : [];
  };
  const image = stringValue(apiProp.image, "/placeholder.svg");
  const coordinateRecord = parseJsonRecord(apiProp.coordinates);
  const lat = optionalNumber(coordinateRecord.lat);
  const lng = optionalNumber(coordinateRecord.lng);
  const sellerInfo = parseJsonRecord(apiProp.sellerInfo) as Partial<SellerInfo>;
  const neighborhood = apiProp.neighborhood ? parseJsonRecord(apiProp.neighborhood) as NeighborhoodInsights : undefined;
  const type = apiProp.type === "rent" || apiProp.type === "leasing" ? apiProp.type : "sale";
  const propertyTypes = ["Apartment", "Villa", "Plot", "Commercial", "House"] as const;
  const propertyType = propertyTypes.find((item) => item === apiProp.propertyType) ?? "Apartment";
  const approvals = ["pending", "approved", "rejected"] as const;
  const approvalStatus = approvals.find((item) => item === apiProp.approvalStatus) ?? "pending";
  const constructionStatus = apiProp.constructionStatus === "under-construction" ? "under-construction" : "ready";
  const furnishing = ["furnished", "semi-furnished", "unfurnished"] as const;
  const images = parseJsonArray(apiProp.images);
  const createdAt = stringValue(apiProp.createdAt, new Date().toISOString());
  return {
    id: stringValue(apiProp.id), sellerId: stringValue(apiProp.sellerId) || undefined,
    title: stringValue(apiProp.title, "Untitled Property"), price: optionalNumber(apiProp.price) ?? 0,
    location: stringValue(apiProp.location), city: stringValue(apiProp.city), locality: stringValue(apiProp.locality),
    bedrooms: optionalNumber(apiProp.bedrooms) ?? 0, bathrooms: optionalNumber(apiProp.bathrooms) ?? 0,
    area: optionalNumber(apiProp.area) ?? 0, image, type, propertyType, description: stringValue(apiProp.description),
    amenities: parseJsonArray(apiProp.amenities), images: images.length ? images : [image],
    coordinates: { lat: lat ?? 0, lng: lng ?? 0 }, approvalStatus, constructionStatus,
    floorPlan: stringValue(apiProp.floorPlan) || undefined, virtualTour: stringValue(apiProp.virtualTour) || undefined,
    sellerInfo, featured: apiProp.featured === true,
    listingPackage: apiProp.listingPackage === "featured" || apiProp.listingPackage === "premium" || apiProp.listingPackage === "banner" ? apiProp.listingPackage : "free",
    createdAt, updatedAt: stringValue(apiProp.updatedAt, createdAt), views: optionalNumber(apiProp.views) ?? 0,
    enquiries: optionalNumber(apiProp.enquiries) ?? 0, neighborhood, facing: stringValue(apiProp.facing) || undefined,
    furnished: furnishing.find((item) => item === apiProp.furnished), parking: optionalNumber(apiProp.parking),
    floor: optionalNumber(apiProp.floor), totalFloors: optionalNumber(apiProp.totalFloors), age: optionalNumber(apiProp.age), bhk: optionalNumber(apiProp.bhk),
  };
};

export const PropertiesProvider = ({ children }: { children: ReactNode }) => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [totalProperties, setTotalProperties] = useState(0);
  const [propertiesTruncated, setPropertiesTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const activeRequests = useRef(new Set<string>());
  const previousUserId = useRef<string | null>(null);
  const { user } = useAuth();

  const fetchProperties = useCallback(async (signal?: AbortSignal) => {
    const nextUserId = user?.id ?? null;
    if (previousUserId.current !== nextUserId) {
      previousUserId.current = nextUserId;
      setProperties([]);
    }
    try {
      setLoading(true);
      const result = await apiGet<{ data: unknown[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>("/properties?limit=100", { signal });
      const mapped = result.data.map(mapApiPropertyToProperty);
      setProperties(mapped.filter((property) => property.approvalStatus === "approved" || user?.role === "admin" || property.sellerId === user?.id));
      setTotalProperties(result.pagination.total);
      setPropertiesTruncated(result.pagination.total > result.data.length);
      setError(null);
    } catch (error: unknown) {
      if (error instanceof Error && error.message === "Request cancelled") return;
      setError(error instanceof Error ? error.message : "Could not load properties.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchProperties(controller.signal);
    return () => controller.abort();
  }, [fetchProperties]);

  const addProperty = async (property: Omit<Property, 'id' | 'approvalStatus' | 'createdAt' | 'updatedAt' | 'views' | 'enquiries'>) => {
    try {
      // Input validation
      if (!property.title || !property.title.trim()) {
        throw new Error('Property title is required');
      }
      if (!property.price || property.price <= 0) {
        throw new Error('Valid price is required');
      }
      if (!property.location || !property.location.trim()) {
        throw new Error('Location is required');
      }

      if (!user) throw new Error("Please sign in before submitting a property.");
      const key = "create-property";
      if (activeRequests.current.has(key)) return;
      activeRequests.current.add(key);
      try {
        const { sellerInfo, featured: _featured, listingPackage: _listingPackage, ...editableFields } = property;
        const created = await apiPost<unknown>("/properties", {
          ...editableFields,
          sellerInfo: { phone: sellerInfo.phone, type: sellerInfo.type, company: sellerInfo.company },
        });
        const mapped = mapApiPropertyToProperty(created);
        setProperties((prev) => [mapped, ...prev]);
      } finally {
        activeRequests.current.delete(key);
      }
    } catch (error) {
      console.error('Error adding property:', error);
      throw error;
    }
  };

  const deleteProperty = async (propertyId: string) => {
    try {
      if (!user) throw new Error("Please sign in to delete a property.");
      await apiDelete(`/properties/${propertyId}`);
      setProperties((prev) => prev.filter((p) => p.id !== propertyId));
    } catch (error) {
      console.error("Error deleting property:", error);
      throw error;
    }
  };

  const updateProperty = async (propertyId: string, updates: Partial<Property>) => {
    try {
      if (!user) throw new Error("Please sign in to update a property.");
      const updatedApi = await apiPatch<unknown>(`/properties/${propertyId}`, updates);
      const mapped = mapApiPropertyToProperty(updatedApi);
      setProperties((prev) => prev.map((p) => (p.id === propertyId ? mapped : p)));
    } catch (error) {
      console.error('Error updating property:', error);
      throw error;
    }
  };

  const incrementViews = async (propertyId: string) => {
    try {
      await apiPost<void>(`/properties/${propertyId}/view`, {});
      setProperties((prev) => prev.map((property) => property.id === propertyId ? { ...property, views: property.views + 1 } : property));
    } catch (error) {
      console.error('Error incrementing views:', error);
    }
  };

  const approveProperty = async (propertyId: string) => {
    await apiPatch(`/admin/properties/${propertyId}/moderation`, { approvalStatus: "approved" });
    await fetchProperties();
  };

  const rejectProperty = async (propertyId: string) => {
    await apiPatch(`/admin/properties/${propertyId}/moderation`, { approvalStatus: "rejected" });
    await fetchProperties();
  };

  return (
    <PropertiesContext.Provider value={{
      properties: Array.isArray(properties) ? properties : [],
      totalProperties,
      propertiesTruncated,
      loading,
      error,
      addProperty,
      deleteProperty,
      updateProperty,
      approveProperty,
      rejectProperty,
      incrementViews,
    }}>
      {children}
    </PropertiesContext.Provider>
  );
};

export const useProperties = () => {
  const context = useContext(PropertiesContext);
  if (!context) {
    throw new Error('useProperties must be used within PropertiesProvider');
  }
  return context;
};
