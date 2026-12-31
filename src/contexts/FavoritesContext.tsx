import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { getGuestFavorites, setGuestFavorites } from "@/lib/localDb";
import { apiDelete, apiGet, apiPost } from "@/lib/api";

interface FavoritesContextType {
  favorites: string[];
  loading: boolean;
  error: string | null;
  addFavorite: (propertyId: string) => Promise<void>;
  removeFavorite: (propertyId: string) => Promise<void>;
  isFavorite: (propertyId: string) => boolean;
  toggleFavorite: (propertyId: string) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export const FavoritesProvider = ({ children }: { children: ReactNode }) => {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(new Set<string>());
  const previousUserId = useRef<string | null>(null);
  const { user } = useAuth();

  const fetchFavorites = useCallback(async (signal?: AbortSignal) => {
    const nextUserId = user?.id ?? null;
    if (previousUserId.current !== nextUserId) {
      previousUserId.current = nextUserId;
      setFavorites([]);
    }
    setLoading(true);
    setError(null);
    try {
      if (!user) {
        setFavorites(getGuestFavorites());
        return;
      }
      const result = await apiGet<{ propertyId: string }[]>("/favorites", { signal });
      setFavorites(result.map((favorite) => favorite.propertyId));
    } catch (reason) {
      if (!(reason instanceof Error && reason.message === "Request cancelled")) {
        setError(reason instanceof Error ? reason.message : "Could not load favorites.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchFavorites(controller.signal);
    return () => controller.abort();
  }, [fetchFavorites]);

  const addFavorite = async (propertyId: string) => {
    if (!propertyId.trim() || pending.current.has(propertyId)) return;
    if (favorites.includes(propertyId)) return;
    pending.current.add(propertyId);
    try {
      if (user) {
        await apiPost("/favorites", { propertyId });
        setFavorites((current) => current.includes(propertyId) ? current : [...current, propertyId]);
      } else {
        const current = getGuestFavorites();
        const next = current.includes(propertyId) ? current : [...current, propertyId];
        setGuestFavorites(next);
        setFavorites(next);
      }
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save favorite.");
      throw reason;
    } finally {
      pending.current.delete(propertyId);
    }
  };

  const removeFavorite = async (propertyId: string) => {
    if (pending.current.has(propertyId)) return;
    pending.current.add(propertyId);
    try {
      if (user) {
        await apiDelete(`/favorites/${propertyId}`);
        setFavorites((current) => current.filter((id) => id !== propertyId));
      } else {
        const next = getGuestFavorites().filter((id) => id !== propertyId);
        setGuestFavorites(next);
        setFavorites(next);
      }
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove favorite.");
      throw reason;
    } finally {
      pending.current.delete(propertyId);
    }
  };

  const isFavorite = (propertyId: string) => favorites.includes(propertyId);
  const toggleFavorite = async (propertyId: string) => {
    if (isFavorite(propertyId)) await removeFavorite(propertyId);
    else await addFavorite(propertyId);
  };

  return <FavoritesContext.Provider value={{ favorites, loading, error, addFavorite, removeFavorite, isFavorite, toggleFavorite }}>{children}</FavoritesContext.Provider>;
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used within FavoritesProvider");
  return context;
};
