import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation, Link } from 'wouter';
import {
  Box,
  Typography,
  Stack,
  Table,
  Chip,
  IconButton,
  Tooltip,
  Sheet,
  Input,
  Select,
  Option,
  Button,
  Menu,
  MenuItem,
  Dropdown,
  MenuButton,
  Modal,
  ModalDialog,
  ModalClose,
  Textarea,
  FormControl,
  FormLabel,
  Checkbox,
} from '@mui/joy';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import SearchIcon from '@mui/icons-material/Search';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import GpsFixedRoundedIcon from '@mui/icons-material/GpsFixedRounded';
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded';
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import MainCard from '@/components/common/MainCard';
import { formatInTimeZone } from 'date-fns-tz';
import { apiRequest, queryClient } from '@/lib/queryClient';
import boxTruckIcon from '../../../attached_assets/Box_1764331130579.png';
import vanIcon from '../../../attached_assets/VAN_1764331130580.png';
import smallStraightIcon from '../../../attached_assets/Small Straight_1764331130580.png';
import pickupIcon from '../../../attached_assets/Pickup_1764331130580.png';

const vehicleTypeIcons: Record<string, string> = {
  box_truck: boxTruckIcon,
  cargo_van: vanIcon,
  sprinter_van: vanIcon,
  small_straight_truck: smallStraightIcon,
  large_straight_truck: smallStraightIcon,
  pickup_truck: pickupIcon,
};

const statusConfig: Record<string, { label: string; color: 'primary' | 'warning' | 'success' | 'neutral' | 'danger' }> = {
  locked: { label: 'Locked', color: 'neutral' },
  not_available: { label: 'Not Available', color: 'danger' },
  available: { label: 'Available', color: 'success' },
  in_bid: { label: 'In Bid', color: 'warning' },
  on_load: { label: 'On Load', color: 'primary' },
};

interface Unit {
  id: number;
  unitNumber: string;
  status: string;
  source: string | null;
  notes: string | null;
  notesUpdatedAt: string | null;
  currentDriverId: number | null;
  currentVehicleId: number | null;
  responsibleDispatcherId: number | null;
  lastBidAt: string | null;
  createdAt: string;
  updatedAt: string;
  // Joined data - Driver
  driverFirstName: string | null;
  driverLastName: string | null;
  driverPhone: string | null;
  driverStatus: string | null;
  // Joined data - Vehicle
  vehicleVin: string | null;
  vehicleMake: string | null;
  vehicleModel: string | null;
  vehicleYear: number | null;
  vehiclePlateNumber: string | null;
  vehicleType: string | null;
  vehicleSize: string | null;
  vehiclePayloadLbs: number | null;
  // GPS data
  lat: number | null;
  lng: number | null;
  location: string | null;
  gpsUpdatedBy: string | null;
  gpsUpdatedAt: string | null;
  gpsUpdatedByType: 'dispatcher' | 'driver' | null;
  // Responsible dispatcher
  responsibleDispatcherName: string | null;
}

