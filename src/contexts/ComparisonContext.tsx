import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react";
import { useAuth } from './AuthContext';
import { toast } from "sonner";
import { getGuestComparisons, setGuestComparisons } from "@/lib/localDb";
import { apiGet, apiPost, apiDelete } from "@/lib/api";

interface ComparisonContextType {
  comparisonList: string[];
  loading: boolean;
  error: string | null;
  addToComparison: (propertyId: string) => Promise<void>;
  removeFromComparison: (propertyId: string) => Promise<void>;
  isInComparison: (propertyId: string) => boolean;
  clearComparison: () => Promise<void>;
}

const ComparisonContext = createContext<ComparisonContextType | undefined>(undefined);

const MAX_COMPARISON = 4;

export const ComparisonProvider = ({ children }: { children: ReactNode }) => {
  const [comparisonList, setComparisonList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);
  const previousUserId = useRef<string | null>(null);
  const { user } = useAuth();

  const fetchComparison = useCallback(async (signal?: AbortSignal) => {
    const nextUserId = user?.id ?? null;
    if (previousUserId.current !== nextUserId) {
      previousUserId.current = nextUserId;
      setComparisonList([]);
    }
    setLoading(true);
    setError(null);
    if (!user) {
      setComparisonList(getGuestComparisons().slice(0, MAX_COMPARISON));
      setLoading(false);
      return;
    }
    try {
      const apiItems = await apiGet<{ propertyId: string }[]>("/comparisons", { signal });
      setComparisonList(apiItems.map((item) => item.propertyId).slice(0, MAX_COMPARISON));
    } catch (reason) {
      if (!(reason instanceof Error && reason.message === "Request cancelled")) setError(reason instanceof Error ? reason.message : "Could not load comparison list.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchComparison(controller.signal);
    return () => controller.abort();
  }, [user, fetchComparison]);

  const addToComparison = async (propertyId: string) => {
    if (comparisonList.includes(propertyId)) {
      toast.info("Property already in comparison list");
      return;
    }

    if (comparisonList.length >= MAX_COMPARISON) {
      toast.error(`You can compare up to ${MAX_COMPARISON} properties at once`);
      return;
    }
    if (!user) {
      // For guest users, use localStorage
      const current = getGuestComparisons();
      if (current.includes(propertyId)) return;
      if (current.length >= MAX_COMPARISON) return;
      const updated = [...current, propertyId];
      setGuestComparisons(updated);
      setComparisonList(updated);
      toast.success("Added to comparison");
      return;
    }
    if (pending.current) return;
    pending.current = true;

    try {
      // Input validation
      if (!propertyId || !propertyId.trim()) {
        throw new Error('Invalid property ID');
      }
      try {
        await apiPost("/comparisons", { propertyId });
        setComparisonList(prev => {
          if (prev.includes(propertyId)) return prev;
          const next = [...prev, propertyId].slice(0, MAX_COMPARISON);
          return next;
        });
        toast.success("Added to comparison");
        return;
      } catch (apiError) {
        setError(apiError instanceof Error ? apiError.message : "Could not save comparison.");
        toast.error(apiError instanceof Error ? apiError.message : "Could not save comparison.");
        return;
      }
    } catch (error) {
      console.error('Error adding to comparison:', error);
      toast.error('Failed to add to comparison');
    } finally {
      pending.current = false;
    }
  };

  const removeFromComparison = async (propertyId: string) => {
    if (!user) {
      const updated = getGuestComparisons().filter((id) => id !== propertyId);
      setGuestComparisons(updated);
      setComparisonList(updated);
      toast.success("Removed from comparison");
      return;
    }

    if (pending.current) return;
    pending.current = true;
    try {
      try {
        await apiDelete(`/comparisons/${propertyId}`);
        setComparisonList(prev => prev.filter(id => id !== propertyId));
        toast.success("Removed from comparison");
        return;
      } catch (apiError) {
        setError(apiError instanceof Error ? apiError.message : "Could not remove comparison.");
        toast.error(apiError instanceof Error ? apiError.message : "Could not remove comparison.");
        return;
      }
    } catch (error) {
      console.error('Error removing from comparison:', error);
      toast.error('Failed to remove from comparison');
    } finally {
      pending.current = false;
    }
  };

  const isInComparison = (propertyId: string) => {
    return comparisonList.includes(propertyId);
  };

  const clearComparison = async () => {
    if (!user) {
      setGuestComparisons([]);
      setComparisonList([]);
      toast.success("Comparison list cleared");
      return;
    }

    if (pending.current) return;
    pending.current = true;
    try {
      await apiDelete("/comparisons");
      setComparisonList([]);
      toast.success("Comparison list cleared");
    } catch (error) {
      console.error('Error clearing comparison:', error);
      setError(error instanceof Error ? error.message : "Could not clear comparison list.");
      toast.error('Failed to clear comparison');
    } finally {
      pending.current = false;
    }
  };

  return (
    <ComparisonContext.Provider
      value={{
        comparisonList,
        loading,
        error,
        addToComparison,
        removeFromComparison,
        isInComparison,
        clearComparison,
      }}
    >
      {children}
    </ComparisonContext.Provider>
  );
};

export const useComparison = () => {
  const context = useContext(ComparisonContext);
  if (!context) {
    throw new Error("useComparison must be used within ComparisonProvider");
  }
  return context;
};
