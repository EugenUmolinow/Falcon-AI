import { useState, useEffect, useMemo, Fragment } from 'react';
import {
  Box,
  Typography,
  Stack,
  Select,
  Option,
  Table,
  Sheet,
  Chip,
  IconButton,
  Input,
  Tooltip,
  Button,
  Textarea,
  Modal,
  ModalDialog,
  ModalClose,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  FormLabel,
  CircularProgress,
} from '@mui/joy';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { Offer } from '@shared/schema';
import { formatInTimeZone } from 'date-fns-tz';

import vanImage from '@assets/VAN_1764331130580.png';
import boxImage from '@assets/Box_1764331130579.png';
import pickupImage from '@assets/Pickup_1764331130580.png';
import straightImage from '@assets/Small Straight_1764331130580.png';

interface VehicleSelectorTableProps {
  offer: Offer;
  selectedVehicleId: number | null;
  onVehicleSelect: (vehicleId: number | null, driverId: number | null) => void;
}

interface Unit {
  id: number;
  unitNumber: string;
  status: string;
  notes: string | null;
  currentDriverId: number | null;
  currentVehicleId: number | null;
  driverFirstName: string | null;
  driverLastName: string | null;
  driverPhone: string | null;
  driverEmail: string | null;
  vehicleVin: string | null;
  vehicleMake: string | null;
  vehicleModel: string | null;
  vehicleYear: number | null;
  vehicleType: string | null;
  vehicleSize: string | null;
  vehiclePayloadLbs: number | null;
  vehicleDimensionsLengthIn: number | null;
  vehicleDimensionsWidthIn: number | null;
  vehicleDimensionsHeightIn: number | null;
  vehicleOwnerName: string | null;
  vehicleOwnerPhone: string | null;
  lat: number | null;
  lng: number | null;
  location: string | null;
  gpsUpdatedAt: string | null;
  gpsUpdatedBy: string | null;
  distance?: number;
}

const vehicleTypeIcons: Record<string, string> = {
  box_truck: boxImage,
  cargo_van: vanImage,
  sprinter_van: vanImage,
  small_straight_truck: straightImage,
  large_straight_truck: straightImage,
  pickup_truck: pickupImage,
};

