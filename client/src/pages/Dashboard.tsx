import { Box, Typography, Grid, Stack, Table, Sheet, Chip } from '@mui/joy';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import { useQuery } from '@tanstack/react-query';
import MainCard from '@/components/common/MainCard';
import SubCard from '@/components/common/SubCard';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import OffersMap from '@/components/features/OffersMap';
import { Offer } from '@shared/schema';

interface DispatcherStats {
  userId: number;
  username: string;
  totalBids: number;
  wonBids: number;
  winRate: number;
  totalMargin: number;
}

interface OrganizationStats {
  totalBids: number;
  wonBids: number;
  totalMargin: number;
}

interface StatsResponse {
  dispatchers: DispatcherStats[];
  organization: OrganizationStats;
}

export default function Dashboard() {
  // Get current user role
  const { data: currentUserData } = useQuery<{ user: { id: number; role: string } }>({
    queryKey: ['/api/auth/me'],
  });

  const isAdmin = currentUserData?.user?.role === 'admin';

  const { 
    data: offersData, 
    isLoading: offersLoading,
  } = useQuery({
    queryKey: ['/api/offers'],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: '1',
        limit: '100',
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      const response = await fetch(`/api/offers?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch offers');
      return response.json();
    },
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const { 
    data: dispatcherData, 
    isLoading: dispatcherLoading,
  } = useQuery<StatsResponse>({
    queryKey: ['/api/stats/dispatcher-performance'],
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
    refetchOnWindowFocus: false,
    enabled: isAdmin,
  });

  const dispatchers = dispatcherData?.dispatchers || [];
  const orgStats = dispatcherData?.organization;

  const offers: Offer[] = offersData?.offers || [];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const orgStatCards = [
    {
      title: 'Total Bids',
      value: orgStats?.totalBids?.toString() || '0',
      icon: GavelRoundedIcon,
      color: 'primary' as const,
    },
    {
      title: 'Won Bids',
      value: orgStats?.wonBids?.toString() || '0',
      icon: CheckCircleRoundedIcon,
      color: 'success' as const,
    },
    {
      title: 'Total Margin',
      value: formatCurrency(orgStats?.totalMargin || 0),
      icon: AttachMoneyRoundedIcon,
      color: 'warning' as const,
    },
  ];

  return (
    <Box>
      {/* Organization Statistics - Admin only */}
      {isAdmin && (
        <Box sx={{ mb: 4 }}>
          <Typography level="h3" sx={{ mb: 2 }}>
            Organization Performance
          </Typography>
          <Grid container spacing={3}>
            {orgStatCards.map((stat) => {
              const Icon = stat.icon;
              return (
                <Grid key={stat.title} xs={12} sm={6} lg={4}>
                  <SubCard sx={{ height: '100%' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Stack spacing={1}>
                        <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                          {stat.title}
                        </Typography>
                        <Typography level="h2" data-testid={`stat-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                          {stat.value}
                        </Typography>
                      </Stack>
                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 'md',
                          bgcolor: `${stat.color}.softBg`,
                          color: `${stat.color}.500`,
                        }}
                      >
                        <Icon />
                      </Box>
                    </Stack>
                  </SubCard>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      )}

      {/* Dispatcher Performance Stats - Admin only */}
      {isAdmin && (
        <Box sx={{ mb: 4 }}>
          <MainCard 
            title="Dispatcher Performance" 
            border 
            boxShadow
            secondary={
              <Stack direction="row" spacing={1} alignItems="center">
                <PersonRoundedIcon sx={{ color: 'text.secondary' }} />
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Bids, Margin & Win Rate by Dispatcher
                </Typography>
              </Stack>
            }
          >
            {dispatcherLoading ? (
              <LoadingSpinner variant="skeleton" />
            ) : dispatchers.length === 0 ? (
              <Typography level="body-md" sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                No bid data available yet
              </Typography>
            ) : (
              <Sheet sx={{ overflow: 'auto' }}>
                <Table
                  data-testid="dispatcher-stats-table"
                  stickyHeader
                  hoverRow
                  sx={{
                    '--Table-headerUnderlineThickness': '1px',
                    '--TableCell-paddingY': '12px',
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ width: 50 }}>#</th>
                      <th>Dispatcher</th>
                      <th style={{ width: 120, textAlign: 'center' }}>Total Bids</th>
                      <th style={{ width: 120, textAlign: 'center' }}>Won</th>
                      <th style={{ width: 120, textAlign: 'center' }}>Win Rate</th>
                      <th style={{ width: 140, textAlign: 'right' }}>Margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dispatchers.map((dispatcher, index) => (
                      <tr key={dispatcher.userId} data-testid={`dispatcher-row-${dispatcher.userId}`}>
                        <td>
                          <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                            {index + 1}
                          </Typography>
                        </td>
                        <td>
                          <Typography level="body-sm" fontWeight="md">
                            {dispatcher.username}
                          </Typography>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <Typography level="body-sm" fontWeight="lg">
                            {dispatcher.totalBids}
                          </Typography>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <Chip
                            size="sm"
                            color="success"
                            variant="soft"
                            data-testid={`won-bids-${dispatcher.userId}`}
                          >
                            {dispatcher.wonBids}
                          </Chip>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <Chip
                            size="sm"
                            color={dispatcher.winRate >= 20 ? 'success' : dispatcher.winRate >= 10 ? 'warning' : 'neutral'}
                            variant="solid"
                            data-testid={`win-rate-${dispatcher.userId}`}
                          >
                            {dispatcher.winRate}%
                          </Chip>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <Typography 
                            level="body-sm" 
                            fontWeight="lg"
                            sx={{ color: dispatcher.totalMargin > 0 ? 'success.600' : 'text.primary' }}
                            data-testid={`margin-${dispatcher.userId}`}
                          >
                            {formatCurrency(dispatcher.totalMargin)}
                          </Typography>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Sheet>
            )}
          </MainCard>
        </Box>
      )}

      {/* Live Offers Map */}
      <Box>
        <MainCard title="Live Offers Map" border boxShadow>
          {offersLoading ? (
            <LoadingSpinner variant="skeleton" />
          ) : (
            <Box sx={{ height: 600, width: '100%' }} data-testid="container-offers-map">
              <OffersMap offers={offers} newOfferIds={[]} />
            </Box>
          )}
        </MainCard>
      </Box>
    </Box>
  );
}
