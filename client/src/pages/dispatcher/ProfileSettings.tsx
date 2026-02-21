import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Star, Mail, Building2, X, CheckCircle, XCircle, Loader2, Monitor, Sun, Moon, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/contexts/ThemeProvider";
import type { Broker } from "@shared/schema";

type GmailConnectionStatus = 'connected' | 'expired' | 'not_connected';

interface GmailStatusData {
  connected: boolean;
  status: GmailConnectionStatus;
  hasToken: boolean;
  isValid: boolean;
  email: string | null;
  message: string;
  authUrl: string | null;
}

interface UserData {
  user: {
    id: number;
    username: string;
    email: string;
    emailSignature?: string | null;
    organizationId: number | null;
  };
}

export default function ProfileSettings() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [emailSignature, setEmailSignature] = useState("");
  const [gmailStatus, setGmailStatus] = useState<GmailStatusData | null>(null);
  const [gmailLoading, setGmailLoading] = useState(false);

  const { data: currentUser } = useQuery<UserData>({
    queryKey: ["/api/auth/me"],
  });

  const { data: favoriteBrokers = [] } = useQuery<Broker[]>({
    queryKey: ["/api/favorite-brokers"],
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

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { emailSignature: string }) => {
      return await apiRequest("PATCH", "/api/users/profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "Profile updated successfully",
        variant: "default",
      });
    },
    onError: () => {
      toast({
        title: "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const handleSaveSignature = () => {
    updateProfileMutation.mutate({ emailSignature });
  };

  useEffect(() => {
    if (currentUser?.user?.emailSignature && emailSignature === "") {
      setEmailSignature(currentUser.user.emailSignature);
    }
  }, [currentUser]);

  // Check Gmail status on mount
  useEffect(() => {
    if (currentUser?.user?.organizationId) {
      checkGmailStatus();
    }
  }, [currentUser?.user?.organizationId]);

  const checkGmailStatus = async () => {
    const organizationId = currentUser?.user?.organizationId;
    if (!organizationId) return;
    
    setGmailLoading(true);
    try {
      const response = await fetch(`/api/gmail/connection-status?organizationId=${organizationId}`);
      const data: GmailStatusData = await response.json();
      setGmailStatus(data);
    } catch (error) {
      console.error('Failed to check Gmail status:', error);
      setGmailStatus(null);
    } finally {
      setGmailLoading(false);
    }
  };

  const handleConnectGmail = () => {
    const organizationId = currentUser?.user?.organizationId;
    if (organizationId) {
      window.location.href = `/api/gmail/auth?organizationId=${organizationId}`;
    }
  };

  const themeOptions = [
    { value: 'light' as const, label: 'Light', icon: Sun, description: 'Always use light theme' },
    { value: 'dark' as const, label: 'Dark', icon: Moon, description: 'Always use dark theme' },
    { value: 'system' as const, label: 'System', icon: Monitor, description: 'Follow system preference' },
  ];

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Profile Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your personal preferences and favorite brokers
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sun className="h-5 w-5" />
              Theme
            </CardTitle>
            <CardDescription>
              Choose your preferred theme. Changes sync across all tabs automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {themeOptions.map((option) => {
                const Icon = option.icon;
                const isSelected = theme === option.value;
                return (
                  <button
                    key={option.value}
                    data-testid={`button-theme-${option.value}`}
                    onClick={() => setTheme(option.value)}
                    className={`
                      p-4 rounded-md border-2 transition-all text-left
                      ${isSelected 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border bg-card hover-elevate'
                      }
                    `}
                  >
                    <div className="flex items-start gap-3">
                      <Icon className={`h-5 w-5 mt-0.5 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                      <div className="flex-1 min-w-0">
                        <div className={`font-medium ${isSelected ? 'text-primary' : ''}`}>
                          {option.label}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {option.description}
                        </div>
                      </div>
                      {isSelected && (
                        <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5" />
              Favorite Brokers
            </CardTitle>
            <CardDescription>
              Brokers you've marked as favorites will appear at the top of
              broker selectors for quick access
            </CardDescription>
          </CardHeader>
          <CardContent>
            {favoriteBrokers.length > 0 ? (
              <div className="space-y-2">
                {favoriteBrokers.map((broker) => (
                  <div
                    key={broker.id}
                    data-testid={`favorite-broker-${broker.id}`}
                    className="flex items-center justify-between p-3 rounded-md border bg-card hover-elevate"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">{broker.name}</div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                        {broker.company && (
                          <div className="flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5" />
                            <span className="truncate">{broker.company}</span>
                          </div>
                        )}
                        {broker.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5" />
                            <span className="truncate">{broker.email}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      data-testid={`button-remove-favorite-${broker.id}`}
                      onClick={() => removeFavoriteMutation.mutate(broker.id)}
                      disabled={removeFavoriteMutation.isPending}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Star className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No favorite brokers yet</p>
                <p className="text-sm mt-1">
                  Go to the Brokers page to add your favorites
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Gmail Integration
            </CardTitle>
            <CardDescription>
              Connect your Gmail account to automatically parse freight emails and send bids
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-md border bg-card">
              <div className="flex items-center gap-3">
                {gmailLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                ) : gmailStatus?.status === 'connected' ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : gmailStatus?.status === 'expired' ? (
                  <AlertTriangle className="h-5 w-5 text-orange-500" />
                ) : (
                  <XCircle className="h-5 w-5 text-muted-foreground" />
                )}
                <div>
                  <div className="font-medium">
                    {gmailLoading
                      ? "Checking connection..."
                      : gmailStatus?.status === 'connected'
                      ? "Gmail Connected"
                      : gmailStatus?.status === 'expired'
                      ? "Gmail Token Expired"
                      : "Gmail Not Connected"}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {gmailStatus?.status === 'connected'
                      ? `Your Gmail account is connected and active${gmailStatus.email ? ` (${gmailStatus.email})` : ''}`
                      : gmailStatus?.status === 'expired'
                      ? "Token has expired. Please re-authorize to restore email functionality."
                      : "Connect Gmail to enable automatic email parsing"}
                  </div>
                </div>
              </div>
              {!gmailLoading && (
                <Button
                  data-testid="button-connect-gmail"
                  onClick={handleConnectGmail}
                  variant={gmailStatus?.status === 'expired' ? "destructive" : gmailStatus?.status === 'connected' ? "outline" : "default"}
                  disabled={gmailLoading}
                >
                  {gmailStatus?.status === 'expired' ? "Re-authorize" : gmailStatus?.status === 'connected' ? "Reconnect" : "Connect Gmail"}
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Gmail integration allows automatic parsing of freight offers from emails and sending bid responses directly from the system
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Signature
            </CardTitle>
            <CardDescription>
              Customize your email signature for bid emails sent to brokers
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email-signature">Signature</Label>
              <Textarea
                id="email-signature"
                data-testid="textarea-email-signature"
                placeholder="Best regards,&#10;Your Name&#10;Company Name&#10;Phone: (555) 123-4567"
                value={emailSignature}
                onChange={(e) => setEmailSignature(e.target.value)}
                rows={6}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-2">
                This signature will be automatically added to all bid emails
                you send
              </p>
            </div>
            <Button
              data-testid="button-save-signature"
              onClick={handleSaveSignature}
              disabled={updateProfileMutation.isPending}
            >
              {updateProfileMutation.isPending
                ? "Saving..."
                : "Save Signature"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