const statusConfig: Record<string, { label: string; color: 'primary' | 'warning' | 'success' | 'neutral' | 'danger' }> = {
  locked: { label: 'Locked', color: 'neutral' },
  not_available: { label: 'N/A', color: 'danger' },
  available: { label: 'Avail', color: 'success' },
  in_bid: { label: 'Bid', color: 'warning' },
  on_load: { label: 'Load', color: 'primary' },
};

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function VehicleSelectorTable({
  offer,
  selectedVehicleId,
  onVehicleSelect,
}: VehicleSelectorTableProps) {
  const [distanceFilter, setDistanceFilter] = useState<number>(200);
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('available');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedUnitId, setExpandedUnitId] = useState<number | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editNoteValue, setEditNoteValue] = useState<string>('');
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailModalUnit, setEmailModalUnit] = useState<Unit | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const { toast } = useToast();

  const { data: unitsData, isLoading: unitsLoading } = useQuery<{ units: Unit[] }>({
    queryKey: ['/api/units'],
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const updateNoteMutation = useMutation({
    mutationFn: async ({ unitId, notes }: { unitId: number; notes: string }) => {
      const res = await apiRequest('PATCH', `/api/units/${unitId}`, { notes });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units'] });
      setEditingNoteId(null);
      toast({ title: 'Note updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update note', description: error.message, variant: 'destructive' });
    },
  });

  const sendEmailMutation = useMutation({
    mutationFn: async ({ driverId, subject, body }: { driverId: number; subject: string; body: string }) => {
      const res = await apiRequest('POST', `/api/drivers/${driverId}/send-email`, { 
        subject, 
        body,
        offerId: offer.id
      });
      return await res.json();
    },
    onSuccess: () => {
      setEmailModalOpen(false);
      setEmailModalUnit(null);
      setEmailSubject('');
      setEmailBody('');
      toast({ title: 'Email sent successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to send email', description: error.message, variant: 'destructive' });
    },
  });

  const processedUnits = useMemo(() => {
    if (!unitsData?.units) return [];

    const pickupLat = offer.pickupLat;
    const pickupLng = offer.pickupLng;

    return unitsData.units
      .filter((unit) => unit.currentVehicleId && unit.lat && unit.lng)
      .map((unit) => {
        const distance = pickupLat && pickupLng && unit.lat && unit.lng
          ? calculateDistance(pickupLat, pickupLng, unit.lat, unit.lng)
          : 9999;
        return { ...unit, distance };
      })
      .filter((unit) => {
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          const driverName = `${unit.driverFirstName || ''} ${unit.driverLastName || ''}`.toLowerCase();
          const unitNumber = unit.unitNumber?.toLowerCase() || '';
          const vehicleInfo = `${unit.vehicleMake || ''} ${unit.vehicleModel || ''}`.toLowerCase();
          return driverName.includes(query) || unitNumber.includes(query) || vehicleInfo.includes(query);
        }
        if (statusFilter !== 'all' && unit.status !== statusFilter) return false;
        if (vehicleTypeFilter !== 'all' && unit.vehicleType !== vehicleTypeFilter) return false;
        if (unit.distance > distanceFilter) return false;
        return true;
      })
      .sort((a, b) => a.distance - b.distance);
  }, [unitsData, offer, distanceFilter, vehicleTypeFilter, statusFilter, searchQuery]);

  const [autoSelectedOnce, setAutoSelectedOnce] = useState(false);
  
  useEffect(() => {
    if (!autoSelectedOnce && !selectedVehicleId && processedUnits.length > 0) {
      const firstUnit = processedUnits[0];
      if (firstUnit.currentVehicleId) {
        onVehicleSelect(firstUnit.currentVehicleId, firstUnit.currentDriverId);
        setExpandedUnitId(firstUnit.id);
        setAutoSelectedOnce(true);
      }
    }
  }, [processedUnits, selectedVehicleId, autoSelectedOnce, onVehicleSelect]);

  const handleUnitSelect = (unit: Unit) => {
    if (unit.currentVehicleId) {
      onVehicleSelect(unit.currentVehicleId, unit.currentDriverId);
      setExpandedUnitId(expandedUnitId === unit.id ? null : unit.id);
    }
  };

  const generateDriverText = (unit: Unit): string => {
    const pickupCity = offer.pickupCity || '';
    const pickupState = offer.pickupState || '';
    const pickupZip = offer.pickupZipCode || '';
    const deliveryCity = offer.deliveryCity || '';
    const deliveryState = offer.deliveryState || '';
    const deliveryZip = offer.deliveryZipCode || '';
    
    const pickupDate = offer.pickupDate 
      ? formatInTimeZone(new Date(offer.pickupDate), 'America/New_York', 'HH:mm (zzz) MM/dd/yy')
      : 'TBD';
    const deliveryDate = offer.deliveryDate
      ? formatInTimeZone(new Date(offer.deliveryDate), 'America/New_York', 'HH:mm (zzz) MM/dd/yy')
      : 'TBD';

    const emptyMiles = unit.distance ? `${Math.round(unit.distance)} mi` : 'N/A';
    const loadedMiles = offer.distanceMiles ? `${offer.distanceMiles} mi` : 'N/A';
    
    const dimensions = offer.cargoDimensions || 
      (offer.dimensionsLengthIn && offer.dimensionsWidthIn && offer.dimensionsHeightIn 
        ? `${offer.dimensionsLengthIn} x ${offer.dimensionsWidthIn} x ${offer.dimensionsHeightIn} in`
        : 'N/A');
    const weight = offer.cargoWeight ? `${offer.cargoWeight} lbs` : 
      (offer.exactWeightLbs ? `${offer.exactWeightLbs} lbs` : 'N/A');
    const pieces = offer.piecesCount || 1;
    
    const notes = offer.cargoDescription || '';

    return `PU: ${pickupCity}, ${pickupState} ${pickupZip}
Date: ${pickupDate}
DEL: ${deliveryCity}, ${deliveryState} ${deliveryZip}
Date: ${deliveryDate}

Empty: ${emptyMiles}
Loaded: ${loadedMiles}

${pieces} piece(s)
${dimensions}, ${weight}

NOTE: ${notes}`.trim();
  };

  const handleCopyText = async (unit: Unit) => {
    const text = generateDriverText(unit);
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Copied to clipboard' });
    } catch {
      toast({ title: 'Failed to copy', variant: 'destructive' });
    }
  };

  const handleEmailDriver = (unit: Unit) => {
    const email = unit.driverEmail;
    if (!email) {
      toast({ title: 'No driver email available', variant: 'destructive' });
      return;
    }
    // Open modal with prefilled subject and body
    setEmailModalUnit(unit);
    setEmailSubject(`Load: ${offer.pickupCity || 'PU'} → ${offer.deliveryCity || 'DEL'}`);
    setEmailBody(generateDriverText(unit));
    setEmailModalOpen(true);
  };

  const handleSendEmail = () => {
    if (!emailModalUnit?.currentDriverId) {
      toast({ title: 'No driver selected', variant: 'destructive' });
      return;
    }
    sendEmailMutation.mutate({
      driverId: emailModalUnit.currentDriverId,
      subject: emailSubject,
      body: emailBody,
    });
  };

  const handleCallDriver = (phone: string | null) => {
    if (!phone) {
      toast({ title: 'No phone number available', variant: 'destructive' });
      return;
    }
    window.open(`tel:${phone}`, '_self');
  };

  const handleNoteKeyDown = (e: React.KeyboardEvent, unitId: number) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      updateNoteMutation.mutate({ unitId, notes: editNoteValue });
    }
    if (e.key === 'Escape') {
      setEditingNoteId(null);
    }
  };

  const handleNoteBlur = (unitId: number) => {
    updateNoteMutation.mutate({ unitId, notes: editNoteValue });
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <LocalShippingRoundedIcon sx={{ fontSize: 18, color: 'primary.500' }} />
        <Typography level="title-sm">
          Select Vehicle ({processedUnits.length} available)
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ mb: 1.5 }} flexWrap="wrap">
        <Select
          size="sm"
          value={distanceFilter}
          onChange={(_, v) => setDistanceFilter(v || 200)}
          sx={{ minWidth: 100 }}
          data-testid="select-distance-filter"
        >
          <Option value={50}>50 mi</Option>
          <Option value={100}>100 mi</Option>
          <Option value={200}>200 mi</Option>
          <Option value={500}>500 mi</Option>
          <Option value={1000}>1000 mi</Option>
        </Select>
        <Select
          size="sm"
          value={vehicleTypeFilter}
          onChange={(_, v) => setVehicleTypeFilter(v || 'all')}
          sx={{ minWidth: 100 }}
          data-testid="select-type-filter"
        >
          <Option value="all">All Types</Option>
          <Option value="cargo_van">Cargo Van</Option>
          <Option value="box_truck">Box Truck</Option>
          <Option value="small_straight_truck">Small Straight</Option>
          <Option value="large_straight_truck">Large Straight</Option>
        </Select>
        <Select
          size="sm"
          value={statusFilter}
          onChange={(_, v) => setStatusFilter(v || 'available')}
          sx={{ minWidth: 90 }}
          data-testid="select-status-filter"
        >
          <Option value="all">All</Option>
          <Option value="available">Available</Option>
          <Option value="in_bid">In Bid</Option>
          <Option value="on_load">On Load</Option>
        </Select>
        <Input
          size="sm"
          placeholder="Search..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          startDecorator={<SearchRoundedIcon sx={{ fontSize: 16 }} />}
          endDecorator={searchQuery && (
            <CloseRoundedIcon
              sx={{ fontSize: 14, cursor: 'pointer' }}
              onClick={() => setSearchQuery('')}
            />
          )}
          sx={{ flex: 1, minWidth: 120 }}
          data-testid="input-search-units"
        />
      </Stack>

      <Sheet sx={{ flex: 1, overflow: 'auto', borderRadius: 'sm' }}>
        {unitsLoading ? (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography level="body-sm">Loading units...</Typography>
          </Box>
        ) : processedUnits.length === 0 ? (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
              No units found within {distanceFilter} miles
            </Typography>
          </Box>
        ) : (
          <Table
            size="sm"
            stickyHeader
            hoverRow
            sx={{
              '--Table-headerUnderlineThickness': '1px',
              '--TableCell-paddingY': '6px',
              '--TableCell-paddingX': '8px',
              '& thead th': { bgcolor: 'background.level1' },
            }}
            data-testid="vehicle-selector-table"
          >
            <thead>
              <tr>
                <th style={{ width: 30 }}></th>
                <th style={{ width: 130 }}>UNIT</th>
                <th style={{ width: 100 }}>VEHICLE</th>
                <th style={{ width: 90 }}>DIMS</th>
                <th style={{ width: 140 }}>LOCATION</th>
                <th style={{ width: 50 }}>DIST</th>
                <th style={{ width: 120 }}>NOTE</th>
                <th style={{ width: 90, textAlign: 'center' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {processedUnits.map((unit) => {
                const isSelected = selectedVehicleId === unit.currentVehicleId;
                const isExpanded = expandedUnitId === unit.id;
                const statusInfo = statusConfig[unit.status] || { label: unit.status, color: 'neutral' as const };
                const driverName = unit.driverFirstName && unit.driverLastName
                  ? `${unit.driverFirstName} ${unit.driverLastName}`
                  : 'Unassigned';
                const vehicleType = unit.vehicleType
                  ? unit.vehicleType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                  : 'N/A';

                return (
                  <Fragment key={unit.id}>
                    <tr
                      onClick={() => handleUnitSelect(unit)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: isSelected ? 'var(--joy-palette-primary-softBg)' : undefined,
                      }}
                      data-testid={`row-unit-${unit.id}`}
                    >
                      <td>
                        <Box
                          sx={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            border: '2px solid',
                            borderColor: isSelected ? 'primary.500' : 'neutral.400',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {isSelected && (
                            <Box
                              sx={{
                                width: 10,
                                height: 10,
                                borderRadius: '50%',
                                bgcolor: 'primary.500',
                              }}
                            />
                          )}
                        </Box>
                      </td>
                      <td>
                        <Box>
                          <Typography level="body-xs" fontWeight="lg" sx={{ color: 'primary.plainColor' }}>
                            {driverName}
                          </Typography>
                          <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                            #{unit.unitNumber}
                            {unit.vehiclePayloadLbs && ` • ${unit.vehiclePayloadLbs.toLocaleString()} lbs`}
                          </Typography>
                        </Box>
                      </td>
                      <td>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          {unit.vehicleType && vehicleTypeIcons[unit.vehicleType] && (
                            <img
                              src={vehicleTypeIcons[unit.vehicleType]}
                              alt={vehicleType}
                              style={{ width: 16, height: 16, objectFit: 'contain' }}
                            />
                          )}
                          <Box>
                            <Typography level="body-xs">{vehicleType}</Typography>
                            <Chip size="sm" variant="soft" color={statusInfo.color} sx={{ fontSize: '10px', py: 0, height: 16 }}>
                              {statusInfo.label}
                            </Chip>
                          </Box>
                        </Stack>
                      </td>
                      <td>
                        <Typography level="body-xs" sx={{ color: (unit.vehicleDimensionsLengthIn || unit.vehicleSize) ? 'text.primary' : 'text.tertiary' }}>
                          {unit.vehicleDimensionsLengthIn && unit.vehicleDimensionsWidthIn && unit.vehicleDimensionsHeightIn
                            ? `${Math.round(unit.vehicleDimensionsLengthIn)}x${Math.round(unit.vehicleDimensionsWidthIn)}x${Math.round(unit.vehicleDimensionsHeightIn)}`
                            : unit.vehicleSize ? `${unit.vehicleSize}"` : 'N/A'}
                        </Typography>
                      </td>
                      <td>
                        <Box>
                          <Typography level="body-xs" noWrap sx={{ maxWidth: 130 }}>
                            {unit.location || 'No location'}
                          </Typography>
                          {unit.gpsUpdatedAt && (
                            <Typography level="body-xs" sx={{ color: 'text.tertiary', fontSize: '10px' }}>
                              {formatInTimeZone(new Date(unit.gpsUpdatedAt), 'America/New_York', 'hh:mma')}
                            </Typography>
                          )}
                        </Box>
                      </td>
                      <td>
                        <Typography level="body-xs" fontWeight="md" sx={{ color: 'primary.500' }}>
                          {unit.distance < 9999 ? `${Math.round(unit.distance)}` : '-'}
                        </Typography>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        {editingNoteId === unit.id ? (
                          <Input
                            size="sm"
                            value={editNoteValue}
                            onChange={(e) => setEditNoteValue(e.target.value)}
                            onKeyDown={(e) => handleNoteKeyDown(e, unit.id)}
                            onBlur={() => handleNoteBlur(unit.id)}
                            autoFocus
                            sx={{ '--Input-minHeight': '24px', fontSize: '11px' }}
                            data-testid={`input-note-${unit.id}`}
                          />
                        ) : (
                          <Tooltip title="Double-click to edit" placement="top">
                            <Typography
                              level="body-xs"
                              noWrap
                              sx={{
                                maxWidth: 100,
                                color: unit.notes ? 'text.secondary' : 'text.tertiary',
                                fontStyle: unit.notes ? 'normal' : 'italic',
                                cursor: 'text',
                                '&:hover': { color: 'primary.plainColor' },
                              }}
                              onDoubleClick={() => {
                                setEditingNoteId(unit.id);
                                setEditNoteValue(unit.notes || '');
                              }}
                            >
                              {unit.notes || 'Add note...'}
                            </Typography>
                          </Tooltip>
                        )}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <Stack direction="row" spacing={0.5} justifyContent="center">
                          <Tooltip title={unit.driverPhone ? `Call Driver: ${unit.driverPhone}` : 'No driver phone'}>
                            <IconButton
                              size="sm"
                              variant="plain"
                              color="primary"
                              onClick={() => handleCallDriver(unit.driverPhone)}
                              disabled={!unit.driverPhone}
                              data-testid={`button-call-driver-${unit.id}`}
                            >
                              <PhoneRoundedIcon sx={{ fontSize: 14 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={unit.vehicleOwnerPhone ? `Call Owner: ${unit.vehicleOwnerPhone}` : 'No owner phone'}>
                            <IconButton
                              size="sm"
                              variant="plain"
                              color="neutral"
                              onClick={() => handleCallDriver(unit.vehicleOwnerPhone)}
                              disabled={!unit.vehicleOwnerPhone}
                              data-testid={`button-call-owner-${unit.id}`}
                            >
                              <PhoneRoundedIcon sx={{ fontSize: 14 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Email Driver">
                            <IconButton
                              size="sm"
                              variant="plain"
                              color="neutral"
                              onClick={() => handleEmailDriver(unit)}
                              disabled={!unit.driverEmail}
                              data-testid={`button-email-driver-${unit.id}`}
                            >
                              <EmailRoundedIcon sx={{ fontSize: 14 }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </td>
                    </tr>
                    {isSelected && isExpanded && (
                      <tr key={`${unit.id}-expanded`}>
                        <td colSpan={8} style={{ padding: 0 }}>
                          <Box
                            sx={{
                              p: 1.5,
                              bgcolor: 'primary.50',
                              borderTop: '1px solid',
                              borderBottom: '1px solid',
                              borderColor: 'primary.200',
                            }}
                          >
                            <Stack direction="row" spacing={1} alignItems="flex-start">
                              <Box
                                sx={{
                                  flex: 1,
                                  p: 1,
                                  bgcolor: 'background.surface',
                                  borderRadius: 'sm',
                                  border: '1px solid',
                                  borderColor: 'divider',
                                  fontFamily: 'monospace',
                                  fontSize: '11px',
                                  whiteSpace: 'pre-wrap',
                                  lineHeight: 1.4,
                                }}
                              >
                                {generateDriverText(unit)}
                              </Box>
                              <Stack spacing={0.5}>
                                <Button
                                  size="sm"
                                  variant="soft"
                                  color="primary"
                                  startDecorator={<ContentCopyRoundedIcon sx={{ fontSize: 14 }} />}
                                  onClick={() => handleCopyText(unit)}
                                  data-testid={`button-copy-${unit.id}`}
                                >
                                  Copy
                                </Button>
                                <Button
                                  size="sm"
                                  variant="soft"
                                  color="neutral"
                                  startDecorator={<EmailRoundedIcon sx={{ fontSize: 14 }} />}
                                  onClick={() => handleEmailDriver(unit)}
                                  disabled={!unit.driverEmail}
                                  data-testid={`button-email-expanded-${unit.id}`}
                                >
                                  Email
                                </Button>
                                <Button
                                  size="sm"
                                  variant="soft"
                                  color="success"
                                  startDecorator={<PhoneRoundedIcon sx={{ fontSize: 14 }} />}
                                  onClick={() => handleCallDriver(unit.driverPhone)}
                                  disabled={!unit.driverPhone}
                                  data-testid={`button-call-expanded-${unit.id}`}
                                >
                                  Call
                                </Button>
                              </Stack>
                            </Stack>
                          </Box>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </Table>
        )}
      </Sheet>

      {/* Email Driver Modal */}
      <Modal open={emailModalOpen} onClose={() => setEmailModalOpen(false)}>
        <ModalDialog sx={{ minWidth: 500, maxWidth: 600 }}>
          <ModalClose />
          <DialogTitle>
            Email to Driver: {emailModalUnit?.driverFirstName} {emailModalUnit?.driverLastName}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                To: {emailModalUnit?.driverEmail}
              </Typography>
              <FormControl>
                <FormLabel>Subject</FormLabel>
                <Input
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Email subject"
                  data-testid="input-email-subject"
                />
              </FormControl>
              <FormControl>
                <FormLabel>Message</FormLabel>
                <Textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  minRows={10}
                  maxRows={15}
                  placeholder="Email body"
                  sx={{ fontFamily: 'monospace', fontSize: '12px' }}
                  data-testid="input-email-body"
                />
              </FormControl>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button
              variant="plain"
              color="neutral"
              onClick={() => setEmailModalOpen(false)}
              data-testid="button-cancel-email"
            >
              Cancel
            </Button>
            <Button
              variant="solid"
              color="primary"
              onClick={handleSendEmail}
              disabled={sendEmailMutation.isPending || !emailSubject.trim() || !emailBody.trim()}
              startDecorator={sendEmailMutation.isPending ? <CircularProgress size="sm" /> : <EmailRoundedIcon />}
              data-testid="button-send-email"
            >
              {sendEmailMutation.isPending ? 'Sending...' : 'Send Email'}
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </Box>
  );
}
