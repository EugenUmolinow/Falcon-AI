import { useState, useEffect } from 'react';
import { Box, Typography, Stack, Button, Card, Chip, Divider, Input, FormControl, FormLabel, Accordion, AccordionSummary, AccordionDetails } from '@mui/joy';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { apiRequest, queryClient } from '@/lib/queryClient';
import EmailRotationPool from '@/components/EmailRotationPool';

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

interface Organization {
  id: number;
  name: string;
  emailAddress: string;
  mcNumber?: string;
  gmailConnected?: boolean;
}

export default function OrganizationSettings() {
  const { toast } = useToast();

  // Get current user's organizationId for data isolation
  const { data: userData } = useQuery<{ user: { id: number; organizationId: number | null; role: string } }>({
    queryKey: ['/api/auth/me'],
  });

  const currentUserOrgId = userData?.user?.organizationId;
  const isSystemAdmin = userData?.user?.role === 'admin'; // Only system admins see all orgs

  // Fetch organizations
  const { data: orgsData, isLoading: orgsLoading } = useQuery({
    queryKey: ['/api/organizations'],
  });

  // Filter organizations: show only current user's organization (data isolation)
  const allOrganizations = (orgsData as { organizations?: Organization[] })?.organizations || [];
  const organizations = isSystemAdmin 
    ? allOrganizations 
    : allOrganizations.filter(org => org.id === currentUserOrgId);

  // Check Gmail connection status for each organization
  const [gmailStatuses, setGmailStatuses] = useState<Record<number, GmailStatusData>>({});
  const [checkingStatus, setCheckingStatus] = useState<Record<number, boolean>>({});
  
  // MC Number editing state
  const [mcNumbers, setMcNumbers] = useState<Record<number, string>>({});
  const [editingMc, setEditingMc] = useState<Record<number, boolean>>({});

  // Initialize MC Numbers when organizations load
  useEffect(() => {
    const initialMcNumbers: Record<number, string> = {};
    organizations.forEach((org) => {
      initialMcNumbers[org.id] = org.mcNumber || '';
    });
    setMcNumbers(initialMcNumbers);
  }, [organizations.length]);

  // Update organization mutation
  const updateOrgMutation = useMutation({
    mutationFn: async ({ orgId, mcNumber }: { orgId: number; mcNumber: string }) => {
      const res = await apiRequest('PATCH', `/api/organizations/${orgId}`, { mcNumber });
      if (!res.ok) throw new Error('Failed to update organization');
      return res.json();
    },
    onSuccess: (data, variables) => {
      toast({
        title: 'MC Number Updated',
        description: 'Organization MC Number has been saved successfully',
      });
      setEditingMc((prev) => ({ ...prev, [variables.orgId]: false }));
      queryClient.invalidateQueries({ queryKey: ['/api/organizations'] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update MC Number',
        variant: 'destructive',
      });
    },
  });

  const checkGmailStatus = async (orgId: number) => {
    setCheckingStatus((prev) => ({ ...prev, [orgId]: true }));
    try {
      const res = await fetch(`/api/gmail/connection-status?organizationId=${orgId}`);
      const data: GmailStatusData = await res.json();
      setGmailStatuses((prev) => ({ ...prev, [orgId]: data }));
    } catch (error) {
      console.error(`Failed to check Gmail status for org ${orgId}:`, error);
      setGmailStatuses((prev) => ({ 
        ...prev, 
        [orgId]: { 
          connected: false, 
          status: 'not_connected', 
          hasToken: false, 
          isValid: false, 
          email: null, 
          message: 'Failed to check status', 
          authUrl: `/api/gmail/auth?organizationId=${orgId}` 
        } 
      }));
    } finally {
      setCheckingStatus((prev) => ({ ...prev, [orgId]: false }));
    }
  };

  // Check Gmail status for all organizations on mount
  useEffect(() => {
    organizations.forEach((org) => {
      checkGmailStatus(org.id);
    });
  }, [organizations.length]);

  const handleConnectGmail = (orgId: number) => {
    // Open OAuth flow in popup window
    const authUrl = `/api/gmail/auth?organizationId=${orgId}`;
    const popup = window.open(
      authUrl,
      'Gmail OAuth',
      'width=600,height=700,left=200,top=100'
    );

    // Poll for popup close and refresh status
    const checkPopup = setInterval(() => {
      if (popup?.closed) {
        clearInterval(checkPopup);
        // Refresh Gmail status after popup closes
        setTimeout(() => {
          checkGmailStatus(orgId);
          toast({
            title: 'Gmail Connected',
            description: 'Gmail account has been successfully connected',
          });
        }, 1000);
      }
    }, 500);
  };

  if (orgsLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <LoadingSpinner />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Stack spacing={2} sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SettingsRoundedIcon sx={{ fontSize: 28 }} />
          <Typography level="h2">Organization Settings</Typography>
        </Box>
        <Typography level="body-md" sx={{ color: 'text.secondary' }}>
          Configure Gmail integration for each organization. Each organization can have its own Gmail account
          for sending and receiving broker communications.
        </Typography>
      </Stack>

      <Stack spacing={3}>
        {organizations.map((org) => {
          const statusData = gmailStatuses[org.id];
          const isChecking = checkingStatus[org.id];
          const status = statusData?.status || 'not_connected';

          return (
            <Card
              key={org.id}
              variant="outlined"
              sx={{
                p: 3,
                '&:hover': {
                  boxShadow: 'sm',
                },
              }}
              data-testid={`card-organization-${org.id}`}
            >
              <Stack spacing={2}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography level="h4" data-testid={`text-org-name-${org.id}`}>
                      {org.name}
                    </Typography>
                    <Typography level="body-sm" sx={{ color: 'text.secondary', mt: 0.5 }}>
                      Email: {org.emailAddress}
                    </Typography>
                  </Box>

                  {isChecking ? (
                    <Chip color="neutral" variant="soft" size="sm">
                      Checking...
                    </Chip>
                  ) : status === 'connected' ? (
                    <Chip
                      color="success"
                      variant="soft"
                      size="sm"
                      startDecorator={<CheckCircleRoundedIcon />}
                      data-testid={`chip-gmail-connected-${org.id}`}
                    >
                      Gmail Connected{statusData?.email ? ` (${statusData.email})` : ''}
                    </Chip>
                  ) : status === 'expired' ? (
                    <Chip
                      color="warning"
                      variant="soft"
                      size="sm"
                      startDecorator={<WarningAmberRoundedIcon />}
                      data-testid={`chip-gmail-expired-${org.id}`}
                    >
                      Token Expired
                    </Chip>
                  ) : (
                    <Chip
                      color="danger"
                      variant="soft"
                      size="sm"
                      startDecorator={<CancelRoundedIcon />}
                      data-testid={`chip-gmail-disconnected-${org.id}`}
                    >
                      Gmail Not Connected
                    </Chip>
                  )}
                </Box>

                <Divider />

                <Box>
                  <Typography level="title-sm" sx={{ mb: 1 }}>
                    <LocalShippingRoundedIcon sx={{ fontSize: 18, mr: 1, verticalAlign: 'middle' }} />
                    MC Number
                  </Typography>
                  <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 2 }}>
                    Motor Carrier (MC) Number will be automatically included in bid emails to brokers.
                  </Typography>

                  <Stack direction="row" spacing={1} alignItems="flex-start">
                    <FormControl sx={{ flex: 1 }}>
                      <Input
                        value={mcNumbers[org.id] || ''}
                        onChange={(e) => {
                          setMcNumbers((prev) => ({ ...prev, [org.id]: e.target.value }));
                          setEditingMc((prev) => ({ ...prev, [org.id]: true }));
                        }}
                        placeholder="Enter MC Number (e.g., 1400568)"
                        data-testid={`input-mc-number-${org.id}`}
                        disabled={updateOrgMutation.isPending}
                      />
                    </FormControl>
                    <Button
                      variant="solid"
                      color="primary"
                      startDecorator={<SaveRoundedIcon />}
                      onClick={() => updateOrgMutation.mutate({ orgId: org.id, mcNumber: mcNumbers[org.id] || '' })}
                      disabled={!editingMc[org.id] || updateOrgMutation.isPending}
                      loading={updateOrgMutation.isPending}
                      data-testid={`button-save-mc-${org.id}`}
                    >
                      Save
                    </Button>
                  </Stack>
                </Box>

                <Divider />

                <Box>
                  <Typography level="title-sm" sx={{ mb: 1 }}>
                    <EmailRoundedIcon sx={{ fontSize: 18, mr: 1, verticalAlign: 'middle' }} />
                    Gmail Integration
                  </Typography>
                  <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 2 }}>
                    {status === 'connected'
                      ? 'Gmail is connected and ready to send/receive broker emails.'
                      : status === 'expired'
                      ? 'Gmail token has expired. Please re-authorize to restore email functionality.'
                      : 'Connect a Gmail account to automatically send bid emails to brokers from this organization.'}
                  </Typography>

                  <Button
                    variant={status === 'connected' ? 'outlined' : 'solid'}
                    color={status === 'expired' ? 'warning' : status === 'connected' ? 'neutral' : 'primary'}
                    startDecorator={<EmailRoundedIcon />}
                    onClick={() => handleConnectGmail(org.id)}
                    data-testid={`button-connect-gmail-${org.id}`}
                  >
                    {status === 'expired' ? 'Re-authorize Gmail' : status === 'connected' ? 'Reconnect Gmail' : 'Connect Gmail'}
                  </Button>
                </Box>

                {(status === 'connected' || status === 'expired') && (
                  <>
                    <Divider />
                    <EmailRotationPool organizationId={org.id} />
                  </>
                )}
              </Stack>
            </Card>
          );
        })}

        {organizations.length === 0 && (
          <Card variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
            <Typography level="body-md" sx={{ color: 'text.secondary' }}>
              No organizations found. Please create an organization first.
            </Typography>
          </Card>
        )}
      </Stack>
    </Box>
  );
}
