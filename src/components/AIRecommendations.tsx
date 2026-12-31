import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import PropertyCard from "@/components/PropertyCard";
import { useProperties, type Property } from "@/contexts/PropertiesContext";
import { aiService } from "@/services/aiService";
import { getAiRecommendationErrorMessage } from "@/lib/aiErrorMessage.mjs";
import { Sparkles, RefreshCw } from "lucide-react";
import { toast } from "sonner";

type RecommendedProperty = Property & { aiReason: string; aiScore: number };

const AIRecommendations = () => {
  const { properties } = useProperties();
  const [recommendations, setRecommendations] = useState<RecommendedProperty[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const didAutoLoad = useRef(false);

  const loadRecommendations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!Array.isArray(properties) || properties.length === 0) {
        setLoading(false);
        return;
      }

      const userPrefs = {
        budget: 10000000,
        bedrooms: 3,
        propertyType: "Apartment",
      };

      const approvedProperties = properties.filter(p => p && p.approvalStatus === "approved");
      const aiRecommendations = await aiService.getPropertyRecommendations(
        userPrefs,
        approvedProperties
      );

      const recommendedProperties = aiRecommendations.flatMap((rec): RecommendedProperty[] => {
          const property = approvedProperties.find((p) => p.id === rec.propertyId);
          return property ? [{ ...property, aiReason: rec.reason, aiScore: rec.score }] : [];
        });

      setRecommendations(recommendedProperties);
    } catch (error) {
      const message = getAiRecommendationErrorMessage(error);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [properties]);

  useEffect(() => {
    if (!Array.isArray(properties) || properties.length === 0) return;
    if (didAutoLoad.current) return;
    didAutoLoad.current = true;
    void loadRecommendations();
  }, [properties, loadRecommendations]);

  if (recommendations.length === 0 && !loading && !error) {
    return null;
  }

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-primary" />
            <div>
              <h2 className="text-3xl font-bold">AI Recommended for You</h2>
              <p className="text-muted-foreground">
                Properties matched to your preferences using AI
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadRecommendations}
            disabled={loading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <div className="h-48 bg-muted" />
                <CardContent className="p-4 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">AI recommendations are unavailable: {error}</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {recommendations.map((property) => (
              <div key={property.id} className="relative">
                {property.aiReason && (
                  <Card className="mb-2 bg-primary/5 border-primary/20">
                    <CardContent className="p-3">
                      <p className="text-xs text-muted-foreground flex items-start gap-2">
                        <Sparkles className="h-3 w-3 mt-0.5 flex-shrink-0 text-primary" />
                        <span>{property.aiReason}</span>
                      </p>
                    </CardContent>
                  </Card>
                )}
                <PropertyCard property={property} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default AIRecommendations;
