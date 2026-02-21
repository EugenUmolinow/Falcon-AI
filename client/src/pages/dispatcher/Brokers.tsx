import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Star, Search, Mail, Phone, Building2, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import BrokerNotesEditor from "@/components/features/BrokerNotesEditor";
import type { Broker } from "@shared/schema";

interface BrokersResponse {
  brokers: Broker[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface FavoriteBroker {
  id: number;
  organizationId: number | null;
  name: string;
  email: string | null;
  replyToEmail: string | null;
  phone: string | null;
  company: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function Brokers() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const { toast } = useToast();

  const { data: brokersData, isLoading } = useQuery<BrokersResponse>({
    queryKey: ["/api/brokers", search, page, pageSize],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      params.set('page', page.toString());
      params.set('limit', pageSize.toString());
      
      const url = `/api/brokers?${params.toString()}`;
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error(`Failed to fetch brokers: ${res.statusText}`);
      return res.json();
    },
  });

  const { data: favoriteBrokers = [] } = useQuery<FavoriteBroker[]>({
    queryKey: ["/api/favorite-brokers"],
  });

  const addFavoriteMutation = useMutation({
    mutationFn: async (brokerId: number) => {
      return await apiRequest("POST", "/api/favorite-brokers", { brokerId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorite-brokers"] });
      toast({
        title: "Broker added to favorites",
        variant: "default",
      });
    },
    onError: () => {
      toast({
        title: "Failed to add broker to favorites",
        variant: "destructive",
      });
    },
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: async (brokerId: number) => {
      return await apiRequest("DELETE", `/api/favorite-brokers/${brokerId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorite-brokers"] });
      toast({
        title: "Broker removed from favorites",
        variant: "default",
      });
    },
    onError: () => {
      toast({
        title: "Failed to remove broker from favorites",
        variant: "destructive",
      });
    },
  });

  const isFavorite = (brokerId: number) => {
    return favoriteBrokers.some((fav) => fav.id === brokerId);
  };

  const toggleFavorite = (brokerId: number) => {
    if (isFavorite(brokerId)) {
      removeFavoriteMutation.mutate(brokerId);
    } else {
      addFavoriteMutation.mutate(brokerId);
    }
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <div className="h-full flex flex-col p-6 gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Brokers</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage and organize your broker contacts
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            data-testid="input-broker-search"
            placeholder="Search by name, email, or company..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading brokers...</div>
        </div>
      ) : brokersData && brokersData.brokers.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {brokersData.brokers.map((broker) => (
              <Card
                key={broker.id}
                data-testid={`card-broker-${broker.id}`}
                className="hover-elevate active-elevate-2 transition-all"
              >
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base truncate">
                      {broker.name}
                    </h3>
                    {broker.company && (
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                        <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="truncate">{broker.company}</span>
                      </div>
                    )}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    data-testid={`button-favorite-${broker.id}`}
                    onClick={() => toggleFavorite(broker.id)}
                    disabled={
                      addFavoriteMutation.isPending ||
                      removeFavoriteMutation.isPending
                    }
                    className="flex-shrink-0 ml-2"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        isFavorite(broker.id)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted-foreground"
                      }`}
                    />
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2">
                  {broker.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <a
                        href={`mailto:${broker.email}`}
                        className="text-primary hover:underline truncate"
                      >
                        {broker.email}
                      </a>
                    </div>
                  )}
                  {broker.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <a
                        href={`tel:${broker.phone}`}
                        className="text-primary hover:underline"
                      >
                        {broker.phone}
                      </a>
                    </div>
                  )}
                  <BrokerNotesEditor
                    brokerId={broker.id}
                    initialNotes={broker.notes}
                    brokerName={broker.name}
                  />
                </CardContent>
              </Card>
            ))}
          </div>

          {brokersData.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                Showing {(page - 1) * pageSize + 1} to{" "}
                {Math.min(page * pageSize, brokersData.total)} of{" "}
                {brokersData.total} brokers
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="button-prev-page"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <div className="text-sm font-medium">
                  Page {page} of {brokersData.totalPages}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="button-next-page"
                  onClick={() => setPage((p) => Math.min(brokersData.totalPages, p + 1))}
                  disabled={page === brokersData.totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No brokers found</h3>
            <p className="text-sm text-muted-foreground text-center">
              {search
                ? "Try adjusting your search criteria"
                : "Start by creating freight offers to populate your broker list"}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
