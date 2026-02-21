import { useState, useMemo, useCallback } from 'react';
import { useLocation } from 'wouter';
import { Box, Typography, Tabs, TabList, Tab, TabPanel, Chip, Sheet, Table, IconButton, Button, Input, Select, Option, Modal, ModalDialog, ModalClose, Stack, Divider, Tooltip, Badge } from '@mui/joy';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Search, CheckCircle, XCircle, Eye, Trash2, TrendingUp, Clock, DollarSign, Package, BarChart3, AlertCircle, UserCheck, ClipboardCheck } from 'lucide-react';
import { format } from 'date-fns';
import { useWebSocket, WebSocketEvent } from '@/hooks/use-websocket';
import { useToast } from '@/hooks/use-toast';
import BidDetailSidebar from '@/components/features/BidDetailSidebar';

type BidStatus = 'pending' | 'accepted' | 'rejected';
type BrokerStatus = 'pending' | 'confirmed' | 'rejected';
type DriverStatus = 'pending' | 'accepted' | 'rejected';

interface Bid {
  id: number;
  offerId: number;
  carrierId: number;
  userId: number;
  price: number;
  brokerPrice: number | null;
  driverPrice: number | null;
  margin: number | null;
  marginPercent: number | null;
  assignedDriverId: number | null;
  assignedVehicleId: number | null;
  brokerStatus: BrokerStatus;
  driverStatus: DriverStatus;
  orderId: number | null;
  equipmentType: string | null;
  notes: string | null;
  status: BidStatus;
  createdAt: string;
  updatedAt: string;
  approvalStatus: string | null;
  approvedAt: string | null;
  baseRatePerMile: number | null;
  distanceMiles: number | null;
  deadheadMiles: number | null;
  weightMultiplier: number | null;
  vehicleTypeMultiplier: number | null;
  specialPremium: number | null;
  deadheadCost: number | null;
  aiConfidence: number | null;
  aiWinProbability: number | null;
  outcome: string | null;
  finalPrice: number | null;
  lossReason: string | null;
  competitorPrice: number | null;
  loadQuality: number | null;
  brokerTags: string | null;
  dispatcherFeedback: string | null;
  offer?: {
    id: number;
    pickupCity: string;
    pickupState: string;
    deliveryCity: string;
    deliveryState: string;
    loadType: string;
    vehicleRequired: string;
    distanceMiles: number | null;
    cargoWeight: number | null;
    equipmentType: string | null;
    brokerEmail: string | null;
  };
  carrier?: {
    id: number;
    companyName: string;
  };
  assignedDriver?: {
    id: number;
    firstName: string;
    lastName: string;
    username: string;
  };
  assignedVehicle?: {
    id: number;
    vehicleNumber: string;
    vehicleType: string;
  };
  unit?: {
    id: number;
    unitNumber: string;
  };
}

interface BidsResponse {
  bids: Bid[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface Dispatcher {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
}

export default function Bids() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dispatcherFilter, setDispatcherFilter] = useState<string>('all');
  const [selectedBid, setSelectedBid] = useState<Bid | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [sidebarBid, setSidebarBid] = useState<Bid | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 50;

  // Get current user for WebSocket auth and role check
  const { data: currentUserData } = useQuery<{ user: { id: number; organizationId: number; role: string } }>({
    queryKey: ['/api/auth/me'],
  });
  const { toast } = useToast();
  
  const isAdmin = currentUserData?.user?.role === 'admin';
  const currentUserId = currentUserData?.user?.id;

  // Fetch dispatchers list for admin filter
  const { data: dispatchersData } = useQuery<{ users: Dispatcher[] }>({
    queryKey: ['/api/users'],
    enabled: isAdmin,
  });