export default function Units() {
  const [, setLocation] = useLocation();
  const [page, setPage] = useState(1);
  
  // Filter states - load from localStorage
  const [searchInput, setSearchInput] = useState(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('unitsSearchQuery') || '';
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('unitsSearchQuery') || '';
  });
  const [statusFilter, setStatusFilter] = useState<string>(() => {
    if (typeof window === 'undefined') return 'all';
    return localStorage.getItem('unitsStatusFilter') || 'all';
  });
  const [freshGpsOnly, setFreshGpsOnly] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('unitsFreshGpsOnly') === 'true';
  });
  
  // Inline editing state for Notes
  const [editingUnitId, setEditingUnitId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  
  // Inline editing state for Unit Name
  const [editingNameUnitId, setEditingNameUnitId] = useState<number | null>(null);
  const [editNameValue, setEditNameValue] = useState<string>('');
  const [savingNameUnitId, setSavingNameUnitId] = useState<number | null>(null);
  
  // Chat modal state
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<{ name: string; id: number } | null>(null);
  const [chatSubject, setChatSubject] = useState('');
  const [chatMessage, setChatMessage] = useState('');
  
  const pageSize = 20;

  // Handle search submission (Enter key or button click)
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);
    localStorage.setItem('unitsSearchQuery', searchInput);
  };

  // Handle search input key press
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearchSubmit();
    }
  };

  // Save filters to localStorage
  useEffect(() => {
    localStorage.setItem('unitsStatusFilter', statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    localStorage.setItem('unitsFreshGpsOnly', String(freshGpsOnly));
  }, [freshGpsOnly]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, freshGpsOnly]);

  // Build query params for API
  const queryParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (statusFilter !== 'all') {
      params.status = statusFilter;
    }
    if (searchQuery.trim()) {
      params.search = searchQuery.trim();
    }
    return new URLSearchParams(params).toString();
  }, [statusFilter, searchQuery]);

  // Load units from API with aggressive caching for instant subsequent loads
  const { data, isLoading, error } = useQuery<{ units: Unit[] }>({
    queryKey: ['/api/units', queryParams],
    queryFn: async () => {
      const url = queryParams ? `/api/units?${queryParams}` : '/api/units';
      const response = await fetch(url, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch units');
      return response.json();
    },
    // Aggressive caching - data considered fresh for 5 minutes (synced with GPS updates)
    staleTime: 5 * 60 * 1000,        // Data fresh for 5 minutes
    gcTime: 10 * 60 * 1000,           // Keep in cache for 10 minutes (renamed from cacheTime in v5)
    refetchInterval: 5 * 60 * 1000,   // Background refetch every 5 minutes
    refetchOnMount: false,            // Don't refetch on every component mount
    refetchOnWindowFocus: false,      // Don't refetch when window regains focus
  });

  const units = data?.units || [];

  // Filter units by fresh GPS (last hour)
  const filteredUnits = useMemo(() => {
    if (!freshGpsOnly) return units;
    
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000); // 1 hour ago
    
    return units.filter(unit => {
      if (!unit.gpsUpdatedAt) return false;
      const gpsUpdateTime = new Date(unit.gpsUpdatedAt);
      return gpsUpdateTime >= oneHourAgo;
    });
  }, [units, freshGpsOnly]);

  // Mutation for updating notes with optimistic update for instant UI feedback
  const updateNotesMutation = useMutation({
    mutationFn: async ({ unitId, notes }: { unitId: number; notes: string }) => {
      return await apiRequest('PATCH', `/api/units/${unitId}/notes`, { notes });
    },
    // Optimistic update - update UI immediately before server response
    onMutate: async ({ unitId, notes }) => {
      // Cancel any outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: ['/api/units'] });

      // Snapshot the previous value for rollback on error
      const previousData = queryClient.getQueryData<{ units: Unit[] }>(['/api/units', queryParams]);

      // Optimistically update UI
      queryClient.setQueryData<{ units: Unit[] }>(['/api/units', queryParams], (old) => {
        if (!old) return old;
        return {
          ...old,
          units: old.units.map((unit) =>
            unit.id === unitId
              ? { ...unit, notes, notesUpdatedAt: new Date().toISOString() }
              : unit
          ),
        };
      });

      // Return context with snapshot for potential rollback
      return { previousData };
    },
    onSuccess: () => {
      // Invalidate to refetch fresh data from server (confirms optimistic update)
      queryClient.invalidateQueries({ queryKey: ['/api/units'], exact: false });
      setEditingUnitId(null);
      setEditValue('');
    },
    onError: (err, variables, context) => {
      // Rollback optimistic update on error
      if (context?.previousData) {
        queryClient.setQueryData(['/api/units', queryParams], context.previousData);
      }
    },
  });

  // Mutation for updating status with optimistic update
  const updateStatusMutation = useMutation({
    mutationFn: async ({ unitId, status }: { unitId: number; status: string }) => {
      return await apiRequest('PATCH', `/api/units/${unitId}`, { status });
    },
    onMutate: async ({ unitId, status }) => {
      await queryClient.cancelQueries({ queryKey: ['/api/units'] });
      const previousData = queryClient.getQueryData<{ units: Unit[] }>(['/api/units', queryParams]);
      
      queryClient.setQueryData<{ units: Unit[] }>(['/api/units', queryParams], (old) => {
        if (!old) return old;
        return {
          ...old,
          units: old.units.map((unit) =>
            unit.id === unitId ? { ...unit, status } : unit
          ),
        };
      });
      
      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(['/api/units', queryParams], context.previousData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units'], exact: false });
    },
  });

  // Mutation for updating unit name with optimistic update
  const updateUnitNameMutation = useMutation({
    mutationFn: async ({ unitId, unitNumber }: { unitId: number; unitNumber: string }) => {
      return await apiRequest('PATCH', `/api/units/${unitId}/unit-number`, { unitNumber });
    },
    onMutate: async ({ unitId, unitNumber }) => {
      await queryClient.cancelQueries({ queryKey: ['/api/units'] });
      const previousData = queryClient.getQueryData<{ units: Unit[] }>(['/api/units', queryParams]);
      
      queryClient.setQueryData<{ units: Unit[] }>(['/api/units', queryParams], (old) => {
        if (!old) return old;
        return {
          ...old,
          units: old.units.map((unit) =>
            unit.id === unitId ? { ...unit, unitNumber } : unit
          ),
        };
      });
      
      return { previousData };
    },
    onSuccess: () => {
      setEditingNameUnitId(null);
      setEditNameValue('');
      setSavingNameUnitId(null);
    },
    onError: (err, variables, context) => {
      setSavingNameUnitId(null);
      if (context?.previousData) {
        queryClient.setQueryData(['/api/units', queryParams], context.previousData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units'], exact: false });
    },
  });

  // Client-side pagination
  const paginatedUnits = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return filteredUnits.slice(start, end);
  }, [filteredUnits, page, pageSize]);

  const totalPages = Math.ceil(filteredUnits.length / pageSize);

  const handleClearFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setStatusFilter('all');
    setFreshGpsOnly(false);
    setPage(1);
    localStorage.removeItem('unitsSearchQuery');
    localStorage.setItem('unitsStatusFilter', 'all');
    localStorage.setItem('unitsFreshGpsOnly', 'false');
  };

  const hasActiveFilters = searchQuery.trim() !== '' || statusFilter !== 'all' || freshGpsOnly;

  // Handlers for inline editing of Unit Name
  const handleUnitNameClick = (unit: Unit) => {
    setEditingNameUnitId(unit.id);
    setEditNameValue(unit.unitNumber);
    setSavingNameUnitId(null);
  };

  const handleUnitNameSave = (unitId: number) => {
    // Prevent double-save
    if (savingNameUnitId === unitId) return;
    
    if (editNameValue.trim()) {
      setSavingNameUnitId(unitId);
      updateUnitNameMutation.mutate({ unitId, unitNumber: editNameValue.trim() });
    } else {
      handleUnitNameCancel();
    }
  };

  const handleUnitNameCancel = () => {
    setEditingNameUnitId(null);
    setEditNameValue('');
    setSavingNameUnitId(null);
  };

  const handleUnitNameKeyDown = (e: React.KeyboardEvent, unitId: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleUnitNameSave(unitId);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleUnitNameCancel();
    }
  };

  const handleUnitNameBlur = (unitId: number) => {
    // Delay to allow Enter key handler to complete first
    setTimeout(() => {
      if (editingNameUnitId === unitId && savingNameUnitId !== unitId) {
        handleUnitNameSave(unitId);
      }
    }, 150);
  };

  // Handlers for inline editing
  const handleNotesClick = (unit: Unit) => {
    setEditingUnitId(unit.id);
    setEditValue(unit.notes || '');
  };

  const handleNotesSave = (unitId: number) => {
    updateNotesMutation.mutate({ unitId, notes: editValue });
  };

  const handleNotesCancel = () => {
    setEditingUnitId(null);
    setEditValue('');
  };

  const handleNotesKeyDown = (e: React.KeyboardEvent, unitId: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleNotesSave(unitId);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleNotesCancel();
    }
  };

  const handleNotesBlur = (unitId: number) => {
    // Save on blur (when clicking away)
    setTimeout(() => {
      if (editingUnitId === unitId) {
        handleNotesSave(unitId);
      }
    }, 100);
  };

  const handleStatusChange = (unitId: number, newStatus: string) => {
    updateStatusMutation.mutate({ unitId, status: newStatus });
  };

  const handleOpenChat = (driverName: string, driverId: number) => {
    setSelectedDriver({ name: driverName, id: driverId });
    setChatSubject('');
    setChatMessage('');
    setChatModalOpen(true);
  };

  const handleCloseChat = () => {
    setChatModalOpen(false);
    setSelectedDriver(null);
    setChatSubject('');
    setChatMessage('');
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="danger">Error loading units</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={3}>
        {/* Header */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Box>
            <Typography level="h2" data-testid="page-title">
              Units
            </Typography>
            <Typography level="body-sm" sx={{ color: 'text.secondary', mt: 0.5 }}>
              Manage fleet positions and assignments
            </Typography>
          </Box>
          <Button
            data-testid="button-add-unit"
            startDecorator={<AddRoundedIcon />}
            onClick={() => setLocation('/units/new')}
          >
            Add Unit
          </Button>
        </Stack>

        {/* Filters */}
        <MainCard>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Input
              data-testid="input-search"
              placeholder="Search by unit#, driver, VIN... (Enter to search)"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              startDecorator={<SearchIcon />}
              endDecorator={
                <Stack direction="row" spacing={0.5}>
                  {searchInput && (
                    <IconButton
                      size="sm"
                      variant="plain"
                      onClick={() => {
                        setSearchInput('');
                        setSearchQuery('');
                        localStorage.removeItem('unitsSearchQuery');
                      }}
                      data-testid="button-clear-search"
                    >
                      <CloseRoundedIcon />
                    </IconButton>
                  )}
                  <IconButton
                    size="sm"
                    variant="soft"
                    color="primary"
                    onClick={handleSearchSubmit}
                    data-testid="button-search-submit"
                  >
                    <SearchIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Stack>
              }
              sx={{ flexGrow: 1 }}
            />
            <Select
              data-testid="select-status-filter"
              value={statusFilter}
              onChange={(_, value) => setStatusFilter(value || 'all')}
              startDecorator={<FilterAltIcon />}
              sx={{ minWidth: 200 }}
            >
              <Option value="all">All Statuses</Option>
              <Option value="available">Available</Option>
              <Option value="in_bid">In Bid</Option>
              <Option value="on_load">On Load</Option>
              <Option value="maintenance">Maintenance</Option>
              <Option value="inactive">Inactive</Option>
            </Select>
            <Checkbox
              data-testid="checkbox-fresh-gps"
              label="Fresh GPS (last hour)"
              checked={freshGpsOnly}
              onChange={(e) => setFreshGpsOnly(e.target.checked)}
              sx={{ 
                minWidth: 200,
                alignItems: 'center',
              }}
            />
            {hasActiveFilters && (
              <Button
                variant="outlined"
                color="neutral"
                onClick={handleClearFilters}
                data-testid="button-clear-filters"
              >
                Clear Filters
              </Button>
            )}
          </Stack>
        </MainCard>

        {/* Units Table */}
        <MainCard>
          <Sheet sx={{ overflow: 'auto' }}>
            <Table
              data-testid="units-table"
              stickyHeader
              hoverRow
              sx={{
                '--Table-headerUnderlineThickness': '1px',
                '--TableCell-paddingY': '8px',
                minWidth: 1100,
              }}
            >
              <thead>
                <tr>
                  <th style={{ width: 180 }}>UNIT ID</th>
                  <th style={{ width: 150 }}>VEHICLE</th>
                  <th style={{ width: 250 }}>LOCATION</th>
                  <th style={{ width: 120 }}>STATUS</th>
                  <th style={{ width: 140 }}>RESPONSIBLE</th>
                  <th>NOTE</th>
                  <th style={{ width: 100, textAlign: 'center' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUnits.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>
                      <Typography level="body-md" sx={{ color: 'text.secondary' }}>
                        {hasActiveFilters ? 'No units match your filters' : 'No units found. Create your first unit to get started.'}
                      </Typography>
                    </td>
                  </tr>
                ) : (
                  paginatedUnits.map((unit) => {
                    const statusInfo = statusConfig[unit.status] || { label: unit.status, color: 'neutral' as const };
                    const driverName = unit.driverFirstName && unit.driverLastName
                      ? `${unit.driverFirstName} ${unit.driverLastName}`
                      : null;
                    const vehicleType = unit.vehicleType
                      ? unit.vehicleType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                      : null;

                    return (
                      <tr key={unit.id} data-testid={`unit-row-${unit.id}`}>
                        {/* UNIT ID Column - Driver name + Unit# + capacity */}
                        <td>
                          <Box>
                            <Stack direction="row" alignItems="center" spacing={0.5}>
                              <Typography
                                level="body-sm"
                                fontWeight="lg"
                                sx={{ color: 'primary.plainColor' }}
                                data-testid={`unit-driver-${unit.id}`}
                              >
                                {driverName || 'Unassigned'}
                              </Typography>
                              {unit.source === 'crm2' && (
                                <Tooltip title="Managed by HR Platform">
                                  <Chip
                                    size="sm"
                                    variant="soft"
                                    color="primary"
                                    startDecorator={<BusinessRoundedIcon sx={{ fontSize: 12 }} />}
                                    sx={{ '--Chip-minHeight': '18px', fontSize: '0.65rem' }}
                                  >
                                    HR
                                  </Chip>
                                </Tooltip>
                              )}
                            </Stack>
                            {editingNameUnitId === unit.id ? (
                              <Input
                                size="sm"
                                value={editNameValue}
                                onChange={(e) => setEditNameValue(e.target.value)}
                                onKeyDown={(e) => handleUnitNameKeyDown(e, unit.id)}
                                onBlur={() => handleUnitNameBlur(unit.id)}
                                autoFocus
                                sx={{ 
                                  minWidth: 80, 
                                  maxWidth: 120,
                                  '--Input-minHeight': '24px',
                                  fontSize: '0.75rem',
                                }}
                                data-testid={`input-unit-name-${unit.id}`}
                              />
                            ) : (
                              <Tooltip title="Double-click to edit" placement="top">
                                <Typography
                                  level="body-xs"
                                  sx={{ 
                                    color: 'text.tertiary',
                                    cursor: 'pointer',
                                    '&:hover': {
                                      color: 'primary.plainColor',
                                      textDecoration: 'underline',
                                    }
                                  }}
                                  onDoubleClick={() => handleUnitNameClick(unit)}
                                  data-testid={`unit-number-${unit.id}`}
                                >
                                  #{unit.unitNumber}
                                  {unit.vehiclePayloadLbs && ` • ${unit.vehiclePayloadLbs.toLocaleString()} lbs`}
                                </Typography>
                              </Tooltip>
                            )}
                          </Box>
                        </td>

                        {/* VEHICLE Column - Type + Size */}
                        <td>
                          {vehicleType ? (
                            <Stack direction="row" spacing={1} alignItems="center">
                              {unit.vehicleType && vehicleTypeIcons[unit.vehicleType] && (
                                <img
                                  src={vehicleTypeIcons[unit.vehicleType]}
                                  alt={vehicleType}
                                  style={{ width: '18px', height: '18px', objectFit: 'contain' }}
                                />
                              )}
                              <Box>
                                <Typography level="body-sm" fontWeight="md">
                                  {vehicleType}
                                </Typography>
                                {unit.vehicleSize && (
                                  <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                    {unit.vehicleSize} in
                                  </Typography>
                                )}
                              </Box>
                            </Stack>
                          ) : (
                            <Typography level="body-sm" sx={{ color: 'text.tertiary', fontStyle: 'italic' }}>
                              Not assigned
                            </Typography>
                          )}
                        </td>

                        {/* LOCATION Column - Address + GPS timestamp (clickable) */}
                        <td>
                          {unit.location ? (
                            <Box>
                              {unit.currentVehicleId ? (
                                <Link
                                  href={`/vehicles/${unit.currentVehicleId}#vehicle-location`}
                                  style={{ textDecoration: 'none', cursor: 'pointer' }}
                                  data-testid={`location-link-${unit.id}`}
                                >
                                  <Typography
                                    level="body-sm"
                                    sx={{
                                      color: 'primary.plainColor',
                                      '&:hover': {
                                        textDecoration: 'underline',
                                      },
                                    }}
                                  >
                                    {unit.location}
                                  </Typography>
                                </Link>
                              ) : (
                                <Typography
                                  level="body-sm"
                                  sx={{ color: 'primary.plainColor' }}
                                >
                                  {unit.location}
                                </Typography>
                              )}
                              {unit.gpsUpdatedAt && unit.gpsUpdatedBy && (
                                <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                  {formatInTimeZone(
                                    new Date(unit.gpsUpdatedAt),
                                    'America/New_York',
                                    'hh:mma MM/dd/yyyy'
                                  )}
                                  , by {unit.gpsUpdatedBy}
                                </Typography>
                              )}
                            </Box>
                          ) : (
                            <Typography level="body-sm" sx={{ color: 'text.tertiary', fontStyle: 'italic' }}>
                              No location
                            </Typography>
                          )}
                        </td>

                        {/* STATUS Column - Clickable badge with dropdown */}
                        <td>
                          <Dropdown>
                            <MenuButton
                              slots={{ root: Chip }}
                              slotProps={{
                                root: {
                                  size: 'sm',
                                  color: statusInfo.color,
                                  'data-testid': `unit-status-${unit.id}`,
                                },
                              }}
                            >
                              {statusInfo.label}
                            </MenuButton>
                            <Menu>
                              <MenuItem
                                onClick={() => handleStatusChange(unit.id, 'available')}
                                data-testid={`status-option-available-${unit.id}`}
                              >
                                Available
                              </MenuItem>
                              <MenuItem
                                onClick={() => handleStatusChange(unit.id, 'on_load')}
                                data-testid={`status-option-on_load-${unit.id}`}
                              >
                                On Load
                              </MenuItem>
                              <MenuItem
                                onClick={() => handleStatusChange(unit.id, 'locked')}
                                data-testid={`status-option-locked-${unit.id}`}
                              >
                                Locked
                              </MenuItem>
                              <MenuItem
                                onClick={() => handleStatusChange(unit.id, 'not_available')}
                                data-testid={`status-option-not_available-${unit.id}`}
                              >
                                Not Available
                              </MenuItem>
                              <MenuItem
                                disabled
                                sx={{ fontStyle: 'italic', color: 'text.tertiary' }}
                              >
                                In Bid (auto-clears)
                              </MenuItem>
                            </Menu>
                          </Dropdown>
                        </td>

                        {/* RESPONSIBLE Column - Dispatcher name */}
                        <td>
                          {unit.responsibleDispatcherName ? (
                            <Typography level="body-sm">
                              {unit.responsibleDispatcherName}
                            </Typography>
                          ) : (
                            <Typography level="body-sm" sx={{ color: 'text.tertiary', fontStyle: 'italic' }}>
                              Not assigned
                            </Typography>
                          )}
                        </td>
                        <td>
                          {editingUnitId === unit.id ? (
                            <Input
                              autoFocus
                              size="sm"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value.slice(0, 120))}
                              onKeyDown={(e) => handleNotesKeyDown(e, unit.id)}
                              onBlur={() => handleNotesBlur(unit.id)}
                              placeholder="Add notes (max 120 chars)"
                              slotProps={{
                                input: {
                                  maxLength: 120,
                                },
                              }}
                              data-testid={`input-notes-${unit.id}`}
                            />
                          ) : (
                            <Tooltip
                              title={
                                <Box>
                                  <Typography level="body-sm" sx={{ mb: 0.5 }}>
                                    {unit.notes || 'No notes'}
                                  </Typography>
                                  {unit.notesUpdatedAt && (
                                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                      Last edited: {formatInTimeZone(
                                        new Date(unit.notesUpdatedAt),
                                        'America/New_York',
                                        'MMM d, yyyy h:mm a zzz'
                                      )}
                                    </Typography>
                                  )}
                                </Box>
                              }
                              placement="top"
                            >
                              <Typography
                                level="body-sm"
                                onClick={() => handleNotesClick(unit)}
                                data-testid={`text-notes-${unit.id}`}
                                sx={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  maxWidth: 200,
                                  cursor: 'pointer',
                                  color: unit.notes ? 'text.primary' : 'text.tertiary',
                                  fontStyle: unit.notes ? 'normal' : 'italic',
                                  '&:hover': {
                                    textDecoration: 'underline',
                                  },
                                }}
                              >
                                {unit.notes || 'Click to add notes'}
                              </Typography>
                            </Tooltip>
                          )}
                        </td>
                        {/* ACTIONS Column - Arrow + Email */}
                        <td style={{ textAlign: 'center' }}>
                          <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'center' }}>
                            <Tooltip title="Message driver">
                              <IconButton
                                size="sm"
                                variant="plain"
                                onClick={() => driverName && handleOpenChat(driverName, unit.currentDriverId!)}
                                disabled={!driverName}
                                data-testid={`button-chat-${unit.id}`}
                              >
                                <EmailRoundedIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="View details">
                              <IconButton
                                size="sm"
                                variant="plain"
                                onClick={() => setLocation(`/units/${unit.id}`)}
                                data-testid={`button-view-${unit.id}`}
                              >
                                <ArrowForwardRoundedIcon />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </Sheet>

          {/* Pagination */}
          {totalPages > 1 && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                pt: 2,
                px: 1,
              }}
            >
              <Typography level="body-sm">
                Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, units.length)} of {units.length}
              </Typography>
              <Stack direction="row" spacing={1}>
                <IconButton
                  size="sm"
                  variant="outlined"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  data-testid="button-prev-page"
                >
                  <KeyboardArrowLeftRoundedIcon />
                </IconButton>
                <Typography level="body-sm" sx={{ alignSelf: 'center', px: 1 }}>
                  Page {page} of {totalPages}
                </Typography>
                <IconButton
                  size="sm"
                  variant="outlined"
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                  data-testid="button-next-page"
                >
                  <KeyboardArrowRightRoundedIcon />
                </IconButton>
              </Stack>
            </Box>
          )}
        </MainCard>
      </Stack>

      {/* Chat Modal (Mock) */}
      <Modal open={chatModalOpen} onClose={handleCloseChat}>
        <ModalDialog
          sx={{
            minWidth: 500,
            maxWidth: 600,
          }}
        >
          <ModalClose />
          <Typography level="h4" sx={{ mb: 2 }}>
            Message Driver
          </Typography>
          <Stack spacing={2}>
            <FormControl>
              <FormLabel>To</FormLabel>
              <Input
                value={selectedDriver?.name || ''}
                readOnly
                disabled
              />
            </FormControl>
            <FormControl>
              <FormLabel>Subject</FormLabel>
              <Input
                placeholder="Enter subject"
                value={chatSubject}
                onChange={(e) => setChatSubject(e.target.value)}
                data-testid="input-chat-subject"
              />
            </FormControl>
            <FormControl>
              <FormLabel>Message</FormLabel>
              <Textarea
                placeholder="Type your message here..."
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                minRows={6}
                data-testid="textarea-chat-message"
              />
            </FormControl>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button
                variant="outlined"
                color="neutral"
                onClick={handleCloseChat}
                data-testid="button-cancel-chat"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  // Mock - does nothing
                  handleCloseChat();
                }}
                data-testid="button-send-chat"
              >
                Send (Mock)
              </Button>
            </Stack>
          </Stack>
        </ModalDialog>
      </Modal>
    </Box>
  );
}
