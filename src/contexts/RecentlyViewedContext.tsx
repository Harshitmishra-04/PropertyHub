import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { apiGet, apiPost } from "@/lib/api";
import { getGuestRecentlyViewed, setGuestRecentlyViewed } from "@/lib/localDb";

interface RecentlyViewedContextType {
  recentlyViewed: string[];
  loading: boolean;
  error: string | null;
  addToRecentlyViewed: (propertyId: string) => Promise<void>;
}

const RecentlyViewedContext = createContext<RecentlyViewedContextType | undefined>(undefined);

export const RecentlyViewedProvider = ({ children }: { children: ReactNode }) => {
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const previousUserId = useRef<string | null>(null);
  const { user } = useAuth();

  const fetchRecent = useCallback(async (signal?: AbortSignal) => {
    const nextUserId = user?.id ?? null;
    if (previousUserId.current !== nextUserId) {
      previousUserId.current = nextUserId;
      setRecentlyViewed([]);
    }
    setLoading(true);
    try {
      if (!user) {
        setRecentlyViewed(getGuestRecentlyViewed().slice(0, 10));
        setError(null);
        return;
      }
      const rows = await apiGet<{ propertyId: string }[]>("/recently-viewed", { signal });
      setRecentlyViewed(rows.map((row) => row.propertyId));
      setError(null);
    } catch (reason) {
      if (!(reason instanceof Error && reason.message === "Request cancelled")) setError(reason instanceof Error ? reason.message : "Could not load recently viewed properties.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchRecent(controller.signal);
    return () => controller.abort();
  }, [fetchRecent]);

  const addToRecentlyViewed = async (propertyId: string) => {
    if (!propertyId.trim()) return;
    try {
      if (user) {
        await apiPost("/recently-viewed", { propertyId });
      } else {
        const next = [propertyId, ...getGuestRecentlyViewed().filter((id) => id !== propertyId)].slice(0, 10);
        setGuestRecentlyViewed(next);
        setRecentlyViewed(next);
        return;
      }
      setRecentlyViewed((current) => [propertyId, ...current.filter((id) => id !== propertyId)].slice(0, 10));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not record recently viewed property.");
    }
  };

  return <RecentlyViewedContext.Provider value={{ recentlyViewed, loading, error, addToRecentlyViewed }}>{children}</RecentlyViewedContext.Provider>;
};

export const useRecentlyViewed = () => {
  const context = useContext(RecentlyViewedContext);
  if (!context) throw new Error("useRecentlyViewed must be used within RecentlyViewedProvider");
  return context;
};