  // Fetch bids with pagination - server-side filtering by dispatcher
  const { data: bidsData, isLoading, error: bidsError } = useQuery<BidsResponse>({
    queryKey: ['/api/bids', page, pageSize, dispatcherFilter],
    queryFn: async () => {
      // For admins: pass dispatcherId filter to server
      // For non-admins: server automatically filters by their userId
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pageSize.toString(),
      });
      if (isAdmin && dispatcherFilter !== 'all') {
        params.append('dispatcherId', dispatcherFilter);
      }
      const response = await fetch(`/api/bids?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch bids');
      return response.json();
    },
    enabled: currentUserData !== undefined, // Wait for user data to know if admin
  });

  // Fetch unread broker message counts per bid
  const { data: unreadMessages } = useQuery<Record<number, number>>({
    queryKey: ['/api/bids/unread-messages'],
    queryFn: async () => {
      const response = await fetch('/api/bids/unread-messages');
      if (!response.ok) throw new Error('Failed to fetch unread messages');
      return response.json();
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const bids = bidsData?.bids || [];
  const totalPages = bidsData?.totalPages || 1;

  // WebSocket event handler for real-time updates
  const handleWebSocketEvent = useCallback((event: WebSocketEvent) => {
    // Listen for bid-related events
    if (event.type === 'driver_bid_assigned' || 
        event.type === 'driver_accepted_bid' || 
        event.type === 'driver_rejected_bid' ||
        event.type === 'bid_broker_confirmed' ||
        event.type === 'bid_broker_rejected') {
      console.log('[Bids] Real-time event received:', event.type);
      // Refresh bids data - invalidate all pages
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      
      // Show toast notification
      if (event.type === 'driver_accepted_bid') {
        toast({
          title: 'Driver Accepted Bid',
          description: `Bid #${event.entityId} has been accepted by the driver`,
          variant: 'default',
        });
      } else if (event.type === 'driver_rejected_bid') {
        toast({
          title: 'Driver Rejected Bid',
          description: `Bid #${event.entityId} has been rejected by the driver`,
          variant: 'destructive',
        });
      }
    }
  }, [toast]);

  // Subscribe to WebSocket events
  useWebSocket({
    userId: currentUserData?.user?.id,
    organizationId: currentUserData?.user?.organizationId,
    onEvent: handleWebSocketEvent,
    reconnect: true,
  });

  // Filter bids based on tab and filters
  // NOTE: Dispatcher/userId filtering is now done on the SERVER for correct pagination
  const filteredBids = useMemo(() => {
    let filtered = bids;

    // Tab-based filtering
    if (activeTab === 0) {
      // Active Bids - not rejected/cancelled
      filtered = filtered.filter(bid => 
        bid.status === 'pending' || bid.status === 'accepted'
      );
    } else if (activeTab === 1) {
      // Pending Approval - bids awaiting dispatcher approval (semi-auto mode)
      filtered = filtered.filter(bid => 
        bid.approvalStatus === 'pending_approval'
      );
    } else if (activeTab === 2) {
      // Pending Confirmation - driver accepted but broker not confirmed
      filtered = filtered.filter(bid => 
        bid.driverStatus === 'accepted' && bid.brokerStatus === 'pending'
      );
    } else if (activeTab === 3) {
      // Bid History - completed or rejected
      filtered = filtered.filter(bid => 
        bid.status === 'rejected' || bid.orderId !== null
      );
    } else if (activeTab === 4) {
      // Auto-Dispatch Results - bids with assigned vehicles
      filtered = filtered.filter(bid => 
        bid.assignedVehicleId !== null
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(bid => bid.status === statusFilter);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(bid => {
        const searchText = [
          bid.id.toString(),
          bid.offer?.pickupCity,
          bid.offer?.pickupState,
          bid.offer?.deliveryCity,
          bid.offer?.deliveryState,
          bid.carrier?.companyName,
          bid.assignedDriver?.username,
          bid.equipmentType,
        ].filter(Boolean).join(' ').toLowerCase();
        return searchText.includes(query);
      });
    }

    return filtered;
  }, [bids, activeTab, statusFilter, searchQuery]);

  // Broker confirm mutation
  const confirmMutation = useMutation({
    mutationFn: async (bidId: number) => {
      return await apiRequest('POST', `/api/bids/${bidId}/broker-confirm`);
    },
    onSuccess: (_, bidId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      toast({
        title: 'Bid Confirmed',
        description: `Bid #${bidId} has been confirmed with the broker`,
        variant: 'default',
      });
    },
    onError: (error, bidId) => {
      console.error('Confirm bid error:', error);
      toast({
        title: 'Error',
        description: `Failed to confirm bid #${bidId}. Please try again.`,
        variant: 'destructive',
      });
    },
  });

  // Driver confirm mutation (dispatcher confirms on behalf of driver)
  const driverConfirmMutation = useMutation({
    mutationFn: async (bidId: number) => {
      return await apiRequest('POST', `/api/bids/${bidId}/driver-confirm`);
    },
    onSuccess: (_, bidId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      toast({
        title: 'Bid Confirmed for Driver',
        description: `Bid #${bidId} has been confirmed on behalf of the driver`,
        variant: 'default',
      });
    },
    onError: (error, bidId) => {
      console.error('Driver confirm bid error:', error);
      toast({
        title: 'Error',
        description: `Failed to confirm bid #${bidId} for driver. Please try again.`,
        variant: 'destructive',
      });
    },
  });

  // Broker reject mutation
  const rejectMutation = useMutation({
    mutationFn: async (bidId: number) => {
      return await apiRequest('POST', `/api/bids/${bidId}/broker-reject`);
    },
    onSuccess: (_, bidId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      toast({
        title: 'Bid Rejected',
        description: `Bid #${bidId} has been rejected`,
        variant: 'default',
      });
    },
    onError: (error, bidId) => {
      console.error('Reject bid error:', error);
      toast({
        title: 'Error',
        description: `Failed to reject bid #${bidId}. Please try again.`,
        variant: 'destructive',
      });
    },
  });

  // Delete bid mutation
  const deleteMutation = useMutation({
    mutationFn: async (bidId: number) => {
      return await apiRequest('DELETE', `/api/bids/${bidId}`);
    },
    onSuccess: (_, bidId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      toast({
        title: 'Bid Deleted',
        description: `Bid #${bidId} has been deleted`,
        variant: 'default',
      });
    },
    onError: (error, bidId) => {
      console.error('Delete bid error:', error);
      toast({
        title: 'Error',
        description: `Failed to delete bid #${bidId}. Please try again.`,
        variant: 'destructive',
      });
    },
  });

  const getStatusColor = (status: BidStatus): 'success' | 'danger' | 'warning' | 'neutral' => {
    switch (status) {
      case 'accepted': return 'success';
      case 'rejected': return 'danger';
      case 'pending': return 'warning';
      default: return 'neutral';
    }
  };

  const getBrokerStatusColor = (status: BrokerStatus): 'success' | 'danger' | 'warning' | 'neutral' => {
    switch (status) {
      case 'confirmed': return 'success';
      case 'rejected': return 'danger';
      case 'pending': return 'warning';
      default: return 'neutral';
    }
  };

  const getDriverStatusColor = (status: DriverStatus): 'success' | 'danger' | 'warning' | 'neutral' => {
    switch (status) {
      case 'accepted': return 'success';
      case 'rejected': return 'danger';
      case 'pending': return 'warning';
      default: return 'neutral';
    }
  };

  const formatCurrency = (value: number | null) => {
    if (value === null) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const markMessagesAsRead = async (bidId: number) => {
    if (unreadMessages?.[bidId] && unreadMessages[bidId] > 0) {
      try {
        await fetch(`/api/bids/${bidId}/mark-messages-read`, { method: 'POST' });
        queryClient.invalidateQueries({ queryKey: ['/api/bids/unread-messages'] });
      } catch (error) {
        console.error('Failed to mark messages as read:', error);
      }
    }
  };

  const handleViewDetails = async (bid: Bid) => {
    await markMessagesAsRead(bid.id);
    navigate(`/bids/${bid.id}`);
  };

  const handleOpenSidebar = async (bid: Bid) => {
    await markMessagesAsRead(bid.id);
    setSidebarBid(bid);
  };

  // Statistics calculations - based on role-filtered bids
  const stats = useMemo(() => {
    // First apply role-based filtering (same logic as filteredBids but without tab/status/search)
    let statsBids = bids;
    
    if (isAdmin) {
      // Admin with dispatcher filter
      if (dispatcherFilter !== 'all') {
        statsBids = statsBids.filter(bid => bid.userId === parseInt(dispatcherFilter));
      }
    } else if (currentUserId) {
      // Non-admin (dispatcher) sees only their own bids
      statsBids = statsBids.filter(bid => bid.userId === currentUserId);
    }

    const activeBids = statsBids.filter(b => b.status === 'pending' || b.status === 'accepted');
    const pendingApproval = statsBids.filter(b => b.approvalStatus === 'pending_approval');
    const pendingConfirmation = statsBids.filter(b => b.driverStatus === 'accepted' && b.brokerStatus === 'pending');
    const completedBids = statsBids.filter(b => b.orderId !== null);
    
    // Total Margin and Avg Margin % - only for WON bids (converted to orders)
    const wonBids = statsBids.filter(b => b.orderId !== null);
    const totalMargin = wonBids.reduce((sum, b) => sum + (b.margin || 0), 0);
    const avgMarginPercent = wonBids.length > 0
      ? wonBids.reduce((sum, b) => sum + (b.marginPercent || 0), 0) / wonBids.length
      : 0;

    return {
      activeBids: activeBids.length,
      pendingApproval: pendingApproval.length,
      pendingConfirmation: pendingConfirmation.length,
      completedBids: completedBids.length,
      totalMargin,
      avgMarginPercent,
    };
  }, [bids, isAdmin, dispatcherFilter, currentUserId]);

  return (
    <Box sx={{ width: '100%' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography level="h1" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Package size={32} />
          Bid Management
        </Typography>
        <Typography level="body-md" sx={{ color: 'text.secondary' }}>
          Manage freight bids, track confirmations, and monitor auto-dispatch results
        </Typography>
      </Box>

      {/* Statistics Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' }, gap: 2, mb: 3 }}>
        <Sheet variant="outlined" sx={{ p: 2, borderRadius: 'md' }}>
          <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 0.5 }}>Active Bids</Typography>
          <Typography level="h3" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Clock size={20} color="orange" />
            {stats.activeBids}
          </Typography>
        </Sheet>

        <Sheet variant="outlined" sx={{ p: 2, borderRadius: 'md' }}>
          <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 0.5 }}>Pending Confirmation</Typography>
          <Typography level="h3" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AlertCircle size={20} color="red" />
            {stats.pendingConfirmation}
          </Typography>
        </Sheet>

        <Sheet variant="outlined" sx={{ p: 2, borderRadius: 'md' }}>
          <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 0.5 }}>Completed</Typography>
          <Typography level="h3" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckCircle size={20} color="green" />
            {stats.completedBids}
          </Typography>
        </Sheet>

        <Sheet variant="outlined" sx={{ p: 2, borderRadius: 'md' }}>
          <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 0.5 }}>Total Margin</Typography>
          <Typography level="h3" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <DollarSign size={20} color="green" />
            {formatCurrency(stats.totalMargin)}
          </Typography>
        </Sheet>

        <Sheet variant="outlined" sx={{ p: 2, borderRadius: 'md' }}>
          <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 0.5 }}>Avg Margin %</Typography>
          <Typography level="h3" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TrendingUp size={20} color="blue" />
            {stats.avgMarginPercent.toFixed(1)}%
          </Typography>
        </Sheet>
      </Box>

      {/* Filters */}
      <Sheet variant="outlined" sx={{ p: 2, borderRadius: 'md', mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input
            placeholder="Search by ID, route, carrier..."
            startDecorator={<Search size={18} />}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ flex: 1, minWidth: 250 }}
            data-testid="input-search-bids"
          />
          
          <Select
            placeholder="Status"
            value={statusFilter}
            onChange={(_, value) => setStatusFilter(value || 'all')}
            sx={{ minWidth: 150 }}
            data-testid="select-status-filter"
          >
            <Option value="all">All Statuses</Option>
            <Option value="pending">Pending</Option>
            <Option value="accepted">Accepted</Option>
            <Option value="rejected">Rejected</Option>
          </Select>

          {/* Dispatcher filter - only visible to admins */}
          {isAdmin && dispatchersData?.users && (
            <Select
              placeholder="By Dispatcher"
              value={dispatcherFilter}
              onChange={(_, value) => {
                setDispatcherFilter(value || 'all');
                setPage(1); // Reset to page 1 when filter changes
              }}
              sx={{ minWidth: 180 }}
              data-testid="select-dispatcher-filter"
            >
              <Option value="all">All Dispatchers</Option>
              {dispatchersData.users
                .filter(u => u.id !== currentUserId)
                .map(dispatcher => (
                  <Option key={dispatcher.id} value={dispatcher.id.toString()}>
                    {dispatcher.firstName && dispatcher.lastName 
                      ? `${dispatcher.firstName} ${dispatcher.lastName}` 
                      : dispatcher.username}
                  </Option>
                ))}
            </Select>
          )}
        </Box>
      </Sheet>

      {/* Error State */}
      {bidsError && (
        <Sheet variant="soft" color="danger" sx={{ p: 2, borderRadius: 'md', mb: 3 }}>
          <Typography level="body-sm" sx={{ color: 'danger.main' }}>
            Failed to load bids. Please refresh the page.
          </Typography>
        </Sheet>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onChange={(_, value) => setActiveTab(value as number)}>
        <TabList>
          <Tab data-testid="tab-active-bids">
            Active Bids
            {stats.activeBids > 0 && <Chip size="sm" sx={{ ml: 1 }}>{stats.activeBids}</Chip>}
          </Tab>
          <Tab data-testid="tab-pending-approval">
            <ClipboardCheck size={16} style={{ marginRight: 4 }} />
            Pending Approval
            {stats.pendingApproval > 0 && <Badge badgeContent={stats.pendingApproval} color="warning"><Box sx={{ px: 1 }} /></Badge>}
          </Tab>
          <Tab data-testid="tab-pending-confirmation">
            Pending Confirmation
            {stats.pendingConfirmation > 0 && <Badge badgeContent={stats.pendingConfirmation} color="danger"><Box sx={{ px: 1 }} /></Badge>}
          </Tab>
          <Tab data-testid="tab-bid-history">Bid History</Tab>
          <Tab data-testid="tab-auto-dispatch">Auto-Dispatch Results</Tab>
        </TabList>

        {/* Active Bids Tab */}
        <TabPanel value={0}>
          <BidsTable
            bids={filteredBids}
            isLoading={isLoading}
            onViewDetails={handleViewDetails}
            onConfirm={(bidId) => confirmMutation.mutate(bidId)}
            onDriverConfirm={(bidId) => driverConfirmMutation.mutate(bidId)}
            onReject={(bidId) => rejectMutation.mutate(bidId)}
            onDelete={(bidId) => deleteMutation.mutate(bidId)}
            showActions={true}
            unreadMessages={unreadMessages}
          />
          
          {/* Pagination */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Page {page} of {totalPages} • Showing {bids.length} of {bidsData?.total || 0} bids
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                size="sm"
                variant="outlined"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                data-testid="button-prev-page"
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outlined"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                data-testid="button-next-page"
              >
                Next
              </Button>
            </Box>
          </Box>
        </TabPanel>

        {/* Pending Approval Tab (Semi-Auto Mode) */}
        <TabPanel value={1}>
          <Box sx={{ mb: 2 }}>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Auto-generated bids awaiting dispatcher approval. Click a bid to review pricing and approve/reject.
            </Typography>
          </Box>
          <BidsTable
            bids={filteredBids}
            isLoading={isLoading}
            onViewDetails={handleOpenSidebar}
            onConfirm={(bidId) => confirmMutation.mutate(bidId)}
            onDriverConfirm={(bidId) => driverConfirmMutation.mutate(bidId)}
            onReject={(bidId) => rejectMutation.mutate(bidId)}
            onDelete={(bidId) => deleteMutation.mutate(bidId)}
            showActions={false}
            highlightPending={true}
            unreadMessages={unreadMessages}
          />
          
          {/* Pagination */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Page {page} of {totalPages} • Showing {filteredBids.length} pending approval bids
            </Typography>
          </Box>
        </TabPanel>

        {/* Pending Confirmation Tab */}
        <TabPanel value={2}>
          <Box sx={{ mb: 2 }}>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              These bids have been accepted by drivers but require broker confirmation
            </Typography>
          </Box>
          <BidsTable
            bids={filteredBids}
            isLoading={isLoading}
            onViewDetails={handleViewDetails}
            onConfirm={(bidId) => confirmMutation.mutate(bidId)}
            onDriverConfirm={(bidId) => driverConfirmMutation.mutate(bidId)}
            onReject={(bidId) => rejectMutation.mutate(bidId)}
            onDelete={(bidId) => deleteMutation.mutate(bidId)}
            showActions={true}
            highlightPending={true}
            unreadMessages={unreadMessages}
          />
          
          {/* Pagination */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Page {page} of {totalPages} • Showing {bids.length} of {bidsData?.total || 0} bids
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                size="sm"
                variant="outlined"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                data-testid="button-prev-page"
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outlined"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                data-testid="button-next-page"
              >
                Next
              </Button>
            </Box>
          </Box>
        </TabPanel>

        {/* Bid History Tab */}
        <TabPanel value={3}>
          <BidsTable
            bids={filteredBids}
            isLoading={isLoading}
            onViewDetails={handleViewDetails}
            onConfirm={(bidId) => confirmMutation.mutate(bidId)}
            onDriverConfirm={(bidId) => driverConfirmMutation.mutate(bidId)}
            onReject={(bidId) => rejectMutation.mutate(bidId)}
            onDelete={(bidId) => deleteMutation.mutate(bidId)}
            showActions={false}
            unreadMessages={unreadMessages}
          />
          
          {/* Pagination */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Page {page} of {totalPages} • Showing {bids.length} of {bidsData?.total || 0} bids
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                size="sm"
                variant="outlined"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                data-testid="button-prev-page"
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outlined"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                data-testid="button-next-page"
              >
                Next
              </Button>
            </Box>
          </Box>
        </TabPanel>

        {/* Auto-Dispatch Results Tab */}
        <TabPanel value={4}>
          <Box sx={{ mb: 2 }}>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Bids created automatically by the Auto-Dispatch system
            </Typography>
          </Box>
          <BidsTable
            bids={filteredBids}
            isLoading={isLoading}
            onViewDetails={handleViewDetails}
            onConfirm={(bidId) => confirmMutation.mutate(bidId)}
            onDriverConfirm={(bidId) => driverConfirmMutation.mutate(bidId)}
            onReject={(bidId) => rejectMutation.mutate(bidId)}
            onDelete={(bidId) => deleteMutation.mutate(bidId)}
            showActions={true}
            unreadMessages={unreadMessages}
          />
          
          {/* Pagination */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Page {page} of {totalPages} • Showing {bids.length} of {bidsData?.total || 0} bids
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                size="sm"
                variant="outlined"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                data-testid="button-prev-page"
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outlined"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                data-testid="button-next-page"
              >
                Next
              </Button>
            </Box>
          </Box>
        </TabPanel>
      </Tabs>

      {/* Bid Detail Sidebar */}
      {sidebarBid && (
        <BidDetailSidebar
          bid={sidebarBid}
          onClose={() => setSidebarBid(null)}
          onBidUpdated={() => {
            queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
            setSidebarBid(null);
          }}
        />
      )}

      {/* Bid Details Modal */}
      <Modal open={detailsModalOpen} onClose={() => setDetailsModalOpen(false)}>
        <ModalDialog sx={{ minWidth: 600 }}>
          <ModalClose />
          <Typography level="h4" sx={{ mb: 2 }}>Bid Details</Typography>
          
          {selectedBid && (
            <Stack spacing={2}>
              <Box>
                <Typography level="title-sm" sx={{ mb: 1 }}>Route Information</Typography>
                <Sheet variant="soft" sx={{ p: 2, borderRadius: 'sm' }}>
                  <Typography level="body-sm">
                    <strong>From:</strong> {selectedBid.offer?.pickupCity}, {selectedBid.offer?.pickupState}
                  </Typography>
                  <Typography level="body-sm">
                    <strong>To:</strong> {selectedBid.offer?.deliveryCity}, {selectedBid.offer?.deliveryState}
                  </Typography>
                  <Typography level="body-sm">
                    <strong>Load Type:</strong> {selectedBid.offer?.loadType || 'N/A'}
                  </Typography>
                  <Typography level="body-sm">
                    <strong>Vehicle Required:</strong> {selectedBid.offer?.vehicleRequired || 'N/A'}
                  </Typography>
                </Sheet>
              </Box>

              <Divider />

              <Box>
                <Typography level="title-sm" sx={{ mb: 1 }}>Pricing</Typography>
                <Sheet variant="soft" sx={{ p: 2, borderRadius: 'sm' }}>
                  <Typography level="body-sm">
                    <strong>Broker Price:</strong> {formatCurrency(selectedBid.brokerPrice)}
                  </Typography>
                  <Typography level="body-sm">
                    <strong>Driver Price:</strong> {formatCurrency(selectedBid.driverPrice)}
                  </Typography>
                  <Typography level="body-sm" sx={{ color: 'success.main' }}>
                    <strong>Margin:</strong> {formatCurrency(selectedBid.margin)} ({selectedBid.marginPercent?.toFixed(1)}%)
                  </Typography>
                </Sheet>
              </Box>

              <Divider />

              <Box>
                <Typography level="title-sm" sx={{ mb: 1 }}>Assignment</Typography>
                <Sheet variant="soft" sx={{ p: 2, borderRadius: 'sm' }}>
                  <Typography level="body-sm">
                    <strong>Carrier:</strong> {selectedBid.carrier?.companyName || 'N/A'}
                  </Typography>
                  <Typography level="body-sm">
                    <strong>Driver:</strong> {selectedBid.assignedDriver?.username || 'Unassigned'}
                  </Typography>
                  <Typography level="body-sm">
                    <strong>Vehicle:</strong> {selectedBid.assignedVehicle?.vehicleNumber || 'Unassigned'}
                  </Typography>
                </Sheet>
              </Box>

              <Divider />

              <Box>
                <Typography level="title-sm" sx={{ mb: 1 }}>Status</Typography>
                <Sheet variant="soft" sx={{ p: 2, borderRadius: 'sm' }}>
                  <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                    <Typography level="body-sm"><strong>Bid Status:</strong></Typography>
                    <Chip size="sm" color={getStatusColor(selectedBid.status)}>{selectedBid.status}</Chip>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                    <Typography level="body-sm"><strong>Broker Status:</strong></Typography>
                    <Chip size="sm" color={getBrokerStatusColor(selectedBid.brokerStatus)}>{selectedBid.brokerStatus}</Chip>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Typography level="body-sm"><strong>Driver Status:</strong></Typography>
                    <Chip size="sm" color={getDriverStatusColor(selectedBid.driverStatus)}>{selectedBid.driverStatus}</Chip>
                  </Box>
                </Sheet>
              </Box>

              {selectedBid.notes && (
                <>
                  <Divider />
                  <Box>
                    <Typography level="title-sm" sx={{ mb: 1 }}>Notes</Typography>
                    <Sheet variant="soft" sx={{ p: 2, borderRadius: 'sm' }}>
                      <Typography level="body-sm">{selectedBid.notes}</Typography>
                    </Sheet>
                  </Box>
                </>
              )}

              <Divider />

              <Box>
                <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                  Created: {format(new Date(selectedBid.createdAt), 'MMM dd, yyyy HH:mm')}
                </Typography>
                <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                  Updated: {format(new Date(selectedBid.updatedAt), 'MMM dd, yyyy HH:mm')}
                </Typography>
              </Box>
            </Stack>
          )}
        </ModalDialog>
      </Modal>
    </Box>
  );
}

// Shared Bids Table Component
interface BidsTableProps {
  bids: Bid[];
  isLoading: boolean;
  onViewDetails: (bid: Bid) => void;
  onConfirm: (bidId: number) => void;
  onDriverConfirm: (bidId: number) => void;
  onReject: (bidId: number) => void;
  onDelete: (bidId: number) => void;
  showActions: boolean;
  highlightPending?: boolean;
  unreadMessages?: Record<number, number>;
}

function BidsTable({
  bids,
  isLoading,
  onViewDetails,
  onConfirm,
  onDriverConfirm,
  onReject,
  onDelete,
  showActions,
  highlightPending = false,
  unreadMessages,
}: BidsTableProps) {
  const [, navigate] = useLocation();
  
  const getStatusColor = (status: BidStatus): 'success' | 'danger' | 'warning' | 'neutral' => {
    switch (status) {
      case 'accepted': return 'success';
      case 'rejected': return 'danger';
      case 'pending': return 'warning';
      default: return 'neutral';
    }
  };

  const getBrokerStatusColor = (status: BrokerStatus): 'success' | 'danger' | 'warning' | 'neutral' => {
    switch (status) {
      case 'confirmed': return 'success';
      case 'rejected': return 'danger';
      case 'pending': return 'warning';
      default: return 'neutral';
    }
  };

  const getDriverStatusColor = (status: DriverStatus): 'success' | 'danger' | 'warning' | 'neutral' => {
    switch (status) {
      case 'accepted': return 'success';
      case 'rejected': return 'danger';
      case 'pending': return 'warning';
      default: return 'neutral';
    }
  };

  const formatCurrency = (value: number | null) => {
    if (value === null) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  if (isLoading) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography level="body-md">Loading bids...</Typography>
      </Box>
    );
  }

  if (bids.length === 0) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography level="body-md" sx={{ color: 'text.secondary' }}>No bids found</Typography>
      </Box>
    );
  }

  return (
    <Sheet variant="outlined" sx={{ borderRadius: 'md', overflow: 'auto' }}>
      <Table stickyHeader>
        <thead>
          <tr>
            <th style={{ width: 80 }}>ID</th>
            <th>Route</th>
            <th>Unit</th>
            <th>Broker Price</th>
            <th>Driver Price</th>
            <th>Margin</th>
            <th>Status</th>
            <th>Broker</th>
            <th>Driver</th>
            <th>Created</th>
            {showActions && <th style={{ width: 200 }}>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {bids.map((bid) => (
            <tr
              key={bid.id}
              onClick={() => onViewDetails(bid)}
              style={{
                backgroundColor: highlightPending && bid.driverStatus === 'accepted' && bid.brokerStatus === 'pending'
                  ? 'rgba(255, 193, 7, 0.1)'
                  : undefined,
                cursor: 'pointer',
              }}
              data-testid={`row-bid-${bid.id}`}
            >
              <td>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography level="body-sm" fontWeight="lg">#{bid.id}</Typography>
                  {unreadMessages?.[bid.id] && unreadMessages[bid.id] > 0 && (
                    <Chip size="sm" color="danger" sx={{ minWidth: 20, height: 18, fontSize: '0.7rem' }}>
                      {unreadMessages[bid.id]}
                    </Chip>
                  )}
                </Box>
              </td>
              <td>
                <Typography level="body-sm">
                  {bid.offer?.pickupCity}, {bid.offer?.pickupState} → {bid.offer?.deliveryCity}, {bid.offer?.deliveryState}
                </Typography>
                <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                  {bid.offer?.distanceMiles ? `${bid.offer.distanceMiles} mi` : ''}{bid.offer?.distanceMiles && bid.offer?.vehicleRequired ? ' • ' : ''}{bid.offer?.vehicleRequired || ''}
                </Typography>
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                {bid.unit ? (
                  <Typography 
                    level="body-sm" 
                    sx={{ 
                      color: 'primary.500',
                      cursor: 'pointer',
                      '&:hover': { textDecoration: 'underline' }
                    }}
                    onClick={() => navigate(`/units/${bid.unit?.id}`)}
                    data-testid={`link-unit-${bid.unit.id}`}
                  >
                    {bid.unit.unitNumber}
                  </Typography>
                ) : (
                  <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                    —
                  </Typography>
                )}
              </td>
              <td>
                <Typography level="body-sm" fontWeight="lg">{formatCurrency(bid.brokerPrice)}</Typography>
              </td>
              <td>
                <Typography level="body-sm">{formatCurrency(bid.driverPrice)}</Typography>
              </td>
              <td>
                <Typography level="body-sm" sx={{ color: 'success.main' }}>
                  {formatCurrency(bid.margin)}
                </Typography>
                <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                  {bid.marginPercent?.toFixed(1)}%
                </Typography>
              </td>
              <td>
                <Chip size="sm" color={getStatusColor(bid.status)}>{bid.status}</Chip>
              </td>
              <td>
                <Chip size="sm" color={getBrokerStatusColor(bid.brokerStatus)}>{bid.brokerStatus}</Chip>
              </td>
              <td>
                <Chip size="sm" color={getDriverStatusColor(bid.driverStatus)}>{bid.driverStatus}</Chip>
              </td>
              <td>
                <Typography level="body-xs">{format(new Date(bid.createdAt), 'MMM dd, HH:mm')}</Typography>
              </td>
              {showActions && (
                <td>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="View Details">
                      <IconButton size="sm" variant="plain" onClick={(e) => { e.stopPropagation(); onViewDetails(bid); }} data-testid={`button-view-${bid.id}`}>
                        <Eye size={18} />
                      </IconButton>
                    </Tooltip>
                    
                    {bid.driverStatus === 'pending' && (
                      <Tooltip title="Confirm for Driver">
                        <IconButton
                          size="sm"
                          color="primary"
                          variant="soft"
                          onClick={(e) => { e.stopPropagation(); onDriverConfirm(bid.id); }}
                          data-testid={`button-driver-confirm-${bid.id}`}
                          disabled={false}
                        >
                          <UserCheck size={18} />
                        </IconButton>
                      </Tooltip>
                    )}
                    
                    {bid.brokerStatus === 'pending' && (
                      <Tooltip title="Confirm with Broker">
                        <IconButton
                          size="sm"
                          color="success"
                          variant="soft"
                          onClick={(e) => { e.stopPropagation(); onConfirm(bid.id); }}
                          data-testid={`button-confirm-${bid.id}`}
                          disabled={false}
                        >
                          <CheckCircle size={18} />
                        </IconButton>
                      </Tooltip>
                    )}
                    
                    {bid.brokerStatus === 'pending' && (
                      <Tooltip title="Reject">
                        <IconButton
                          size="sm"
                          color="danger"
                          variant="soft"
                          onClick={(e) => { e.stopPropagation(); onReject(bid.id); }}
                          data-testid={`button-reject-${bid.id}`}
                          disabled={false}
                        >
                          <XCircle size={18} />
                        </IconButton>
                      </Tooltip>
                    )}
                    
                    <Tooltip title="Delete">
                      <IconButton
                        size="sm"
                        color="danger"
                        variant="plain"
                        onClick={(e) => { e.stopPropagation(); onDelete(bid.id); }}
                        data-testid={`button-delete-${bid.id}`}
                        disabled={false}
                      >
                        <Trash2 size={18} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </Table>
    </Sheet>
  );
}
