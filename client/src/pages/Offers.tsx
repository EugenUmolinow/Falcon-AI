import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import {
  Box,
  Typography,
  Stack,
  Table,
  Chip,
  IconButton,
  Tooltip,
  Checkbox,
  List,
  ListItem,
  ListItemButton,
  ListItemDecorator,
  Sheet,
  Input,
  Select,
  Option,
  Button,
  ListDivider,
  Modal,
  ModalDialog,
  ModalClose,
  FormControl,
  FormLabel,
  Dropdown,
  Menu,
  MenuButton,
  MenuItem,
  Divider,
} from '@mui/joy';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded';
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded';
import SettingsIcon from '@mui/icons-material/Settings';
import PsychologyIcon from '@mui/icons-material/Psychology';
import SearchIcon from '@mui/icons-material/Search';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import StarIcon from '@mui/icons-material/Star';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import SaveIcon from '@mui/icons-material/Save';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import DeleteIcon from '@mui/icons-material/Delete';
import { Offer, OfferWithBroker, Vehicle, Broker, SavedFilter } from '@shared/schema';

// Type for Unit with GPS coordinates (from vehicle)
type UnitWithGPS = {
  id: number;
  unitNumber: string;
  status: string;
  lat: number | null;
  lng: number | null;
  currentVehicleId: number | null;
  currentDriverId: number | null;
  responsibleDispatcherId: number | null;
};
import LoadingSpinner from '@/components/common/LoadingSpinner';
import CreateBidModal from '@/components/features/CreateBidModal';
import CreateOfferModal from '@/components/features/CreateOfferModal';
import MainCard from '@/components/common/MainCard';
import OfferDetailSidebar from '@/components/features/OfferDetailSidebar';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { useWebSocket } from '@/hooks/use-websocket';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { formatSmartDateTime } from '@/lib/utils';
import { calculateDistance } from '@/lib/distance';

// US States list
const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
];

const statusConfig: Record<string, { label: string; color: 'primary' | 'warning' | 'success' | 'neutral' }> = {
  open: { label: 'Open', color: 'success' },
  bidding: { label: 'Bidding', color: 'warning' },
  awarded: { label: 'Awarded', color: 'primary' },
  rejected: { label: 'Rejected', color: 'neutral' },
};

// Column configuration (internal ID hidden from all users, orderNumber removed)
type ColumnKey = 'broker' | 'pickup' | 'delivery' | 'cargo' | 'price' | 'distance' | 'status' | 'nearestUnit' | 'created' | 'actions';

const defaultVisibleColumns: ColumnKey[] = ['broker', 'pickup', 'delivery', 'nearestUnit', 'cargo', 'price', 'distance', 'status', 'created'];

// Migration version - increment to reset user column settings
const COLUMN_SETTINGS_VERSION = 7;

// All columns in default order (for ordering)
const allColumns: ColumnKey[] = ['broker', 'pickup', 'delivery', 'nearestUnit', 'cargo', 'price', 'distance', 'status', 'created'];

const defaultColumnWidths: Record<ColumnKey, number> = {
  broker: 160,
  pickup: 220,
  delivery: 220,
  cargo: 180,
  price: 100,
  distance: 100,
  status: 130,
  nearestUnit: 140,
  created: 100,
  actions: 100,
};

