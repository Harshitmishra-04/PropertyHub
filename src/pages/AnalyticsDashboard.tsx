import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";
import Navbar from "@/components/Navbar";
import BackButton from "@/components/BackButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Eye,
  Heart,
  TrendingUp,
  Users,
  DollarSign,
  MapPin,
  Star,
  Activity,
  Building2,
  MessageSquare,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState<{
    summary: { totalProperties: number; approvedProperties: number; pendingProperties: number; rejectedProperties: number; totalViews: number; totalEnquiries: number; totalLeads: number };
    propertyTypes: Array<{ type: string; count: number }>;
    topLocations: Array<{ location: string; count: number }>;
    pricesByType: Array<{ type: string; count: number; averagePrice: number }>;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void apiGet<NonNullable<typeof analytics>>("/admin/analytics", { signal: controller.signal })
      .then((result) => { setAnalytics(result); setError(null); })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load analytics."); });
    return () => controller.abort();
  }, []);
  const totalProperties = analytics?.summary.totalProperties ?? 0;
  const approvedProperties = analytics?.summary.approvedProperties ?? 0;
  const pendingProperties = analytics?.summary.pendingProperties ?? 0;
  const totalViews = analytics?.summary.totalViews ?? 0;
  const totalEnquiries = analytics?.summary.totalEnquiries ?? 0;
  const totalLeads = analytics?.summary.totalLeads ?? 0;
  const propertyTypes = analytics?.propertyTypes ?? [];
  const topLocations = analytics?.topLocations ?? [];

  const stats = [
    {
      title: "Total Views",
      value: totalViews.toLocaleString("en-IN"),
      change: "All properties",
      icon: Eye,
      trend: "up",
    },
    {
      title: "Total Enquiries",
      value: totalEnquiries.toLocaleString("en-IN"),
      change: "Property enquiries",
      icon: MessageSquare,
      trend: "up",
    },
    {
      title: "Total Leads",
      value: totalLeads.toLocaleString("en-IN"),
      change: "Buyer leads",
      icon: Users,
      trend: "up",
    },
    {
      title: "Properties",
      value: totalProperties.toString(),
      change: `${approvedProperties} approved`,
      icon: Building2,
      trend: "neutral",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <BackButton label="Back to Home" to="/" />
        <div className="mb-8">
          <h1 className="mb-2 text-3xl font-bold">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Performance insights and key metrics</p>
        </div>
        {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}

        <div className="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  {stat.change} {stat.trend === "up" && "from last month"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Property Status</CardTitle>
              <CardDescription>Overview of property listings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Total Properties</p>
                    <p className="text-xs text-muted-foreground">All listings</p>
                  </div>
                </div>
                <p className="text-2xl font-bold">{totalProperties}</p>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
                    <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Approved</p>
                    <p className="text-xs text-muted-foreground">Live properties</p>
                  </div>
                </div>
                <Badge variant="default">{approvedProperties}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900/20">
                    <Activity className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Pending</p>
                    <p className="text-xs text-muted-foreground">Awaiting approval</p>
                  </div>
                </div>
                <Badge variant="secondary">{pendingProperties}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Property Types</CardTitle>
              <CardDescription>Distribution by property type</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {propertyTypes.map(({ type, count }) => (
                <div key={type} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                      <DollarSign className="h-5 w-5" />
                    </div>
                    <p className="font-medium">{type}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${(count / totalProperties) * 100}%` }}
                      />
                    </div>
                    <p className="w-12 text-right font-semibold">{count}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Top Locations</CardTitle>
              <CardDescription>Most popular cities</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {topLocations.map(({ location, count }) => (
                <div key={location} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground" />
                    <p className="font-medium">{location}</p>
                  </div>
                  <Badge variant="secondary">{count} properties</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Revenue Insights</CardTitle>
              <CardDescription>Sales and rental performance</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Properties for Sale</p>
                  <p className="text-xs text-muted-foreground">
                    {(analytics?.pricesByType.find((row) => row.type === "sale")?.count ?? 0) > 0 ? (
                      <>Avg: ₹{(analytics?.pricesByType.find((row) => row.type === "sale")?.averagePrice ?? 0).toLocaleString("en-IN")}</>
                    ) : 'No properties'}
                  </p>
                </div>
                <p className="text-2xl font-bold">
                  {analytics?.pricesByType.find((row) => row.type === "sale")?.count ?? 0}
                </p>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Properties for Rent</p>
                  <p className="text-xs text-muted-foreground">
                    {(analytics?.pricesByType.find((row) => row.type === "rent")?.count ?? 0) > 0 ? (
                      <>Avg: ₹{(analytics?.pricesByType.find((row) => row.type === "rent")?.averagePrice ?? 0).toLocaleString("en-IN")}/mo</>
                    ) : 'No properties'}
                  </p>
                </div>
                <p className="text-2xl font-bold">
                  {analytics?.pricesByType.find((row) => row.type === "rent")?.count ?? 0}
                </p>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Properties for Leasing</p>
                  <p className="text-xs text-muted-foreground">
                    {(analytics?.pricesByType.find((row) => row.type === "leasing")?.count ?? 0) > 0 ? (
                      <>Avg: ₹{(analytics?.pricesByType.find((row) => row.type === "leasing")?.averagePrice ?? 0).toLocaleString("en-IN")}/mo</>
                    ) : 'No properties'}
                  </p>
                </div>
                <p className="text-2xl font-bold">
                  {analytics?.pricesByType.find((row) => row.type === "leasing")?.count ?? 0}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
