import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  Stack,
  Switch,
  Chip,
  Button,
  Input,
  FormControl,
  FormLabel,
  Table,
  IconButton,
  Tooltip,
  LinearProgress,
  Alert,
} from '@mui/joy';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import RemoveCircleOutlineRoundedIcon from '@mui/icons-material/RemoveCircleOutlineRounded';
import NetworkCheckRoundedIcon from '@mui/icons-material/NetworkCheckRounded';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface PoolToken {
  id: number;
  email: string;
  userId: number | null;
  isAutoDispatchPool: boolean;
  isPrimaryReplyEmail: boolean;
  dailySentCount: number;
  tokenStatus: string;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PoolStatus {
  totalTokens: number;
  activeTokens: number;
  invalidTokens: number;
  totalSentToday: number;
  totalCapacity: number;
  tokens: Array<{
    id: number;
    email: string;
    status: string;
    dailySentCount: number;
    lastError: string | null;
  }>;
  enablePoolRotation: boolean;
  poolDailyLimit: number;
  notifyOnTokenExpiry: boolean;
  bccArchiveEmail: string | null;
}

interface Props {
  organizationId: number;
}

export default function EmailRotationPool({ organizationId }: Props) {
  const { toast } = useToast();
  const [poolDailyLimit, setPoolDailyLimit] = useState(450);
  const [bccArchiveEmail, setBccArchiveEmail] = useState('');
  const [enablePoolRotation, setEnablePoolRotation] = useState(false);
  const [notifyOnTokenExpiry, setNotifyOnTokenExpiry] = useState(true);

  const { data: poolStatus, isLoading: statusLoading, refetch: refetchStatus } = useQuery<PoolStatus>({
    queryKey: ['/api/gmail/pool-status', organizationId],
    queryFn: async () => {
      const res = await fetch(`/api/gmail/pool-status?organizationId=${organizationId}`);
      return res.json();
    },
    refetchInterval: 30000,
  });

  const { data: tokensData, isLoading: tokensLoading, refetch: refetchTokens } = useQuery<{ tokens: PoolToken[] }>({
    queryKey: ['/api/gmail/tokens', organizationId],
    queryFn: async () => {
      const res = await fetch(`/api/gmail/tokens?organizationId=${organizationId}`);
      return res.json();
    },
  });

  useEffect(() => {
    if (poolStatus) {
      setPoolDailyLimit(poolStatus.poolDailyLimit);
      setBccArchiveEmail(poolStatus.bccArchiveEmail || '');
      setEnablePoolRotation(poolStatus.enablePoolRotation);
      setNotifyOnTokenExpiry(poolStatus.notifyOnTokenExpiry);
    }
  }, [poolStatus]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: any) => {
      const res = await apiRequest('PATCH', '/api/gmail/pool-settings', {
        organizationId,
        ...settings,
      });
      if (!res.ok) throw new Error('Failed to update settings');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Settings Updated', description: 'Pool settings saved successfully' });
      refetchStatus();
    },
    onError: (error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const updateTokenMutation = useMutation({
    mutationFn: async ({ tokenId, ...updates }: { tokenId: number; isAutoDispatchPool?: boolean; isPrimaryReplyEmail?: boolean }) => {
      const res = await apiRequest('PATCH', `/api/gmail/tokens/${tokenId}`, updates);
      if (!res.ok) throw new Error('Failed to update token');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Token Updated' });
      refetchTokens();
      refetchStatus();
    },
    onError: (error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const resetTokenMutation = useMutation({
    mutationFn: async (tokenId: number) => {
      const res = await apiRequest('POST', `/api/gmail/tokens/${tokenId}/reset`, {});
      if (!res.ok) throw new Error('Failed to reset token');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Token Reset', description: 'Token reactivated successfully' });
      refetchTokens();
      refetchStatus();
    },
    onError: (error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const deleteTokenMutation = useMutation({
    mutationFn: async (tokenId: number) => {
      const res = await apiRequest('DELETE', `/api/gmail/tokens/${tokenId}`, {});
      if (!res.ok) throw new Error('Failed to delete token');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Token Deleted', description: 'Gmail account removed from system' });
      refetchTokens();
      refetchStatus();
    },
    onError: (error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const testTokenMutation = useMutation({
    mutationFn: async (tokenId: number) => {
      const res = await apiRequest('POST', `/api/gmail/tokens/${tokenId}/test`, {});
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Connection test failed');
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Connection OK', description: 'Gmail token is working correctly' });
      refetchTokens();
      refetchStatus();
    },
    onError: (error) => {
      toast({ title: 'Connection Failed', description: error.message, variant: 'destructive' });
      refetchTokens();
    },
  });

  const tokens = tokensData?.tokens || [];
  const poolTokens = tokens.filter(t => t.isAutoDispatchPool);
  const dispatcherTokens = tokens.filter(t => !t.isAutoDispatchPool);

  const handleAddGmailToPool = () => {
    const authUrl = `/api/gmail/auth?organizationId=${organizationId}&addToPool=true`;
    const popup = window.open(
      authUrl,
      'Gmail OAuth',
      'width=600,height=700,left=200,top=100'
    );

    const checkPopup = setInterval(() => {
      if (popup?.closed) {
        clearInterval(checkPopup);
        setTimeout(() => {
          refetchTokens();
          refetchStatus();
          toast({
            title: 'Gmail Added',
            description: 'New Gmail account has been added to the rotation pool',
          });
        }, 1000);
      }
    }, 500);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'invalid': return 'danger';
      case 'expired': return 'warning';
      default: return 'neutral';
    }
  };

  const getUsagePercent = (count: number, limit: number) => Math.min((count / limit) * 100, 100);

  if (statusLoading || tokensLoading) {
    return <LinearProgress />;
  }

  return (
    <Card variant="outlined" sx={{ p: 3 }} data-testid="card-email-pool">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography level="title-lg" startDecorator={<SendRoundedIcon />}>
              Email Rotation Pool
            </Typography>
            <Typography level="body-sm" sx={{ color: 'text.secondary', mt: 0.5 }}>
              Scale auto-dispatch beyond Gmail's 500/day limit using multiple accounts
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              variant="solid"
              color="primary"
              startDecorator={<AddRoundedIcon />}
              onClick={handleAddGmailToPool}
              data-testid="button-add-gmail-pool"
            >
              Add Gmail to Pool
            </Button>
            <IconButton
              variant="outlined"
              onClick={() => { refetchStatus(); refetchTokens(); }}
              data-testid="button-refresh-pool"
            >
              <RefreshRoundedIcon />
            </IconButton>
          </Stack>
        </Box>

        {poolStatus && poolStatus.totalTokens > 0 && (
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Card variant="soft" sx={{ flex: 1, minWidth: 120, p: 2 }}>
              <Typography level="body-xs" sx={{ color: 'text.secondary' }}>Total Capacity</Typography>
              <Typography level="h3">{poolStatus.totalCapacity}/day</Typography>
              <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                {poolStatus.activeTokens} active accounts x {poolStatus.poolDailyLimit}
              </Typography>
            </Card>
            <Card variant="soft" sx={{ flex: 1, minWidth: 120, p: 2 }}>
              <Typography level="body-xs" sx={{ color: 'text.secondary' }}>Sent Today</Typography>
              <Typography level="h3">{poolStatus.totalSentToday}</Typography>
              <LinearProgress 
                determinate 
                value={getUsagePercent(poolStatus.totalSentToday, poolStatus.totalCapacity)} 
                sx={{ mt: 1 }}
              />
            </Card>
            <Card variant="soft" sx={{ flex: 1, minWidth: 120, p: 2 }}>
              <Typography level="body-xs" sx={{ color: 'text.secondary' }}>Pool Status</Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                <Chip size="sm" color="success" variant="soft">{poolStatus.activeTokens} active</Chip>
                {poolStatus.invalidTokens > 0 && (
                  <Chip size="sm" color="danger" variant="soft">{poolStatus.invalidTokens} invalid</Chip>
                )}
              </Box>
            </Card>
          </Box>
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Switch
            checked={enablePoolRotation}
            onChange={(e) => {
              setEnablePoolRotation(e.target.checked);
              updateSettingsMutation.mutate({ enablePoolRotation: e.target.checked });
            }}
            data-testid="switch-enable-pool"
          />
          <Box>
            <Typography level="title-sm">Enable Pool Rotation</Typography>
            <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
              Auto-dispatch will rotate between pool accounts to stay under limits
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
          <FormControl sx={{ minWidth: 150 }}>
            <FormLabel>Daily Limit per Account</FormLabel>
            <Input
              type="number"
              value={poolDailyLimit}
              onChange={(e) => setPoolDailyLimit(parseInt(e.target.value) || 450)}
              onBlur={() => updateSettingsMutation.mutate({ poolDailyLimit })}
              data-testid="input-daily-limit"
            />
          </FormControl>
          <FormControl sx={{ flex: 1, minWidth: 200 }}>
            <FormLabel>BCC Archive Email (optional)</FormLabel>
            <Input
              type="email"
              value={bccArchiveEmail}
              onChange={(e) => setBccArchiveEmail(e.target.value)}
              onBlur={() => updateSettingsMutation.mutate({ bccArchiveEmail })}
              placeholder="archive@company.com"
              data-testid="input-bcc-email"
            />
          </FormControl>
        </Stack>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Switch
            checked={notifyOnTokenExpiry}
            onChange={(e) => {
              setNotifyOnTokenExpiry(e.target.checked);
              updateSettingsMutation.mutate({ notifyOnTokenExpiry: e.target.checked });
            }}
            data-testid="switch-notify-expiry"
          />
          <Box>
            <Typography level="title-sm">Notify on Token Expiry</Typography>
            <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
              Send alerts when pool tokens become invalid or exhausted
            </Typography>
          </Box>
        </Box>

        {tokens.length > 0 ? (
          <>
            <Typography level="title-md" sx={{ mt: 2 }}>Gmail Accounts</Typography>
            <Table size="sm" sx={{ '& th': { fontWeight: 600 } }}>
              <thead>
                <tr>
                  <th>Email</th>
                  <th style={{ width: 100 }}>In Pool</th>
                  <th style={{ width: 100 }}>Primary Reply</th>
                  <th style={{ width: 100 }}>Status</th>
                  <th style={{ width: 120 }}>Sent Today</th>
                  <th style={{ width: 120 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr key={token.id} data-testid={`row-token-${token.id}`}>
                    <td>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <EmailRoundedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography level="body-sm">{token.email}</Typography>
                      </Box>
                    </td>
                    <td>
                      <Switch
                        size="sm"
                        checked={token.isAutoDispatchPool}
                        onChange={(e) => updateTokenMutation.mutate({ tokenId: token.id, isAutoDispatchPool: e.target.checked })}
                        data-testid={`switch-pool-${token.id}`}
                      />
                    </td>
                    <td>
                      <Switch
                        size="sm"
                        checked={token.isPrimaryReplyEmail}
                        onChange={(e) => updateTokenMutation.mutate({ tokenId: token.id, isPrimaryReplyEmail: e.target.checked })}
                        data-testid={`switch-primary-${token.id}`}
                      />
                    </td>
                    <td>
                      <Chip
                        size="sm"
                        color={getStatusColor(token.tokenStatus)}
                        variant="soft"
                        startDecorator={
                          token.tokenStatus === 'active' ? <CheckCircleRoundedIcon /> :
                          token.tokenStatus === 'invalid' ? <ErrorRoundedIcon /> :
                          <WarningAmberRoundedIcon />
                        }
                      >
                        {token.tokenStatus}
                      </Chip>
                    </td>
                    <td>
                      {token.isAutoDispatchPool && (
                        <Box sx={{ minWidth: 80 }}>
                          <Typography level="body-xs">{token.dailySentCount} / {poolDailyLimit}</Typography>
                          <LinearProgress 
                            determinate 
                            value={getUsagePercent(token.dailySentCount, poolDailyLimit)}
                            color={token.dailySentCount >= poolDailyLimit ? 'warning' : 'primary'}
                            sx={{ mt: 0.5 }}
                          />
                        </Box>
                      )}
                    </td>
                    <td>
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Test connection">
                          <IconButton
                            size="sm"
                            variant="outlined"
                            color="primary"
                            onClick={() => testTokenMutation.mutate(token.id)}
                            loading={testTokenMutation.isPending}
                            data-testid={`button-test-${token.id}`}
                          >
                            <NetworkCheckRoundedIcon />
                          </IconButton>
                        </Tooltip>
                        {token.tokenStatus !== 'active' && (
                          <Tooltip title="Reset token status">
                            <IconButton
                              size="sm"
                              variant="outlined"
                              color="warning"
                              onClick={() => resetTokenMutation.mutate(token.id)}
                              data-testid={`button-reset-${token.id}`}
                            >
                              <RestartAltRoundedIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Delete token">
                          <IconButton
                            size="sm"
                            variant="outlined"
                            color="danger"
                            onClick={() => {
                              if (confirm(`Delete ${token.email} from the system?`)) {
                                deleteTokenMutation.mutate(token.id);
                              }
                            }}
                            data-testid={`button-delete-${token.id}`}
                          >
                            <DeleteRoundedIcon />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {tokens.some(t => t.lastError) && (
              <Alert color="warning" variant="soft">
                <Typography level="body-sm">
                  Some tokens have errors. Check logs and re-authorize if needed.
                </Typography>
              </Alert>
            )}
          </>
        ) : (
          <Alert color="neutral" variant="soft">
            <Typography level="body-sm">
              No Gmail accounts connected yet. Connect Gmail accounts above, then add them to the rotation pool.
            </Typography>
          </Alert>
        )}
      </Stack>
    </Card>
  );
}