export default function Offers() {
  const [page, setPage] = useState(1);
  const [selectedOffer, setSelectedOffer] = useState<OfferWithBroker | null>(null);
  const [selectedOfferDetail, setSelectedOfferDetail] = useState<OfferWithBroker | null>(null);
  const [bidModalOpen, setBidModalOpen] = useState(false);
  const [createOfferModalOpen, setCreateOfferModalOpen] = useState(false);
  const [settingsAnchor, setSettingsAnchor] = useState<HTMLElement | null>(null);
  const [visibleColumns, setVisibleColumns] = useState<ColumnKey[]>(() => {
    if (typeof window === 'undefined') return defaultVisibleColumns;
    // Check version and reset if outdated
    const savedVersion = localStorage.getItem('loadBoardColumnsVersion');
    if (savedVersion !== String(COLUMN_SETTINGS_VERSION)) {
      localStorage.removeItem('loadBoardVisibleColumns');
      localStorage.removeItem('loadBoardColumnOrder');
      localStorage.setItem('loadBoardColumnsVersion', String(COLUMN_SETTINGS_VERSION));
      return defaultVisibleColumns;
    }
    const saved = localStorage.getItem('loadBoardVisibleColumns');
    return saved ? JSON.parse(saved) : defaultVisibleColumns;
  });

  // Column order state for drag-and-drop reordering
  const [columnOrder, setColumnOrder] = useState<ColumnKey[]>(() => {
    if (typeof window === 'undefined') return allColumns;
    const savedVersion = localStorage.getItem('loadBoardColumnsVersion');
    if (savedVersion !== String(COLUMN_SETTINGS_VERSION)) {
      return allColumns;
    }
    const saved = localStorage.getItem('loadBoardColumnOrder');
    return saved ? JSON.parse(saved) : allColumns;
  });

  // Drag state for column reordering
  const [draggedColumn, setDraggedColumn] = useState<ColumnKey | null>(null);

  // Filter states - load from localStorage
  const [searchInput, setSearchInput] = useState(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('loadBoardSearchQuery') || '';
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('loadBoardSearchQuery') || '';
  });
  const [brokerFilter, setBrokerFilter] = useState<string>(() => {
    if (typeof window === 'undefined') return 'all';
    return localStorage.getItem('loadBoardBrokerFilter') || 'all';
  });
  const [pickupStates, setPickupStates] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem('loadBoardPickupStates');
    return saved ? JSON.parse(saved) : [];
  });
  const [deliveryStates, setDeliveryStates] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem('loadBoardDeliveryStates');
    return saved ? JSON.parse(saved) : [];
  });
  const [teamFilter, setTeamFilter] = useState<'my_team' | 'all'>(() => {
    if (typeof window === 'undefined') return 'all';
    return (localStorage.getItem('loadBoardTeamFilter') as 'my_team' | 'all') || 'all';
  });

  // Unit filter states - for narrow filtering by specific units and radius
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem('loadBoardSelectedUnitIds');
    return saved ? JSON.parse(saved) : [];
  });
  const [unitRadiusMiles, setUnitRadiusMiles] = useState<number>(() => {
    if (typeof window === 'undefined') return 100;
    const saved = localStorage.getItem('loadBoardUnitRadiusMiles');
    return saved ? parseInt(saved, 10) : 100;
  });

  // Max unit distance filter - hide offers without nearby units
  const [maxUnitDistance, setMaxUnitDistance] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    const saved = localStorage.getItem('loadBoardMaxUnitDistance');
    return saved ? parseInt(saved, 10) : null;
  });

  // Vehicle type filter
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem('loadBoardVehicleTypes');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migrate old title-case values to uppercase
      return parsed.map((v: string) => v.toUpperCase());
    }
    return [];
  });

  // Timeframe filters
  type TimeframeOption = 'all' | 'today' | '24h' | '3d' | '7d';
  const [createdTimeframe, setCreatedTimeframe] = useState<TimeframeOption>(() => {
    if (typeof window === 'undefined') return 'all';
    return (localStorage.getItem('loadBoardCreatedTimeframe') as TimeframeOption) || 'all';
  });
  const [postedTimeframe, setPostedTimeframe] = useState<TimeframeOption>(() => {
    if (typeof window === 'undefined') return 'all';
    return (localStorage.getItem('loadBoardPostedTimeframe') as TimeframeOption) || 'all';
  });
  const [expiresTimeframe, setExpiresTimeframe] = useState<TimeframeOption>(() => {
    if (typeof window === 'undefined') return 'all';
    return (localStorage.getItem('loadBoardExpiresTimeframe') as TimeframeOption) || 'all';
  });

  // Saved filters states
  const [saveFilterModalOpen, setSaveFilterModalOpen] = useState(false);
  const [saveFilterName, setSaveFilterName] = useState('');
  const [selectedSavedFilterId, setSelectedSavedFilterId] = useState<number | null>(null);

  // Handle search submission (Enter key or button click)
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);
    localStorage.setItem('loadBoardSearchQuery', searchInput);
  };

  // Handle search input key press
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearchSubmit();
    }
  };

  // Save all filters to localStorage
  useEffect(() => {
    localStorage.setItem('loadBoardTeamFilter', teamFilter);
  }, [teamFilter]);

  useEffect(() => {
    localStorage.setItem('loadBoardBrokerFilter', brokerFilter);
  }, [brokerFilter]);

  useEffect(() => {
    localStorage.setItem('loadBoardPickupStates', JSON.stringify(pickupStates));
  }, [pickupStates]);

  useEffect(() => {
    localStorage.setItem('loadBoardDeliveryStates', JSON.stringify(deliveryStates));
  }, [deliveryStates]);

  useEffect(() => {
    localStorage.setItem('loadBoardSelectedUnitIds', JSON.stringify(selectedUnitIds));
  }, [selectedUnitIds]);

  useEffect(() => {
    localStorage.setItem('loadBoardUnitRadiusMiles', unitRadiusMiles.toString());
  }, [unitRadiusMiles]);

  useEffect(() => {
    if (maxUnitDistance !== null) {
      localStorage.setItem('loadBoardMaxUnitDistance', maxUnitDistance.toString());
    } else {
      localStorage.removeItem('loadBoardMaxUnitDistance');
    }
  }, [maxUnitDistance]);

  useEffect(() => {
    localStorage.setItem('loadBoardVehicleTypes', JSON.stringify(vehicleTypes));
  }, [vehicleTypes]);

  useEffect(() => {
    localStorage.setItem('loadBoardCreatedTimeframe', createdTimeframe);
  }, [createdTimeframe]);

  useEffect(() => {
    localStorage.setItem('loadBoardPostedTimeframe', postedTimeframe);
  }, [postedTimeframe]);

  useEffect(() => {
    localStorage.setItem('loadBoardExpiresTimeframe', expiresTimeframe);
  }, [expiresTimeframe]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, brokerFilter, pickupStates, deliveryStates, teamFilter, selectedUnitIds, unitRadiusMiles, vehicleTypes, createdTimeframe, postedTimeframe, expiresTimeframe]);

  const [columnWidths, setColumnWidths] = useState<Record<ColumnKey, number>>(() => {
    if (typeof window === 'undefined') return defaultColumnWidths;
    const saved = localStorage.getItem('loadBoardColumnWidths');
    return saved ? JSON.parse(saved) : defaultColumnWidths;
  });

  // Update column widths if old values detected (one-time migration)
  useEffect(() => {
    if (columnWidths.distance === 100 || columnWidths.status === 100) {
      setColumnWidths(prev => ({
        ...prev,
        distance: prev.distance === 100 ? 120 : prev.distance,
        status: prev.status === 100 ? 150 : prev.status,
      }));
    }
  }, []);

  const [resizing, setResizing] = useState<{
    column: ColumnKey;
    startX: number;
    startWidth: number;
  } | null>(null);

  // Track newly arrived offers for highlight animation
  const [highlightedOfferIds, setHighlightedOfferIds] = useState<Set<number>>(new Set());

  const [pageSize, setPageSize] = useState<number>(() => {
    const saved = localStorage.getItem('loadBoardPageSize');
    return saved ? parseInt(saved, 10) : 50;
  });
  const pageSizeOptions = [25, 50, 100, 200];

  // Save page size to localStorage
  useEffect(() => {
    localStorage.setItem('loadBoardPageSize', pageSize.toString());
  }, [pageSize]);

  // Save visible columns to localStorage
  useEffect(() => {
    localStorage.setItem('loadBoardVisibleColumns', JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  // Save column order to localStorage
  useEffect(() => {
    localStorage.setItem('loadBoardColumnOrder', JSON.stringify(columnOrder));
  }, [columnOrder]);

  // Drag and drop handlers for column reordering
  const handleDragStart = (column: ColumnKey) => {
    setDraggedColumn(column);
  };

  const handleDragOver = (e: React.DragEvent, targetColumn: ColumnKey) => {
    e.preventDefault();
    if (!draggedColumn || draggedColumn === targetColumn) return;
  };

  const handleDrop = (e: React.DragEvent, targetColumn: ColumnKey) => {
    e.preventDefault();
    if (!draggedColumn || draggedColumn === targetColumn) return;

    setColumnOrder(prev => {
      const newOrder = [...prev];
      const draggedIndex = newOrder.indexOf(draggedColumn);
      const targetIndex = newOrder.indexOf(targetColumn);
      
      // Remove dragged column and insert at target position
      newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, draggedColumn);
      
      return newOrder;
    });
    setDraggedColumn(null);
  };

  const handleDragEnd = () => {
    setDraggedColumn(null);
  };

  // Save column widths to localStorage
  useEffect(() => {
    localStorage.setItem('loadBoardColumnWidths', JSON.stringify(columnWidths));
  }, [columnWidths]);

  // Handle resize start
  const handleResizeStart = (column: ColumnKey, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setResizing({
      column,
      startX: e.clientX,
      startWidth: columnWidths[column],
    });
  };

  // Handle resize move
  useEffect(() => {
    if (!resizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - resizing.startX;
      const newWidth = Math.max(60, resizing.startWidth + delta); // Min width 60px
      setColumnWidths(prev => ({
        ...prev,
        [resizing.column]: newWidth,
      }));
    };

    const handleMouseUp = () => {
      setResizing(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizing]);

  const toggleColumn = (column: ColumnKey) => {
    setVisibleColumns(prev =>
      prev.includes(column)
        ? prev.filter(col => col !== column)
        : [...prev, column]
    );
  };

  // Computed ordered visible columns - respects both visibility and order
  const orderedVisibleColumns = useMemo(() => {
    return columnOrder.filter(col => visibleColumns.includes(col));
  }, [columnOrder, visibleColumns]);

  // Helper to render column header with resize handle
  const renderColumnHeader = (column: ColumnKey, label: string) => (
    <th key={column} style={{ width: columnWidths[column], minWidth: columnWidths[column], position: 'relative', userSelect: 'none' }}>
      {label}
      <div
        onMouseDown={(e) => handleResizeStart(column, e)}
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: '4px',
          cursor: 'col-resize',
          userSelect: 'none',
          backgroundColor: 'transparent',
        }}
        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1976d2'}
        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
      />
    </th>
  );

  // Helper to render body cell content based on column type
  const renderBodyCell = (column: ColumnKey, offer: OfferWithBroker & { nearestUnit: number | null; unitsInRange: number }) => {
    switch (column) {
      case 'broker':
        return (
          <td key={column} style={{ minWidth: columnWidths.broker }}>
            <Box>
              <Typography level="body-sm" sx={{ fontWeight: 'inherit', color: 'inherit' }}>
                {offer.broker?.name || offer.broker?.company || `Broker #${offer.brokerId || offer.userId}`}
              </Typography>
              {offer.broker?.notes && (
                <Typography level="body-xs" sx={{ color: 'text.secondary', fontStyle: 'italic', mt: 0.25, fontWeight: 'inherit' }}>
                  {offer.broker.notes.length > 30 ? offer.broker.notes.substring(0, 30) + '...' : offer.broker.notes}
                </Typography>
              )}
            </Box>
          </td>
        );
      case 'pickup':
        return (
          <td key={column} style={{ minWidth: columnWidths.pickup }}>
            <Typography level="body-sm" sx={{ fontWeight: 'inherit', color: 'inherit' }}>
              {offer.pickupCity}, {offer.pickupState}{offer.pickupZipCode ? ` ${offer.pickupZipCode}` : ''}
            </Typography>
          </td>
        );
      case 'delivery':
        return (
          <td key={column} style={{ minWidth: columnWidths.delivery }}>
            <Typography level="body-sm" sx={{ fontWeight: 'inherit', color: 'inherit' }}>
              {offer.deliveryCity}, {offer.deliveryState}{offer.deliveryZipCode ? ` ${offer.deliveryZipCode}` : ''}
            </Typography>
          </td>
        );
      case 'nearestUnit':
        return (
          <td key={column} style={{ minWidth: columnWidths.nearestUnit }}>
            {offer.nearestUnit !== null && offer.nearestUnit !== undefined 
              ? (
                <Typography level="body-sm" sx={{ fontWeight: 'inherit', color: 'inherit' }}>
                  {Math.round(offer.nearestUnit)} mi / {offer.unitsInRange}
                </Typography>
              )
              : <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>—</Typography>}
          </td>
        );
      case 'cargo':
        return <td key={column} style={{ minWidth: columnWidths.cargo }}>{offer.cargoDescription || 'General Cargo'}</td>;
      case 'price':
        return <td key={column} style={{ minWidth: columnWidths.price }}>{offer.price ? `$${offer.price.toLocaleString()}` : 'N/A'}</td>;
      case 'distance':
        return <td key={column} style={{ minWidth: columnWidths.distance }}>{offer.distanceMiles ? `${offer.distanceMiles} mi` : 'N/A'}</td>;
      case 'status':
        return (
          <td key={column} style={{ minWidth: columnWidths.status }}>
            <Chip size="sm" variant="soft" color={statusConfig[offer.status || 'open']?.color || 'neutral'}>
              {statusConfig[offer.status || 'open']?.label || offer.status}
            </Chip>
          </td>
        );
      case 'created':
        return <td key={column} style={{ minWidth: columnWidths.created }}>{offer.createdAt ? formatSmartDateTime(offer.createdAt) : 'N/A'}</td>;
      default:
        return null;
    }
  };

  const { toast } = useToast();

  // Get current user (dispatcher) - MUST be declared before use
  const { data: currentUserData } = useQuery<{ user: { id: number; organizationId: number | null } }>({
    queryKey: ['/api/auth/me'],
  });
  const currentUserId = currentUserData?.user?.id;

  // Auto-switch to 'all' if user is not authenticated and 'my_team' is selected
  useEffect(() => {
    if (teamFilter === 'my_team' && currentUserData && !currentUserId) {
      setTeamFilter('all');
      toast({
        title: 'Switched to All',
        description: 'Please log in to view your team',
      });
    }
  }, [teamFilter, currentUserData, currentUserId, toast]);

  // Load offers from API with pagination and filters
  const { data: offersData, isLoading: offersLoading, error: offersError } = useQuery({
    queryKey: ['/api/offers', page, pageSize, searchQuery, brokerFilter, pickupStates, deliveryStates],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pageSize.toString(),
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      
      // Add search query
      if (searchQuery && searchQuery.trim()) {
        params.append('searchQuery', searchQuery.trim());
      }
      
      // Broker filter - handle "favorites" special case
      if (brokerFilter === 'favorites' && favoriteBrokers.length > 0) {
        // Pass all favorite broker IDs
        favoriteBrokers.forEach(broker => {
          params.append('brokerIds', broker.id.toString());
        });
      } else if (brokerFilter && brokerFilter !== 'all' && brokerFilter !== 'favorites') {
        // Single broker ID
        params.append('brokerId', brokerFilter);
      }
      
      // Pickup states filter
      if (pickupStates.length > 0) {
        pickupStates.forEach(state => {
          params.append('pickupStates', state);
        });
      }
      
      // Delivery states filter
      if (deliveryStates.length > 0) {
        deliveryStates.forEach(state => {
          params.append('deliveryStates', state);
        });
      }
      
      const response = await fetch(`/api/offers?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch offers');
      return response.json();
    },
  });

  const offers = offersData?.offers || [];
  const total = offersData?.total || 0;
  

  // Handle shared link - auto-open offer details from ?id= parameter
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const offerId = params.get('id');
    
    if (offerId && offers.length > 0) {
      const offerIdNum = parseInt(offerId, 10);
      const offer = offers.find((o: OfferWithBroker) => o.id === offerIdNum);
      
      if (offer) {
        setSelectedOfferDetail(offer);
        // Clear the ?id= parameter from URL after opening
        const newUrl = window.location.pathname;
        window.history.replaceState({}, '', newUrl);
      }
    }
  }, [offers]);

  // Load drivers from API (with team filter)
  const { data: driversData } = useQuery({
    queryKey: ['/api/drivers', teamFilter, currentUserId],
    queryFn: async () => {
      const params = new URLSearchParams();
      
      // When "My Team" is selected, filter drivers by current dispatcher
      if (teamFilter === 'my_team' && currentUserId) {
        params.append('assignedDispatcherId', currentUserId.toString());
      }
      
      const response = await fetch(`/api/drivers?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch drivers');
      return response.json();
    },
    enabled: !!currentUserId || teamFilter === 'all', // Enable query when we have user ID or showing all
  });

  const drivers = driversData?.drivers || [];

  // Load favorite brokers for filtering
  const { data: favoriteBrokers = [] } = useQuery<Broker[]>({
    queryKey: ['/api/favorite-brokers'],
  });

  // Load all brokers for filtering
  const { data: allBrokersData } = useQuery<{ brokers: Broker[], total: number }>({
    queryKey: ['/api/brokers'],
    queryFn: async () => {
      const response = await fetch('/api/brokers?limit=1000');
      if (!response.ok) throw new Error('Failed to fetch brokers');
      return response.json();
    },
  });

  const allBrokers = allBrokersData?.brokers || [];

  // Load saved filters for the current user
  const { data: savedFilters = [] } = useQuery<SavedFilter[]>({
    queryKey: ['/api/saved-filters'],
  });

  // Save filter mutation
  const saveFilterMutation = useMutation({
    mutationFn: async (data: { name: string; filterData: object; isDefault?: boolean }) => {
      const response = await apiRequest('POST', '/api/saved-filters', data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/saved-filters'] });
      setSaveFilterModalOpen(false);
      setSaveFilterName('');
      toast({ title: 'Filter saved', description: 'Your filter preset has been saved.' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Delete filter mutation
  const deleteFilterMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest('DELETE', `/api/saved-filters/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/saved-filters'] });
      toast({ title: 'Filter deleted', description: 'Your filter preset has been removed.' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Get current filter state as object for saving
  const getCurrentFilterState = () => ({
    searchQuery,
    brokerFilter,
    pickupStates,
    deliveryStates,
    teamFilter,
    selectedUnitIds,
    unitRadiusMiles,
    maxUnitDistance,
    vehicleTypes,
    createdTimeframe,
    postedTimeframe,
    expiresTimeframe,
  });

  // Apply saved filter
  const applyFilter = (filter: SavedFilter) => {
    const data = filter.filterData as {
      searchQuery?: string;
      brokerFilter?: string;
      pickupStates?: string[];
      deliveryStates?: string[];
      teamFilter?: 'my_team' | 'all';
      selectedUnitIds?: string[];
      unitRadiusMiles?: number;
      maxUnitDistance?: number | null;
      vehicleTypes?: string[];
      createdTimeframe?: TimeframeOption;
      postedTimeframe?: TimeframeOption;
      expiresTimeframe?: TimeframeOption;
    };
    
    if (data.searchQuery !== undefined) {
      setSearchInput(data.searchQuery);
      setSearchQuery(data.searchQuery);
    }
    if (data.brokerFilter !== undefined) setBrokerFilter(data.brokerFilter);
    if (data.pickupStates !== undefined) setPickupStates(data.pickupStates);
    if (data.deliveryStates !== undefined) setDeliveryStates(data.deliveryStates);
    if (data.teamFilter !== undefined) setTeamFilter(data.teamFilter);
    if (data.selectedUnitIds !== undefined) setSelectedUnitIds(data.selectedUnitIds);
    if (data.unitRadiusMiles !== undefined) setUnitRadiusMiles(data.unitRadiusMiles);
    if (data.maxUnitDistance !== undefined) setMaxUnitDistance(data.maxUnitDistance);
    if (data.vehicleTypes !== undefined) setVehicleTypes(data.vehicleTypes);
    if (data.createdTimeframe !== undefined) setCreatedTimeframe(data.createdTimeframe);
    if (data.postedTimeframe !== undefined) setPostedTimeframe(data.postedTimeframe);
    if (data.expiresTimeframe !== undefined) setExpiresTimeframe(data.expiresTimeframe);
    
    setSelectedSavedFilterId(filter.id);
    toast({ title: 'Filter applied', description: `Loaded filter: ${filter.name}` });
  };

  // Load dispatch settings for distance filter
  const { data: dispatchSettingsData } = useQuery<{ distanceFilterMiles?: number }>({
    queryKey: ['/api/dispatch-settings'],
  });
  const distanceFilterMiles = dispatchSettingsData?.distanceFilterMiles || null;

  // Load units from API for distance calculation (with GPS from vehicle)
  // Use MINIMAL mode for fast loading (only id, unitNumber, status, lat, lng)
  // Aggressive caching - load from cache instantly, refresh in background
  const { data: units = [], isLoading: unitsLoading } = useQuery<UnitWithGPS[]>({
    queryKey: ['/api/units', teamFilter, currentUserId],
    queryFn: async () => {
      const params = new URLSearchParams();
      
      // Enable minimal mode for fast loading (only GPS coordinates)
      params.append('minimal', 'true');
      
      // Only fetch available units (exclude not_available units and inactive drivers)
      params.append('availableOnly', 'true');
      
      // If "My Team" is selected, filter by responsible dispatcher
      if (teamFilter === 'my_team' && currentUserId) {
        params.append('responsibleDispatcherId', currentUserId.toString());
      }
      
      const response = await fetch(`/api/units?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch units');
      const data = await response.json();
      
      // Filter out locked/not_available units and units without GPS coordinates
      return (data.units || []).filter((u: UnitWithGPS) => 
        u.lat !== null && 
        u.lng !== null && 
        u.status !== 'locked' && 
        u.status !== 'not_available'
      );
    },
    enabled: !!currentUserId || teamFilter === 'all',
    // Aggressive caching for instant Load Board opening (synced with GPS Sync Service 5min interval)
    staleTime: 5 * 60 * 1000,        // Data fresh for 5 minutes
    gcTime: 10 * 60 * 1000,           // Keep in cache for 10 minutes
    refetchInterval: 5 * 60 * 1000,   // Background refetch every 5 minutes (synced with GPS updates)
    refetchOnMount: false,            // Don't refetch on every component mount - use cache!
    refetchOnWindowFocus: false,      // Don't refetch when window regains focus
  });

  // WebSocket connection for real-time updates
  useWebSocket({
    userId: currentUserId,
    organizationId: currentUserData?.user?.organizationId,
    onEvent: (event) => {
      if (event.type === 'new_offer') {
        console.log('[Load Board] New offer received:', event);
        
        const eventData = event.data || {};
        const newOfferId = eventData.offerId || event.entityId;
        
        // Add to highlighted offers for visual feedback
        if (newOfferId) {
          setHighlightedOfferIds(prev => new Set(prev).add(newOfferId));
          
          // Remove highlight after 4 seconds
          setTimeout(() => {
            setHighlightedOfferIds(prev => {
              const newSet = new Set(prev);
              newSet.delete(newOfferId);
              return newSet;
            });
          }, 4000);
        }
        
        // Force refetch offers to refresh the table immediately
        void queryClient.refetchQueries({ queryKey: ['/api/offers'] }).then(() => {
          console.log('[Load Board] Offers table refreshed');
        });
        
        // Show toast notification
        toast({
          title: 'New Freight Offer',
          description: `New offer from ${eventData.from || 'Unknown'} to ${eventData.to || 'Unknown'}`,
        });
      }
    },
    reconnect: true,
  });

  // Helper function to check if date is within timeframe
  const isWithinTimeframe = (dateStr: string | null | undefined, timeframe: TimeframeOption): boolean => {
    if (timeframe === 'all' || !dateStr) return true;
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    switch (timeframe) {
      case 'today':
        return date.toDateString() === now.toDateString();
      case '24h':
        return diffHours <= 24;
      case '3d':
        return diffHours <= 72;
      case '7d':
        return diffHours <= 168;
      default:
        return true;
    }
  };

  // Helper for expires timeframe (future dates)
  const expiresWithinTimeframe = (dateStr: string | null | undefined, timeframe: TimeframeOption): boolean => {
    if (timeframe === 'all' || !dateStr) return true;
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    switch (timeframe) {
      case 'today':
        return date.toDateString() === now.toDateString();
      case '24h':
        return diffHours >= 0 && diffHours <= 24;
      case '3d':
        return diffHours >= 0 && diffHours <= 72;
      case '7d':
        return diffHours >= 0 && diffHours <= 168;
      default:
        return true;
    }
  };

  // Apply distance filter and calculate nearest unit (or distance to selected units)
  const totalPages = offersData?.totalPages || 1;
  const paginatedOffers = useMemo(() => {
    if (!offers) return [];
    
    // Find selected units if specific units are chosen
    const selectedUnits = selectedUnitIds.length > 0 
      ? units.filter(u => selectedUnitIds.includes(u.id.toString()))
      : [];
    
    // Default radius for counting units in range (can be overridden by maxUnitDistance filter)
    const rangeRadius = maxUnitDistance || 300;
    
    // Map offers with calculated nearest unit (from selected units or all)
    const offersWithDistance = offers.map((offer: any) => {
      let nearestDistance: number | null = null;
      let unitsInRange = 0;
      
      if (offer.pickupLat && offer.pickupLng) {
        // If specific units are selected, find nearest among selected
        if (selectedUnits.length > 0) {
          let minDistance = Infinity;
          
          for (const unit of selectedUnits) {
            if (unit.lat && unit.lng) {
              const distance = calculateDistance(
                offer.pickupLat,
                offer.pickupLng,
                unit.lat,
                unit.lng
              );
              
              if (distance < minDistance) {
                minDistance = distance;
              }
              // Count units within range
              if (distance <= rangeRadius) {
                unitsInRange++;
              }
            }
          }
          
          if (minDistance !== Infinity) {
            nearestDistance = minDistance;
          }
        } 
        // Otherwise find nearest unit from all available
        else if (units.length > 0) {
          let minDistance = Infinity;
          
          for (const unit of units) {
            if (unit.lat && unit.lng) {
              const distance = calculateDistance(
                offer.pickupLat,
                offer.pickupLng,
                unit.lat,
                unit.lng
              );
              
              if (distance < minDistance) {
                minDistance = distance;
              }
              // Count units within range
              if (distance <= rangeRadius) {
                unitsInRange++;
              }
            }
          }
          
          if (minDistance !== Infinity) {
            nearestDistance = minDistance;
          }
        }
      }
      
      return {
        ...offer,
        nearestUnit: nearestDistance,
        unitsInRange,
      };
    });
    
    // Apply all filters
    let filteredOffers = offersWithDistance;
    
    // Apply unit radius filter if specific units are selected
    if (selectedUnits.length > 0 && unitRadiusMiles > 0) {
      filteredOffers = filteredOffers.filter((offer: OfferWithBroker & { nearestUnit: number | null; unitsInRange: number }) => {
        if (!offer.pickupLat || !offer.pickupLng) return true;
        if (offer.nearestUnit === null) return false;
        return offer.nearestUnit <= unitRadiusMiles;
      });
    }
    // Apply global distance filter if configured (when no specific units selected)
    else if (distanceFilterMiles && distanceFilterMiles > 0) {
      filteredOffers = filteredOffers.filter((offer: OfferWithBroker & { nearestUnit: number | null; unitsInRange: number }) => {
        if (!offer.pickupLat || !offer.pickupLng) return true;
        if (offer.nearestUnit === null) return false;
        return offer.nearestUnit <= distanceFilterMiles;
      });
    }
    
    // Apply max unit distance filter - hide offers without nearby units
    if (maxUnitDistance !== null && maxUnitDistance > 0) {
      filteredOffers = filteredOffers.filter((offer: OfferWithBroker & { nearestUnit: number | null; unitsInRange: number }) => {
        // Hide offers without any nearby unit
        if (offer.nearestUnit === null) return false;
        // Hide offers where nearest unit is farther than max distance
        return offer.nearestUnit <= maxUnitDistance;
      });
    }
    
    // Apply vehicle type filter (case-insensitive comparison)
    console.log('[Filter Debug] vehicleTypes state:', vehicleTypes);
    if (vehicleTypes.length > 0) {
      const upperVehicleTypes = vehicleTypes.map(v => v.toUpperCase());
      console.log('[Filter Debug] Selected vehicle types:', upperVehicleTypes);
      console.log('[Filter Debug] Sample offer vehicleRequired values:', filteredOffers.slice(0, 5).map((o: any) => o.vehicleRequired));
      filteredOffers = filteredOffers.filter((offer: any) => 
        offer.vehicleRequired && upperVehicleTypes.includes(offer.vehicleRequired.toUpperCase())
      );
      console.log('[Filter Debug] After filter count:', filteredOffers.length);
    }
    
    // Apply timeframe filters
    if (createdTimeframe !== 'all') {
      filteredOffers = filteredOffers.filter((offer: any) => 
        isWithinTimeframe(offer.createdAt, createdTimeframe)
      );
    }
    
    if (postedTimeframe !== 'all') {
      filteredOffers = filteredOffers.filter((offer: any) => 
        isWithinTimeframe(offer.postedAt || offer.createdAt, postedTimeframe)
      );
    }
    
    if (expiresTimeframe !== 'all') {
      filteredOffers = filteredOffers.filter((offer: any) => 
        expiresWithinTimeframe(offer.pickupDate, expiresTimeframe)
      );
    }
    
    return filteredOffers;
  }, [offers, units, distanceFilterMiles, selectedUnitIds, unitRadiusMiles, maxUnitDistance, vehicleTypes, createdTimeframe, postedTimeframe, expiresTimeframe]);

  const handleCreateBid = (offer: OfferWithBroker) => {
    setSelectedOffer(offer);
    setBidModalOpen(true);
  };

  const handleReject = (offerId: number) => {
    console.log('Rejecting offer:', offerId);
    // TODO: Implement reject functionality
  };

  const handleRowClick = async (offer: Offer) => {
    // Find the full offer data from the current offers array
    const fullOffer = offers.find((o: OfferWithBroker) => o.id === offer.id);
    if (fullOffer) {
      setSelectedOfferDetail(fullOffer);
      
      // Mark as read in background
      try {
        await apiRequest('POST', `/api/offers/${offer.id}/mark-read`);
        // Invalidate offers query to refresh read status
        queryClient.invalidateQueries({ queryKey: ['/api/offers'] });
      } catch (err) {
        console.error('Failed to mark offer as read:', err);
      }
    }
  };

  const handleCloseSidebar = () => {
    setSelectedOfferDetail(null);
  };

  // Update selected offer detail if it changed in the offers array
  useEffect(() => {
    if (selectedOfferDetail) {
      const updatedOffer = offers.find((o: OfferWithBroker) => o.id === selectedOfferDetail.id);
      if (updatedOffer) {
        // Update only if the offer data actually changed
        if (JSON.stringify(updatedOffer) !== JSON.stringify(selectedOfferDetail)) {
          setSelectedOfferDetail(updatedOffer);
        }
      }
    }
  }, [offers, selectedOfferDetail]);

  // Listen for custom event from AI chat
  useEffect(() => {
    const handleOpenOfferDetail = (event: CustomEvent) => {
      const offer = event.detail as Offer;
      if (offer && offer.id) {
        const fullOffer = offers.find((o: OfferWithBroker) => o.id === offer.id);
        if (fullOffer) {
          setSelectedOfferDetail(fullOffer);
        }
      }
    };

    window.addEventListener('openOfferDetail', handleOpenOfferDetail as EventListener);
    
    return () => {
      window.removeEventListener('openOfferDetail', handleOpenOfferDetail as EventListener);
    };
  }, [offers]);

  if (offersLoading || unitsLoading) {
    return (
      <Box>
        <LoadingSpinner variant="skeleton" />
      </Box>
    );
  }

  if (offersError) {
    return (
      <Box>
        <Typography level="body-sm" sx={{ color: 'danger.500' }}>
          Failed to load offers. Please try again.
        </Typography>
      </Box>
    );
  }

  const columnLabels: Record<ColumnKey, string> = {
    broker: 'Broker',
    pickup: 'Pickup',
    delivery: 'Delivery',
    cargo: 'Vehicle',
    price: 'Price',
    distance: 'Trip',
    status: 'Status',
    nearestUnit: 'Match',
    created: 'Created',
    actions: 'Actions',
  };

  // Always get fresh offer data from the offers array to avoid stale state
  const currentOfferForSidebar = selectedOfferDetail 
    ? offers.find((o: OfferWithBroker) => o.id === selectedOfferDetail.id) || selectedOfferDetail
    : null;

  return (
    <>
      <PanelGroup direction="horizontal" style={{ height: '100%' }}>
        {/* Offer Detail Sidebar - Resizable */}
        {currentOfferForSidebar && (
          <>
            <Panel defaultSize={60} minSize={50} maxSize={80}>
              <Box sx={{ height: '100%', p: 1.5, overflowY: 'auto' }}>
                <OfferDetailSidebar
                  offer={currentOfferForSidebar}
                  onClose={handleCloseSidebar}
                />
              </Box>
            </Panel>
            <PanelResizeHandle style={{
              width: '8px',
              backgroundColor: 'transparent',
              cursor: 'col-resize',
              position: 'relative',
            }}>
              <div style={{
                position: 'absolute',
                left: '50%',
                top: 0,
                bottom: 0,
                width: '1px',
                backgroundColor: 'var(--joy-palette-divider)',
                transform: 'translateX(-50%)',
              }} />
            </PanelResizeHandle>
          </>
        )}
        
        {/* Table Content */}
        <Panel minSize={30}>
          <Box sx={{ height: '100%', overflowY: 'auto', p: selectedOfferDetail ? 1.5 : 0 }}>
            <MainCard border boxShadow>
              {/* Filters Section */}
              <Box sx={{ mb: 2, p: 2, bgcolor: 'background.level1', borderRadius: 'sm' }}>
                <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" sx={{ rowGap: 1.5 }}>
                  {/* Search - submits on Enter key */}
                  <Input
                    placeholder="Search city, state, or Unit#... (Enter to search)"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    startDecorator={<SearchIcon />}
                    endDecorator={
                      <IconButton 
                        size="sm" 
                        variant="soft" 
                        color="primary" 
                        onClick={handleSearchSubmit}
                        data-testid="button-search-submit"
                      >
                        <SearchIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    }
                    sx={{ minWidth: 300 }}
                    data-testid="input-search-offers"
                  />

                  {/* Broker Filter */}
                  <Select
                    value={brokerFilter}
                    onChange={(_, value) => setBrokerFilter(value || 'all')}
                    sx={{ minWidth: 180 }}
                    data-testid="select-broker-filter"
                  >
                    <Option value="all">All Brokers</Option>
                    
                    {/* My Favorites Option */}
                    {favoriteBrokers.length > 0 && (
                      <Option value="favorites">
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <StarIcon sx={{ fontSize: 14, color: 'warning.500' }} />
                          My Favorites
                        </Box>
                      </Option>
                    )}
                    
                    {/* Favorites Section */}
                    {favoriteBrokers.length > 0 && (
                      <>
                        <ListDivider />
                        <ListItem>
                          <Typography level="body-xs" sx={{ fontWeight: 600, color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <StarIcon sx={{ fontSize: 12, color: 'warning.500' }} />
                            Favorites
                          </Typography>
                        </ListItem>
                        {favoriteBrokers.map(broker => (
                          <Option key={`fav-${broker.id}`} value={broker.id.toString()}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <StarIcon sx={{ fontSize: 14, color: 'warning.500' }} />
                              {broker.name}
                            </Box>
                          </Option>
                        ))}
                        <ListDivider />
                      </>
                    )}
                    
                    {/* All Brokers */}
                    {allBrokers.length > 0 && (
                      <>
                        <ListItem>
                          <Typography level="body-xs" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                            All Brokers
                          </Typography>
                        </ListItem>
                        {allBrokers
                          .filter(b => !favoriteBrokers.some(f => f.id === b.id))
                          .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                          .map(broker => (
                            <Option key={broker.id} value={broker.id.toString()}>{broker.name}</Option>
                          ))}
                      </>
                    )}
                  </Select>

                  {/* Pickup State Filter (Multi-select) */}
                  <Select
                    multiple
                    value={pickupStates}
                    onChange={(_, value) => setPickupStates(value as string[])}
                    sx={{ minWidth: 180 }}
                    data-testid="select-pickup-states"
                    placeholder="Pickup States"
                    slotProps={{
                      listbox: {
                        sx: { maxHeight: 300 }
                      }
                    }}
                  >
                    {US_STATES.map(state => (
                      <Option key={state} value={state}>{state}</Option>
                    ))}
                  </Select>

                  {/* Delivery State Filter (Multi-select) */}
                  <Select
                    multiple
                    value={deliveryStates}
                    onChange={(_, value) => setDeliveryStates(value as string[])}
                    sx={{ minWidth: 180 }}
                    data-testid="select-delivery-states"
                    placeholder="Delivery States"
                    slotProps={{
                      listbox: {
                        sx: { maxHeight: 300 }
                      }
                    }}
                  >
                    {US_STATES.map(state => (
                      <Option key={state} value={state}>{state}</Option>
                    ))}
                  </Select>

                  {/* Clear Filters */}
                  <Button
                    variant="outlined"
                    color="neutral"
                    onClick={() => {
                      setSearchInput('');
                      setSearchQuery('');
                      setBrokerFilter('all');
                      setPickupStates([]);
                      setDeliveryStates([]);
                      setSelectedUnitIds([]);
                      setUnitRadiusMiles(100);
                      setVehicleTypes([]);
                      setCreatedTimeframe('all');
                      setPostedTimeframe('all');
                      setExpiresTimeframe('all');
                      setSelectedSavedFilterId(null);
                      setPage(1);
                    }}
                    data-testid="button-clear-filters"
                  >
                    Clear Filters
                  </Button>

                  {/* Saved Filters Dropdown */}
                  <Dropdown>
                    <MenuButton
                      slots={{ root: Button }}
                      slotProps={{ root: { variant: 'outlined', color: 'neutral', size: 'sm', startDecorator: <FolderOpenIcon /> } }}
                      data-testid="button-load-filter"
                    >
                      {selectedSavedFilterId ? savedFilters.find(f => f.id === selectedSavedFilterId)?.name || 'Load Filter' : 'Load Filter'}
                    </MenuButton>
                    <Menu placement="bottom-start" sx={{ minWidth: 200, maxHeight: 300, overflow: 'auto' }}>
                      {savedFilters.length === 0 ? (
                        <MenuItem disabled>No saved filters</MenuItem>
                      ) : (
                        savedFilters.map((filter) => (
                          <MenuItem
                            key={filter.id}
                            data-testid={`menu-item-filter-${filter.id}`}
                            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                          >
                            <Box 
                              onClick={() => applyFilter(filter)} 
                              sx={{ flex: 1, cursor: 'pointer' }}
                            >
                              {filter.name}
                            </Box>
                            <IconButton
                              size="sm"
                              variant="plain"
                              color="danger"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteFilterMutation.mutate(filter.id);
                              }}
                              data-testid={`button-delete-filter-${filter.id}`}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </MenuItem>
                        ))
                      )}
                    </Menu>
                  </Dropdown>

                  {/* Save Filter Button */}
                  <Button
                    variant="outlined"
                    color="primary"
                    size="sm"
                    startDecorator={<SaveIcon />}
                    onClick={() => setSaveFilterModalOpen(true)}
                    data-testid="button-save-filter"
                  >
                    Save Filter
                  </Button>

                  {/* Results Count */}
                  <Typography level="body-xs" sx={{ ml: 'auto', color: 'text.secondary' }}>
                    Showing {offers?.length || 0} of {total || 0} offers
                  </Typography>
                </Stack>
              </Box>

              {/* Team Filter + Unit Filter + Column Settings + Create Offer */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
                {/* Team Filter Toggle */}
                <Stack direction="row" spacing={0.5}>
                  <Button
                    size="sm"
                    variant={teamFilter === 'my_team' ? 'solid' : 'outlined'}
                    color={teamFilter === 'my_team' ? 'primary' : 'neutral'}
                    onClick={() => setTeamFilter('my_team')}
                    data-testid="button-my-team-filter"
                  >
                    My Team
                  </Button>
                  <Button
                    size="sm"
                    variant={teamFilter === 'all' ? 'solid' : 'outlined'}
                    color={teamFilter === 'all' ? 'primary' : 'neutral'}
                    onClick={() => setTeamFilter('all')}
                    data-testid="button-all-team-filter"
                  >
                    All
                  </Button>
                </Stack>

                {/* Unit Filter - Select specific units and radius (multi-select) */}
                <Stack direction="row" spacing={1} alignItems="center">
                  <Select
                    multiple
                    size="sm"
                    value={selectedUnitIds}
                    onChange={(_, value) => setSelectedUnitIds(value as string[])}
                    sx={{ minWidth: 140 }}
                    data-testid="select-unit-filter"
                    placeholder="All Units"
                    slotProps={{
                      listbox: { sx: { maxHeight: 300 } }
                    }}
                  >
                    {units.map(unit => (
                      <Option key={unit.id} value={unit.id.toString()}>
                        {unit.unitNumber}
                      </Option>
                    ))}
                  </Select>
                  {selectedUnitIds.length > 0 && (
                    <Input
                      size="sm"
                      type="number"
                      value={unitRadiusMiles}
                      onChange={(e) => setUnitRadiusMiles(Math.max(1, parseInt(e.target.value, 10) || 100))}
                      endDecorator={<Typography level="body-xs">mi</Typography>}
                      sx={{ width: 90 }}
                      data-testid="input-unit-radius"
                    />
                  )}
                </Stack>

                {/* Vehicle Type Filter (multi-select) */}
                <Select
                  multiple
                  size="sm"
                  value={vehicleTypes}
                  onChange={(_, value) => {
                    console.log('[Filter onChange] Vehicle types selected:', value);
                    setVehicleTypes(value as string[]);
                  }}
                  sx={{ minWidth: 140 }}
                  data-testid="select-vehicle-types"
                  placeholder="Vehicle Type"
                  slotProps={{
                    listbox: { sx: { maxHeight: 300 } }
                  }}
                >
                  <Option value="CARGO VAN">Cargo Van</Option>
                  <Option value="SPRINTER">Sprinter</Option>
                  <Option value="SMALL STRAIGHT">Small Straight</Option>
                  <Option value="LARGE STRAIGHT">Large Straight</Option>
                  <Option value="53 DRY VAN">53 Dry Van</Option>
                  <Option value="STRAIGHT">Straight</Option>
                </Select>

                {/* Max Unit Distance Filter - hide offers without nearby units */}
                <Input
                  size="sm"
                  type="number"
                  placeholder="Max mi"
                  value={maxUnitDistance ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '' || val === null) {
                      setMaxUnitDistance(null);
                    } else {
                      setMaxUnitDistance(Math.max(1, parseInt(val, 10) || 0));
                    }
                  }}
                  startDecorator={<LocalShippingRoundedIcon sx={{ fontSize: 16 }} />}
                  endDecorator={<Typography level="body-xs">mi</Typography>}
                  sx={{ width: 100 }}
                  data-testid="input-max-unit-distance"
                />

                {/* Created Timeframe Filter */}
                <Select
                  size="sm"
                  value={createdTimeframe}
                  onChange={(_, value) => setCreatedTimeframe((value as TimeframeOption) || 'all')}
                  sx={{ minWidth: 100 }}
                  data-testid="select-created-timeframe"
                >
                  <Option value="all">Created: All</Option>
                  <Option value="today">Today</Option>
                  <Option value="24h">Last 24h</Option>
                  <Option value="3d">Last 3 days</Option>
                  <Option value="7d">Last 7 days</Option>
                </Select>

                {/* Posted Timeframe Filter */}
                <Select
                  size="sm"
                  value={postedTimeframe}
                  onChange={(_, value) => setPostedTimeframe((value as TimeframeOption) || 'all')}
                  sx={{ minWidth: 100 }}
                  data-testid="select-posted-timeframe"
                >
                  <Option value="all">Posted: All</Option>
                  <Option value="today">Today</Option>
                  <Option value="24h">Last 24h</Option>
                  <Option value="3d">Last 3 days</Option>
                  <Option value="7d">Last 7 days</Option>
                </Select>

                {/* Expires Timeframe Filter */}
                <Select
                  size="sm"
                  value={expiresTimeframe}
                  onChange={(_, value) => setExpiresTimeframe((value as TimeframeOption) || 'all')}
                  sx={{ minWidth: 100 }}
                  data-testid="select-expires-timeframe"
                >
                  <Option value="all">Expires: All</Option>
                  <Option value="today">Today</Option>
                  <Option value="24h">Next 24h</Option>
                  <Option value="3d">Next 3 days</Option>
                  <Option value="7d">Next 7 days</Option>
                </Select>

                {/* Column Settings Button */}
                <Box sx={{ position: 'relative' }}>
                <Tooltip title="Column Settings">
                  <IconButton
                    data-testid="button-column-settings"
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSettingsAnchor(settingsAnchor ? null : e.currentTarget);
                    }}
                  >
                    <SettingsIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                {settingsAnchor && (
                  <>
                    <Box
                      onClick={() => setSettingsAnchor(null)}
                      sx={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        zIndex: 1000,
                      }}
                    />
                    <Sheet
                      variant="outlined"
                      sx={{
                        position: 'fixed',
                        top: settingsAnchor.getBoundingClientRect().bottom + 8,
                        left: settingsAnchor.getBoundingClientRect().left,
                        p: 2,
                        minWidth: 200,
                        borderRadius: 'md',
                        boxShadow: 'lg',
                        zIndex: 1001,
                      }}
                    >
                      <Typography level="body-sm" sx={{ mb: 1, fontWeight: 600 }}>
                        Show/Hide & Reorder Columns
                      </Typography>
                      <Typography level="body-xs" sx={{ mb: 1, color: 'text.secondary' }}>
                        Drag to reorder
                      </Typography>
                      <List size="sm">
                        {columnOrder
                          .filter(col => col !== 'actions')
                          .map((column) => (
                          <ListItem 
                            key={column}
                            draggable
                            onDragStart={() => handleDragStart(column)}
                            onDragOver={(e) => handleDragOver(e, column)}
                            onDrop={(e) => handleDrop(e, column)}
                            onDragEnd={handleDragEnd}
                            sx={{
                              cursor: 'grab',
                              opacity: draggedColumn === column ? 0.5 : 1,
                              bgcolor: draggedColumn && draggedColumn !== column ? 'background.level2' : 'transparent',
                              borderRadius: 'sm',
                              transition: 'background-color 0.2s',
                              '&:hover': {
                                bgcolor: 'background.level1',
                              },
                            }}
                          >
                            <ListItemDecorator sx={{ minWidth: 24 }}>
                              <DragIndicatorIcon sx={{ fontSize: 16, color: 'text.tertiary' }} />
                            </ListItemDecorator>
                            <ListItemButton
                              onClick={() => toggleColumn(column)}
                              data-testid={`menu-item-column-${column}`}
                              sx={{ pl: 0 }}
                            >
                              <ListItemDecorator>
                                <Checkbox
                                  size="sm"
                                  checked={visibleColumns.includes(column)}
                                />
                              </ListItemDecorator>
                              {columnLabels[column]}
                            </ListItemButton>
                          </ListItem>
                        ))}
                      </List>
                    </Sheet>
                  </>
                )}
                </Box>

                {/* Create Offer Button */}
                <Button
                  size="sm"
                  variant="soft"
                  color="success"
                  onClick={() => setCreateOfferModalOpen(true)}
                  data-testid="button-create-offer"
                >
                  + Create Offer
                </Button>
              </Box>

        <Box sx={{ overflowX: 'auto' }}>
          <Table stickyHeader hoverRow sx={{ borderRadius: 'md', tableLayout: 'fixed', minWidth: 1000 }}>
            <thead>
              <tr>
                {orderedVisibleColumns.map(column => renderColumnHeader(column, columnLabels[column]))}
              </tr>
            </thead>
            <tbody>
              {paginatedOffers.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length} style={{ textAlign: 'center', padding: '40px' }}>
                    <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                      No offers available
                    </Typography>
                  </td>
                </tr>
              ) : (
                paginatedOffers.map((offer: OfferWithBroker & { nearestUnit: number | null; unitsInRange: number }) => {
                  const isHighlighted = highlightedOfferIds.has(offer.id);
                  const isUnread = !(offer as any).isReadByCurrentUser;
                  const hasBid = offer.status === 'bidding';
                  
                  // Determine background color: new offers (green) > bidding (light orange) > normal
                  let rowBgColor = 'transparent';
                  if (isHighlighted) {
                    rowBgColor = 'rgba(76, 175, 80, 0.2)'; // green for new
                  } else if (hasBid) {
                    rowBgColor = 'rgba(255, 152, 0, 0.15)'; // light orange for bidding
                  }
                  
                  return (
                    <tr 
                      key={offer.id} 
                      data-testid={`row-offer-${offer.id}`}
                      onClick={() => handleRowClick(offer)}
                      style={{ 
                        cursor: 'pointer',
                        backgroundColor: rowBgColor,
                        transition: 'background-color 0.5s ease-out',
                        fontWeight: isUnread ? 600 : 400, // Bold before viewing, normal after
                        color: '#1a1a1a', // black text for better visibility
                      }}
                    >
                      {orderedVisibleColumns.map(column => renderBodyCell(column, offer))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </Box>

        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mt: 2, px: 2, pb: 2 }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              {offers && offers.length > 0 ? (
                <>
                  Showing {(page - 1) * pageSize + 1}-
                  {Math.min(page * pageSize, offers.length)} of {offers.length} offers
                </>
              ) : (
                'No offers available'
              )}
            </Typography>
            <Select
              data-testid="select-page-size"
              size="sm"
              value={pageSize}
              onChange={(_, value) => {
                if (value) {
                  setPageSize(value as number);
                  setPage(1);
                }
              }}
              sx={{ minWidth: 80 }}
            >
              {pageSizeOptions.map((size) => (
                <Option key={size} value={size} data-testid={`option-page-size-${size}`}>
                  {size}
                </Option>
              ))}
            </Select>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>per page</Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            <IconButton
              data-testid="button-prev-page"
              size="sm"
              variant="outlined"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <KeyboardArrowLeftRoundedIcon />
            </IconButton>
            <Typography level="body-sm" sx={{ px: 2, py: 1 }}>
              Page {page} of {totalPages || 1}
            </Typography>
            <IconButton
              data-testid="button-next-page"
              size="sm"
              variant="outlined"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              <KeyboardArrowRightRoundedIcon />
            </IconButton>
          </Stack>
        </Stack>
      </MainCard>
            </Box>
          </Panel>
        </PanelGroup>

      {/* Bid Modal */}
      {selectedOffer && (
        <CreateBidModal
          open={bidModalOpen}
          onClose={() => setBidModalOpen(false)}
          offerId={String(selectedOffer.id)}
          offerRoute={`${selectedOffer.pickupAddress} → ${selectedOffer.deliveryAddress}`}
        />
      )}

      {/* Create Offer Modal */}
      <CreateOfferModal
        open={createOfferModalOpen}
        onClose={() => setCreateOfferModalOpen(false)}
      />
      
      {/* Backdrop for closing sidebar */}
      {selectedOfferDetail && (
        <Box
          onClick={handleCloseSidebar}
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            zIndex: 999,
            display: { xs: 'block', md: 'none' },
          }}
          data-testid="backdrop-close-sidebar"
        />
      )}

      {/* Save Filter Modal */}
      <Modal open={saveFilterModalOpen} onClose={() => setSaveFilterModalOpen(false)}>
        <ModalDialog sx={{ minWidth: 300 }}>
          <ModalClose />
          <Typography level="h4" sx={{ mb: 2 }}>Save Filter</Typography>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (saveFilterName.trim()) {
              saveFilterMutation.mutate({
                name: saveFilterName.trim(),
                filterData: getCurrentFilterState(),
              });
            }
          }}>
            <FormControl sx={{ mb: 2 }}>
              <FormLabel>Filter Name</FormLabel>
              <Input
                value={saveFilterName}
                onChange={(e) => setSaveFilterName(e.target.value)}
                placeholder="Enter filter name"
                data-testid="input-filter-name"
                autoFocus
              />
            </FormControl>
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button 
                variant="outlined" 
                color="neutral" 
                onClick={() => setSaveFilterModalOpen(false)}
                data-testid="button-cancel-save-filter"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                loading={saveFilterMutation.isPending}
                disabled={!saveFilterName.trim()}
                data-testid="button-confirm-save-filter"
              >
                Save
              </Button>
            </Stack>
          </form>
        </ModalDialog>
      </Modal>
    </>
  );
}
