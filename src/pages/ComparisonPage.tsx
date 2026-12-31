import { useEffect, useState } from "react";
import { useComparison } from "@/contexts/ComparisonContext";
import { mapApiPropertyToProperty, type Property } from "@/contexts/PropertiesContext";
import { apiGet } from "@/lib/api";
import Navbar from "@/components/Navbar";
import PropertyComparison from "@/components/PropertyComparison";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const ComparisonPage = () => {
  const { comparisonList, loading, error } = useComparison();
  const [propertiesToCompare, setPropertiesToCompare] = useState<Property[]>([]);
  const [propertiesLoading, setPropertiesLoading] = useState(false);
  const [propertiesError, setPropertiesError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    if (!comparisonList.length) { setPropertiesToCompare([]); setPropertiesLoading(false); return () => controller.abort(); }
    setPropertiesLoading(true);
    void apiGet<{ data: unknown[] }>(`/properties?ids=${encodeURIComponent(comparisonList.join(","))}&limit=${comparisonList.length}&summary=true`, { signal: controller.signal })
      .then((result) => { setPropertiesToCompare(result.data.map(mapApiPropertyToProperty)); setPropertiesError(null); })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setPropertiesError(reason instanceof Error ? reason.message : "Could not load comparison properties."); })
      .finally(() => { if (!controller.signal.aborted) setPropertiesLoading(false); });
    return () => controller.abort();
  }, [comparisonList]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button variant="ghost" asChild className="mb-4">
            <Link to="/buy">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Listings
            </Link>
          </Button>
        </div>
        {(error || propertiesError) && <p role="alert" className="mb-4 text-sm text-destructive">{error || propertiesError}</p>}
        {(loading || propertiesLoading) && <p className="mb-4 text-sm text-muted-foreground">Loading comparison…</p>}
        <PropertyComparison initialProperties={comparisonList} properties={propertiesToCompare} />
      </div>
    </div>
  );
};

export default ComparisonPage;
