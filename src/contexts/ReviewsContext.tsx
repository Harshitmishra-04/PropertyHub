import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import type { Review } from "@/data/mockReviews";
import { apiGet, apiPost } from "@/lib/api";

type ApiReview = Review & { hasVotedHelpful?: boolean };
interface ReviewsContextType {
  reviews: Review[];
  loadingByProperty: Record<string, boolean>;
  errorByProperty: Record<string, string | null>;
  loadPropertyReviews: (propertyId: string, signal?: AbortSignal) => Promise<void>;
  getPropertyReviews: (propertyId: string) => Review[];
  addReview: (review: Omit<Review, "id" | "date" | "helpful">) => Promise<void>;
  getAverageRating: (propertyId: string) => number;
  markHelpful: (reviewId: string) => Promise<void>;
}

const ReviewsContext = createContext<ReviewsContextType | undefined>(undefined);

export const ReviewsProvider = ({ children }: { children: ReactNode }) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingByProperty, setLoading] = useState<Record<string, boolean>>({});
  const [errorByProperty, setErrors] = useState<Record<string, string | null>>({});
  const pending = useRef(new Set<string>());

  const loadPropertyReviews = useCallback(async (propertyId: string, signal?: AbortSignal) => {
    setLoading((current) => ({ ...current, [propertyId]: true }));
    try {
      const result = await apiGet<ApiReview[]>(`/properties/${propertyId}/reviews`, { signal });
      setReviews((current) => [...current.filter((review) => review.propertyId !== propertyId), ...result.map((review) => ({ ...review, userId: review.userId ?? "" }))]);
      setErrors((current) => ({ ...current, [propertyId]: null }));
    } catch (reason) {
      if (!(reason instanceof Error && reason.message === "Request cancelled")) setErrors((current) => ({ ...current, [propertyId]: reason instanceof Error ? reason.message : "Could not load reviews." }));
    } finally {
      if (!signal?.aborted) setLoading((current) => ({ ...current, [propertyId]: false }));
    }
  }, []);

  const getPropertyReviews = (propertyId: string) => reviews.filter((review) => review.propertyId === propertyId);

  const addReview = async (review: Omit<Review, "id" | "date" | "helpful">) => {
    if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) throw new Error("Rating must be between 1 and 5.");
    const comment = review.comment.trim();
    if (comment.length < 3 || comment.length > 1_000) throw new Error("Review must be 3 to 1,000 characters.");
    const key = `review:${review.propertyId}`;
    if (pending.current.has(key)) return;
    pending.current.add(key);
    try {
      const created = await apiPost<ApiReview>(`/properties/${review.propertyId}/reviews`, { rating: review.rating, comment });
      setReviews((current) => [...current.filter((item) => item.id !== created.id), { ...created, userId: created.userId ?? "" }]);
      setErrors((current) => ({ ...current, [review.propertyId]: null }));
    } catch (reason) {
      setErrors((current) => ({ ...current, [review.propertyId]: reason instanceof Error ? reason.message : "Could not submit review." }));
      throw reason;
    } finally {
      pending.current.delete(key);
    }
  };

  const getAverageRating = (propertyId: string) => {
    const list = getPropertyReviews(propertyId);
    if (!list.length) return 0;
    return Number((list.reduce((total, review) => total + review.rating, 0) / list.length).toFixed(1));
  };

  const markHelpful = async (reviewId: string) => {
    if (pending.current.has(reviewId)) return;
    pending.current.add(reviewId);
    try {
      const updated = await apiPost<ApiReview>(`/reviews/${reviewId}/helpful`, {});
      setReviews((current) => current.map((review) => review.id === reviewId ? { ...review, helpful: updated.helpful, hasVotedHelpful: true } : review));
    } finally {
      pending.current.delete(reviewId);
    }
  };

  return <ReviewsContext.Provider value={{ reviews, loadingByProperty, errorByProperty, loadPropertyReviews, getPropertyReviews, addReview, getAverageRating, markHelpful }}>{children}</ReviewsContext.Provider>;
};

export const useReviews = () => {
  const context = useContext(ReviewsContext);
  if (!context) throw new Error("useReviews must be used within ReviewsProvider");
  return context;
};
