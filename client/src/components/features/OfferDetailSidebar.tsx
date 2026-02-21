import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  Stack,
  IconButton,
  Input,
  Button,
  Divider,
  Chip,
  Sheet,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  AccordionGroup,
  LinearProgress,
  Grid,
  Modal,
  ModalDialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Textarea,
} from '@mui/joy';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ShareRoundedIcon from '@mui/icons-material/ShareRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import ScaleRoundedIcon from '@mui/icons-material/ScaleRounded';
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import StraightenRoundedIcon from '@mui/icons-material/StraightenRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded';
import ViewInArRoundedIcon from '@mui/icons-material/ViewInArRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import WarningRoundedIcon from '@mui/icons-material/WarningRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { Offer } from '@shared/schema';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import VehicleSelectorTable from './VehicleSelectorTable';
import HTMLRenderer from '@/components/common/HTMLRenderer';

/**
 * AI Economic Insights structure (from Gemini)
 */
interface AIEconomicInsights {
  winProbability: number;
  recommendation: "BID" | "PASS" | "NEGOTIATE";
  marketRate: number | null;
  marginHealth: "EXCELLENT" | "GOOD" | "FAIR" | "POOR";
  reasoning: string;
  risks: string[];
  opportunities: string[];
  competitivenessScore: number;
}

/**
 * Dispatch Settings structure
 */
interface DispatchSettings {
  autoMode: 'full' | 'semi' | 'manual';
  distanceFilterMiles: number;
  dispatcherMarginPercent: number;
  sendEmailImmediately: boolean;
  emailSignature: string;
}

interface OfferDetailSidebarProps {
  offer: Offer & { broker?: { id: number; name?: string | null; email: string; phone?: string | null; company?: string | null } | null };
  onClose: () => void;
}

// ReactQuill toolbar configuration
const quillModules = {
  toolbar: [
    ['bold', 'italic', 'underline'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link'],
    ['clean']
  ]
};

const quillFormats = ['bold', 'italic', 'underline', 'list', 'bullet', 'link'];

export default function OfferDetailSidebar({ offer, onClose }: OfferDetailSidebarProps) {
  const [bidAmount, setBidAmount] = useState<string>('');
  const [brokerPrice, setBrokerPrice] = useState<string>('');
  const [driverPrice, setDriverPrice] = useState<string>('');
  const [customBodyText, setCustomBodyText] = useState<string>('');
  const [pendingOfferSwitch, setPendingOfferSwitch] = useState<boolean>(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);
  const [isLoadingRecommendation, setIsLoadingRecommendation] = useState(false);
  const [routeDistance, setRouteDistance] = useState<{ miles: number; duration: string } | null>(null);
  const [isCalculatingDistance, setIsCalculatingDistance] = useState(false);
  const previousOfferIdRef = useRef<number | null>(null);
  const { toast } = useToast();

  // Handle confirmation modal - discard changes and switch offer
  const handleDiscardAndSwitch = useCallback(() => {
    setPendingOfferSwitch(false);
    previousOfferIdRef.current = offer.id;
    // Trigger the effect again by updating state
    setSelectedVehicleId(null);
    setSelectedDriverId(null);
    setBidAmount('');
    setDriverPrice('');
    setBrokerPrice('');
    setRouteDistance(null);
  }, [offer.id]);

  // Handle confirmation modal - keep current notes
  const handleKeepNotes = useCallback(() => {
    setPendingOfferSwitch(false);
    // Revert to previous offer by closing sidebar
    onClose();
  }, [onClose]);

  // Fetch dispatch settings to get organization's email signature and MC#
  const { data: dispatchSettingsData } = useQuery<{ settings: DispatchSettings; mcNumber: string | null }>({
    queryKey: ['/api/dispatch-settings'],
  });

  // Fetch vehicles to get selected vehicle details
  // Use MINIMAL mode for fast loading (only GPS coordinates needed for bid panel)
  // Aggressive caching - load from cache instantly, refresh in background
  const { data: vehiclesData } = useQuery<{ 
    vehicles: Array<{ 
      id: number; 
      vin: string; 
      makeModel: string | null; 
      vehicleType: string; 
      lat: number; 
      lng: number;
      size?: string | null;
      driver?: { 
        id: number; 
        firstName: string; 
        lastName: string; 
      } | null;
    }> 
  }>({
    queryKey: ['/api/vehicles', { minimal: true }],
    queryFn: async () => {
      const response = await fetch('/api/vehicles?minimal=true');
      if (!response.ok) throw new Error('Failed to fetch vehicles');
      return response.json();
    },
    // Aggressive caching for instant bid panel opening (synced with GPS Sync Service 5min interval)
    staleTime: 5 * 60 * 1000,        // Data fresh for 5 minutes
    gcTime: 10 * 60 * 1000,           // Keep in cache for 10 minutes
    refetchInterval: 5 * 60 * 1000,   // Background refetch every 5 minutes (synced with GPS updates)
    refetchOnMount: false,            // Don't refetch on every component mount - use cache!
    refetchOnWindowFocus: false,      // Don't refetch when window regains focus
  });

  // Helper function to calculate distance using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 3959; // Earth's radius in miles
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
  };

  // Generate email template for Notes (with broker price and selected vehicle)
  const generateEmailTemplate = (brokerPriceStr: string, selectedVehicle?: { 
    id: number; 
    makeModel: string | null; 
    vehicleType: string; 
    lat: number; 
    lng: number;
    size?: string | null;
  }) => {
    const origin = `${offer.pickupCity || 'Unknown'}, ${offer.pickupState || ''}`;
    const destination = `${offer.deliveryCity || 'Unknown'}, ${offer.deliveryState || ''}`;
    const brokerName = offer.broker?.name || 'Valued Partner';
    
    // Calculate ETA based on route distance
    let eta = 'N/A';
    if (routeDistance?.miles) {
      const hours = routeDistance.miles / 50; // Average 50 mph with rest stops
      if (hours < 1) {
        eta = `${Math.ceil(hours * 60)} minutes`;
      } else if (hours < 24) {
        eta = `${Math.ceil(hours)} hours`;
      } else {
        const days = Math.ceil(hours / 24);
        eta = `${days} ${days === 1 ? 'day' : 'days'}`;
      }
    }
    
    // Vehicle information (Make/Model, dimensions, and distance)
    let vehicleName = 'N/A';
    let truckDistance = 'N/A mi';
    if (selectedVehicle) {
      const baseName = selectedVehicle.makeModel || selectedVehicle.vehicleType;
      // Add dimensions if available (from size field, stored as "147x55x71")
      const dims = selectedVehicle.size ? ` (${selectedVehicle.size})` : '';
      vehicleName = baseName + dims;
      
      if (offer.pickupLat && offer.pickupLng) {
        const distance = calculateDistance(
          offer.pickupLat,
          offer.pickupLng,
          selectedVehicle.lat,
          selectedVehicle.lng
        );
        truckDistance = `${Math.round(distance)} mi`;
      }
    }
    
    // NEW FORMAT: Clean columnar layout with HTML line breaks for Rich Text Editor
    // HTML signature will be added automatically from Dispatch Settings when email is sent
    // Include Order ID if available from broker's load board
    const orderRef = offer.orderNumber ? ` #${offer.orderNumber}` : '';
    return `Dear ${brokerName},<br><br>We can cover your load${orderRef} from ${origin} to ${destination}.<br><br>Route: ${origin} → ${destination}<br>Distance: ${routeDistance?.miles ? routeDistance.miles.toFixed(1) : 'N/A'} miles<br><br>RATE: <strong>$${brokerPriceStr || 'TBD'}</strong><br><br>Dims: ${vehicleName}<br>Location: ${truckDistance} from pickup<br>ETA: ${eta}`;
  };

  // Generate customizable body text for styled email template (MC#, Dims, Truck Out, ETA)
  const generateCustomBodyTemplate = (selectedVehicle?: { 
    id: number; 
    makeModel: string | null; 
    vehicleType: string; 
    lat: number; 
    lng: number;
    size?: string | null;
  }, mcNumber?: string) => {
    // Calculate truck distance to pickup
    let truckDistanceMiles = 0;
    if (selectedVehicle && offer.pickupLat && offer.pickupLng) {
      truckDistanceMiles = Math.round(calculateDistance(
        offer.pickupLat,
        offer.pickupLng,
        selectedVehicle.lat,
        selectedVehicle.lng
      ));
    }

    // Calculate ETA based on deadhead distance (average 50 mph)
    const etaMinutes = Math.round((truckDistanceMiles / 50) * 60);
    const etaDisplay = etaMinutes >= 60 
      ? `${Math.floor(etaMinutes / 60)}h ${etaMinutes % 60}m`
      : `${etaMinutes}m`;

    // Vehicle dimensions only (e.g., "172x55x71") - no vehicle type
    const vehicleDims = selectedVehicle?.size || '';

    // Build editable content lines
    // Order: MC# -> miles out -> dims -> ETA
    const lines: string[] = [];
    lines.push(`MC# ${mcNumber || 'N/A'}`);
    lines.push(`Truck is ${truckDistanceMiles || 'N/A'} miles out`);
    if (vehicleDims) {
      lines.push(`Dims: ${vehicleDims}`);
    }
    lines.push(`ETA is ${etaDisplay} (per Google Maps)`);

    return lines.join('\n');
  };

  // Calculate route distance using Google Maps Directions API
  const calculateRouteDistance = async () => {
    if (!offer.pickupCity || !offer.pickupState || !offer.deliveryCity || !offer.deliveryState) {
      return;
    }

    setIsCalculatingDistance(true);
    try {
      const res = await apiRequest('POST', `/api/offers/${offer.id}/calculate-route`, {
        origin: `${offer.pickupCity}, ${offer.pickupState}`,
        destination: `${offer.deliveryCity}, ${offer.deliveryState}`
      });
      const data = await res.json();
      
      if (data.success && data.distance && data.duration) {
        setRouteDistance({
          miles: data.distance,
          duration: data.duration
        });
      } else {
        // API returned success:false or missing data
        toast({
          title: "Route distance unavailable",
          description: "Unable to calculate route distance. Please try again later.",
          variant: "default",
        });
      }
    } catch (error) {
      console.error('Failed to calculate route distance:', error);
      toast({
        title: "Route calculation failed",
        description: "Could not connect to route distance service. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsCalculatingDistance(false);
    }
  };

  // Auto-load prices, email template, and route distance when offer opens
  useEffect(() => {
    // Update previous offer ID
    previousOfferIdRef.current = offer.id;
    
    // RESET all form states when offer changes (CRITICAL: prevent stale data)
    setSelectedVehicleId(null);
    setSelectedDriverId(null);
    setBidAmount('');
    setDriverPrice(''); // Reset driver price
    setBrokerPrice(''); // Reset broker price
    setCustomBodyText(''); // Reset email body text
    setRouteDistance(null); // Reset route distance

    // Auto-fetch pricing using Unified Pricing Engine with organization's margin
    const fetchPrices = async () => {
      setIsLoadingRecommendation(true);
      try {
        const res = await apiRequest('POST', `/api/pricing/calculate`, {
          offerId: offer.id,
          vehicleType: offer.vehicleRequired || undefined,
        });
        const data = await res.json();
        
        if (data.success && data.pricing) {
          const { driverCost, ourBid, ourMargin, ourMarginPercent } = data.pricing;
          
          // Set prices from Pricing Engine (uses organization's dispatcherMarginPercent)
          const driverPriceStr = driverCost.toFixed(2);
          const brokerPriceStr = ourBid.toFixed(2);
          
          setDriverPrice(driverPriceStr);
          setBrokerPrice(brokerPriceStr);
          
          console.log('[Pricing Engine] Applied organization margin:', {
            driverCost: driverPriceStr,
            brokerPrice: brokerPriceStr,
            margin: ourMargin.toFixed(2),
            marginPercent: ourMarginPercent.toFixed(1) + '%',
          });
        } else {
          // If no pricing data, clear fields
          setDriverPrice('');
          setBrokerPrice('');
        }
      } catch (error) {
        console.error('[Pricing Engine] Failed to calculate pricing:', error);
        // On error, clear prices (user must enter manually)
        setDriverPrice('');
        setBrokerPrice('');
      } finally {
        setIsLoadingRecommendation(false);
      }
    };

    fetchPrices();
    calculateRouteDistance();
  }, [offer.id, offer.pickupCity, offer.pickupState, offer.deliveryCity, offer.deliveryState, offer.vehicleRequired, offer.broker?.name]);

  // Auto-update email template and customBodyText when vehicle selection changes
  useEffect(() => {
    // Only update if we have a broker price (don't overwrite manual edits on empty price)
    if (!brokerPrice) return;
    
    // Find selected vehicle
    const selectedVehicle = selectedVehicleId && vehiclesData?.vehicles
      ? vehiclesData.vehicles.find(v => v.id === selectedVehicleId)
      : undefined;
    
    // Generate customizable body text for styled email (MC#, Dims, Truck Out, ETA)
    const mcNumber = dispatchSettingsData?.mcNumber || 'N/A';
    const newCustomBody = generateCustomBodyTemplate(selectedVehicle, mcNumber);
    setCustomBodyText(newCustomBody);
  }, [selectedVehicleId, brokerPrice, vehiclesData?.vehicles, offer.pickupLat, offer.pickupLng, dispatchSettingsData?.mcNumber]);
  
  // Auto-recalculate pricing with v2.1 context when vehicle is selected
  useEffect(() => {
    console.log('[Pricing v2.1] Effect triggered, selectedVehicleId:', selectedVehicleId);
    if (!selectedVehicleId) return;
    
    const recalculateWithContext = async () => {
      console.log('[Pricing v2.1] Starting recalculation for vehicle:', selectedVehicleId);
      setIsLoadingRecommendation(true);
      try {
        const res = await apiRequest('POST', `/api/pricing/calculate`, {
          offerId: offer.id,
          vehicleId: selectedVehicleId,
          vehicleType: offer.vehicleRequired || undefined,
        });
        const data = await res.json();
        console.log('[Pricing v2.1] API response:', data);
        
        if (data.success && data.pricing) {
          const { driverCost, ourBid, breakdown } = data.pricing;
          
          console.log('[Pricing v2.1] Setting prices - Driver:', driverCost.toFixed(2), 'Broker:', ourBid.toFixed(2));
          setDriverPrice(driverCost.toFixed(2));
          setBrokerPrice(ourBid.toFixed(2));
          
          // Log v2.1 surcharges applied
          const surcharges = breakdown?.appliedSurcharges || [];
          if (surcharges.length > 0) {
            console.log('[Pricing v2.1] Applied surcharges:', surcharges);
          }
        } else {
          console.warn('[Pricing v2.1] API response not successful:', data);
        }
      } catch (error) {
        console.error('[Pricing v2.1] Context recalculation failed:', error);
      } finally {
        setIsLoadingRecommendation(false);
      }
    };
    
    recalculateWithContext();
  }, [selectedVehicleId, offer.id]);

  // Calculate margin automatically
  const calculatedMargin = brokerPrice && driverPrice 
    ? parseFloat(brokerPrice) - parseFloat(driverPrice)
    : 0;
  
  const calculatedMarginPercent = brokerPrice && parseFloat(brokerPrice) > 0 && calculatedMargin
    ? (calculatedMargin / parseFloat(brokerPrice)) * 100
    : 0;

  // Get pricing recommendation from Unified Pricing Engine v2.1 (with organization's margin + vehicle/driver context)
  const getDriverPriceRecommendation = async () => {
    setIsLoadingRecommendation(true);
    try {
      // Pass vehicleId for v2.1 context-aware pricing (airport, same-day, solo long-haul multipliers)
      const res = await apiRequest('POST', `/api/pricing/calculate`, {
        offerId: offer.id,
        vehicleId: selectedVehicleId || undefined,
        vehicleType: offer.vehicleRequired || undefined,
      });
      const data = await res.json();
      
      if (data.success && data.pricing) {
        const { driverCost, ourBid, ourMargin, ourMarginPercent, distanceMiles, effectiveRatePerMile, breakdown } = data.pricing;
        
        const driverPriceStr = driverCost.toFixed(2);
        const brokerPriceStr = ourBid.toFixed(2);
        
        setDriverPrice(driverPriceStr);
        setBrokerPrice(brokerPriceStr);

        // Show applied surcharges in toast if any v2.1 multipliers were used
        const surcharges = breakdown?.appliedSurcharges || [];
        const surchargeInfo = surcharges.length > 0 ? ` | ${surcharges.join(', ')}` : '';
        
        toast({
          title: 'Pricing Calculated (v2.1)',
          description: `Driver: $${driverPriceStr} | Broker: $${brokerPriceStr} | Margin: ${ourMarginPercent.toFixed(1)}%${surchargeInfo}`,
        });
      } else {
        toast({
          title: 'Calculation Failed',
          description: 'Unable to calculate pricing. Please enter manually.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to calculate pricing',
        variant: 'destructive',
      });
    } finally {
      setIsLoadingRecommendation(false);
    }
  };

  const createBidMutation = useMutation({
    mutationFn: async (bids: Array<{ 
      offerId: number; 
      price: number; 
      brokerPrice?: number;
      driverPrice?: number;
      margin?: number;
      marginPercent?: number;
      assignedDriverId?: number;
      assignedVehicleId?: number;
      notes?: string;
      customBodyText?: string;
    }>) => {
      console.log('[Manual Dispatch] Starting bid creation...', {
        bidCount: bids.length,
        offerId: bids[0]?.offerId,
        vehicleIds: bids.map(b => b.assignedVehicleId),
        brokerPrice: bids[0]?.brokerPrice,
        driverPrice: bids[0]?.driverPrice,
      });

      try {
        // Create multiple bids in parallel
        const results = await Promise.all(
          bids.map(async (bid, index) => {
            console.log(`[Manual Dispatch] Creating bid ${index + 1}/${bids.length}`, bid);
            const res = await apiRequest('POST', '/api/bids', bid);
            
            if (!res.ok) {
              const errorText = await res.text();
              console.error(`[Manual Dispatch] API error for bid ${index + 1}:`, errorText);
              throw new Error(`Failed to create bid ${index + 1}: ${errorText}`);
            }
            
            const data = await res.json();
            console.log(`[Manual Dispatch] Bid ${index + 1} created successfully:`, data);
            return data;
          })
        );
        
        console.log('[Manual Dispatch] All bids created successfully:', results);
        return { bids: results, count: results.length };
      } catch (error) {
        console.error('[Manual Dispatch] Error creating bids:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log('[Manual Dispatch] Mutation succeeded:', data);
      toast({
        title: 'Bids Submitted',
        description: `Successfully submitted ${data.count} bid${data.count > 1 ? 's' : ''}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/offers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      setBidAmount('');
      setBrokerPrice('');
      setDriverPrice('');
      setCustomBodyText('');
      setSelectedVehicleIds([]);
      onClose();
    },
    onError: (error: Error) => {
      console.error('[Manual Dispatch] Mutation failed:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit bids',
        variant: 'destructive',
      });
    },
  });

  const autoDispatchMutation = useMutation({
    mutationFn: async (notes?: string) => {
      const res = await apiRequest('POST', `/api/offers/${offer.id}/auto-dispatch`, { notes });
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Auto-Dispatch Complete',
        description: `Created ${data.result.bidsCreated} bid(s) for ${data.result.matchedVehicles} matched vehicle(s)`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/offers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: 'Auto-Dispatch Failed',
        description: error.message || 'Failed to execute auto-dispatch',
        variant: 'destructive',
      });
    },
  });

  const handleSubmitBid = () => {
    console.log('[Manual Dispatch] handleSubmitBid called', {
      brokerPrice,
      driverPrice,
      selectedVehicleId,
      calculatedMargin,
      calculatedMarginPercent,
    });

    const bPrice = parseFloat(brokerPrice);
    const dPrice = parseFloat(driverPrice);
    
    if (!bPrice || bPrice <= 0) {
      console.warn('[Manual Dispatch] Invalid broker price:', brokerPrice);
      toast({
        title: 'Invalid Broker Price',
        description: 'Please enter a valid broker price',
        variant: 'destructive',
      });
      return;
    }
    
    if (!dPrice || dPrice <= 0) {
      console.warn('[Manual Dispatch] Invalid driver price:', driverPrice);
      toast({
        title: 'Invalid Driver Price',
        description: 'Please enter a valid driver price',
        variant: 'destructive',
      });
      return;
    }
    
    if (dPrice >= bPrice) {
      console.warn('[Manual Dispatch] Driver price >= broker price:', { dPrice, bPrice });
      toast({
        title: 'Invalid Pricing',
        description: 'Driver price must be less than broker price to have a positive margin',
        variant: 'destructive',
      });
      return;
    }

    if (!selectedVehicleId) {
      console.warn('[Manual Dispatch] No final vehicle selected');
      toast({
        title: 'No Vehicle Selected',
        description: 'Please select a vehicle for this bid',
        variant: 'destructive',
      });
      return;
    }

    // Create one bid for the final selected vehicle with assigned driver from unit
    const bids = [{
      offerId: offer.id,
      price: bPrice, // Legacy field
      brokerPrice: bPrice,
      driverPrice: dPrice,
      margin: calculatedMargin,
      marginPercent: calculatedMarginPercent,
      assignedVehicleId: selectedVehicleId,
      assignedDriverId: selectedDriverId || undefined, // Driver from unit selection
      customBodyText: customBodyText || undefined, // Editable content for styled email template
    }];

    console.log('[Manual Dispatch] Calling mutation with bid for vehicle:', selectedVehicleId, bids);
    createBidMutation.mutate(bids);
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}/offers?id=${offer.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: '✓ Link copied!',
        description: `Offer #${offer.id} link copied to clipboard`,
      });
    } catch (error) {
      toast({
        title: 'Failed to copy link',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  // Copy offer text in broker format
  const handleCopyOfferText = async () => {
    // Format dates
    const formatDateTime = (dateStr: string | null | undefined): string => {
      if (!dateStr) return 'N/A';
      // Check for special date values (ASAP, Direct, etc.)
      const specialDates = ['ASAP', 'DIRECT', 'TODAY', 'NOW', 'IMMEDIATELY'];
      if (specialDates.includes(String(dateStr).toUpperCase())) {
        return String(dateStr).toUpperCase();
      }
      const date = new Date(dateStr);
      // Format in EST timezone
      const options: Intl.DateTimeFormatOptions = {
        month: '2-digit',
        day: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'America/New_York'
      };
      const formatted = date.toLocaleString('en-US', options).replace(',', '');
      return `${formatted} EST`;
    };

    const formatTime = (dateStr: string | null | undefined): string => {
      if (!dateStr) return 'N/A';
      const date = new Date(dateStr);
      const hours = date.getHours();
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const hour12 = hours % 12 || 12;
      return `${hour12}:${minutes} ${ampm}`;
    };

    // Build pickup location
    const pickupLocation = [offer.pickupCity, offer.pickupState, offer.pickupZipCode]
      .filter(Boolean).join(', ').replace(', ,', ',').replace(/,\s*$/, '') || 'N/A';
    
    // Build delivery location
    const deliveryLocation = [offer.deliveryCity, offer.deliveryState, offer.deliveryZipCode]
      .filter(Boolean).join(', ').replace(', ,', ',').replace(/,\s*$/, '') || 'N/A';

    // Format dimensions (use cargoDimensions string or individual dimension fields)
    let dims = 'N/A';
    if (offer.cargoDimensions) {
      dims = offer.cargoDimensions;
    } else if (offer.dimensionsLengthIn && offer.dimensionsWidthIn && offer.dimensionsHeightIn) {
      dims = `${offer.dimensionsLengthIn}L x ${offer.dimensionsWidthIn}W x ${offer.dimensionsHeightIn}H`;
    }

    // Build offer text
    const lines = [
      `Order #${offer.orderNumber || offer.id}`,
      `Received ${formatTime(offer.receivedAt)} from ${offer.broker?.company || 'Unknown'}`,
      `Pick-up at: ${pickupLocation}`,
      `Pick-up date: ${formatDateTime(offer.pickupDate)}`,
      ``,
      `Deliver to: ${deliveryLocation}`,
      `Delivery date: ${formatDateTime(offer.deliveryDate)}`,
      ``,
      `Miles: ${offer.distanceMiles || 'N/A'}`,
      `Pieces: ${offer.piecesCount || 'N/A'}`,
      `Weight: ${offer.exactWeightLbs || offer.cargoWeight || 'N/A'}`,
      `Dims: ${dims}`,
      `Stackable: ${offer.isStackable ? 'Yes' : 'No'}`,
      `Hazardous: No`,
      `FAST Load: ${offer.isCsaFastLoad ? 'Yes' : 'No'}`,
      `Dock Level: ${offer.requiresDockLevel ? 'Yes' : 'No'}`,
      `Suggested Truck Size: ${(offer.vehicleRequired || offer.loadType)?.toUpperCase() || 'N/A'}`,
      `Load Type: ${offer.loadType || offer.vehicleRequired || 'N/A'}`,
    ];

    // Add notes if present
    if (offer.specialRequirements) {
      lines.push(``, `Notes: ${offer.specialRequirements}`);
    }

    // Add expiration if present
    if (offer.expiresAt) {
      lines.push(``, `This posting expires: ${formatDateTime(offer.expiresAt)}`);
    }

    // Add broker contact info
    if (offer.broker) {
      lines.push(``, `If you are interested in this load, please contact:`);
      
      // Show name only if different from company
      if (offer.broker.name && offer.broker.name !== offer.broker.company) {
        lines.push(offer.broker.name);
      }
      if (offer.broker.company) {
        lines.push(offer.broker.company);
      }
      if (offer.broker.email) {
        lines.push(offer.broker.email);
      }
      if (offer.broker.phone) {
        lines.push(offer.broker.phone);
      }
    }

    // Add reference number
    lines.push(``, ``, `Please reference our ORDER NUMBER: ${offer.orderNumber || offer.id}`);

    const offerText = lines.join('\n');

    try {
      await navigator.clipboard.writeText(offerText);
      toast({
        title: '✓ Offer copied!',
        description: `Order #${offer.orderNumber || offer.id} copied to clipboard`,
      });
    } catch (error) {
      toast({
        title: 'Failed to copy',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const lightShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)';
  const strongShadow = '0 2px 14px 0 rgba(32, 40, 45, 0.08)';

  return (
    <Sheet
      sx={{
        height: '100%',
        bgcolor: 'background.surface',
        borderRadius: 'md',
        boxShadow: lightShadow,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        transition: 'box-shadow 0.3s ease-in-out',
        ':hover': {
          boxShadow: strongShadow,
        },
      }}
      data-testid="offer-detail-sidebar"
    >
      {/* Header */}
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography level="title-lg" data-testid="text-offer-title">
          Offer #{offer.orderNumber || offer.id}
        </Typography>
        <Stack direction="row" spacing={1}>
          <IconButton
            variant="plain"
            color="neutral"
            size="sm"
            onClick={handleCopyOfferText}
            title="Copy offer text"
            data-testid="button-copy-offer"
          >
            <ContentCopyRoundedIcon />
          </IconButton>
          <IconButton
            variant="plain"
            color="neutral"
            size="sm"
            onClick={handleShareLink}
            title="Share link"
            data-testid="button-share-link"
          >
            <ShareRoundedIcon />
          </IconButton>
          <IconButton
            variant="plain"
            color="neutral"
            size="sm"
            onClick={onClose}
            title="Close"
            data-testid="button-close-sidebar"
          >
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </Box>

      {/* Content - Two Column Layout */}
      <Box
        sx={{
          flex: 1,
          overflow: 'hidden',
          display: 'flex',
        }}
      >
        {/* Left Column - Offer Details & Pricing */}
        <Box
          sx={{
            width: 380,
            minWidth: 380,
            overflowY: 'auto',
            p: 2,
            borderRight: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
        {/* Pickup & Delivery - Two Column Layout */}
        <Grid container spacing={2}>
          {/* Pickup Location */}
          <Grid xs={12} sm={6}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                <LocationOnRoundedIcon sx={{ fontSize: 16, color: 'success.500' }} />
                <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                  Pickup
                </Typography>
              </Stack>
              {(offer.pickupCity || offer.pickupState || offer.pickupZipCode) && (
                <Typography level="body-sm" data-testid="text-pickup-address">
                  {offer.pickupCity && `${offer.pickupCity}, `}
                  {offer.pickupState && `${offer.pickupState} `}
                  {offer.pickupZipCode && offer.pickupZipCode}
                </Typography>
              )}
              {offer.pickupDate && (
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.5 }}>
                  <CalendarTodayRoundedIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                  <Typography level="body-xs" sx={{ color: 'text.secondary' }} data-testid="text-pickup-date">
                    {['ASAP', 'DIRECT', 'TODAY', 'NOW', 'IMMEDIATELY'].includes(String(offer.pickupDate).toUpperCase()) 
                      ? String(offer.pickupDate).toUpperCase()
                      : new Date(offer.pickupDate).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric',
                          timeZone: 'America/New_York'
                        })
                    }
                  </Typography>
                </Stack>
              )}
              {offer.pickupContactName && (
                <Typography level="body-xs" sx={{ color: 'text.secondary', mt: 0.5 }}>
                  Contact: {offer.pickupContactName}
                  {offer.pickupContactPhone && ` (${offer.pickupContactPhone})`}
                </Typography>
              )}
            </Box>
          </Grid>

          {/* Delivery Location */}
          <Grid xs={12} sm={6}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                <LocationOnRoundedIcon sx={{ fontSize: 16, color: 'danger.500' }} />
                <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                  Delivery
                </Typography>
              </Stack>
              {(offer.deliveryCity || offer.deliveryState || offer.deliveryZipCode) && (
                <Typography level="body-sm" data-testid="text-delivery-address">
                  {offer.deliveryCity && `${offer.deliveryCity}, `}
                  {offer.deliveryState && `${offer.deliveryState} `}
                  {offer.deliveryZipCode && offer.deliveryZipCode}
                </Typography>
              )}
              {offer.deliveryDate && (
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.5 }}>
                  <CalendarTodayRoundedIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                  <Typography level="body-xs" sx={{ color: 'text.secondary' }} data-testid="text-delivery-date">
                    {['ASAP', 'DIRECT', 'TODAY', 'NOW', 'IMMEDIATELY'].includes(String(offer.deliveryDate).toUpperCase()) 
                      ? String(offer.deliveryDate).toUpperCase()
                      : new Date(offer.deliveryDate).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric',
                          timeZone: 'America/New_York'
                        })
                    }
                  </Typography>
                </Stack>
              )}
              {offer.deliveryContactName && (
                <Typography level="body-xs" sx={{ color: 'text.secondary', mt: 0.5 }}>
                  Contact: {offer.deliveryContactName}
                  {offer.deliveryContactPhone && ` (${offer.deliveryContactPhone})`}
                </Typography>
              )}
            </Box>
          </Grid>
        </Grid>

        {/* Route Distance (calculated via Google Maps) */}
        {(isCalculatingDistance || routeDistance) && (
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
              <StraightenRoundedIcon sx={{ fontSize: 16, color: 'primary.500' }} />
              <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                Route Distance
              </Typography>
            </Stack>
            {isCalculatingDistance ? (
              <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                Calculating...
              </Typography>
            ) : routeDistance ? (
              <Stack spacing={0.5}>
                <Typography level="body-sm" sx={{ fontWeight: 600 }} data-testid="text-route-distance">
                  {routeDistance.miles.toFixed(1)} miles
                </Typography>
                <Typography level="body-xs" sx={{ color: 'text.secondary' }} data-testid="text-route-duration">
                  Estimated time: {routeDistance.duration}
                </Typography>
              </Stack>
            ) : null}
          </Box>
        )}

        <Divider />

        {/* Cargo Details - Two Column Layout */}
        <Box>
          {offer.cargoDescription && (
            <Typography level="body-sm" sx={{ mb: 1 }} data-testid="text-cargo-description">
              {offer.cargoDescription}
            </Typography>
          )}

          <Grid container spacing={2}>
            {/* Left Column: Vehicle & Specs */}
            <Grid xs={12} sm={6}>
              <Stack spacing={0.5}>
                {offer.vehicleRequired && (
                  <Box>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                      Vehicle
                    </Typography>
                    <Typography level="body-sm" data-testid="text-vehicle-required">
                      {offer.vehicleRequired}
                    </Typography>
                  </Box>
                )}

                {(offer.exactWeightLbs || offer.cargoWeight) && (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <ScaleRoundedIcon sx={{ fontSize: 14, color: 'text.tertiary' }} />
                    <Typography level="body-xs" data-testid="text-cargo-weight">
                      {offer.exactWeightLbs || offer.cargoWeight} lbs
                    </Typography>
                  </Stack>
                )}

                {offer.cargoDimensions && (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <StraightenRoundedIcon sx={{ fontSize: 14, color: 'text.tertiary' }} />
                    <Typography level="body-xs" data-testid="text-cargo-dimensions">
                      {offer.cargoDimensions}
                    </Typography>
                  </Stack>
                )}

                {offer.palletCount && (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <ViewInArRoundedIcon sx={{ fontSize: 14, color: 'text.tertiary' }} />
                    <Typography level="body-xs" data-testid="text-pallet-count">
                      {offer.palletCount} {offer.palletCount === 1 ? 'Pallet' : 'Pallets'}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            </Grid>

            {/* Right Column: Shipment Info */}
            <Grid xs={12} sm={6}>
              <Stack spacing={0.5}>
                {offer.piecesCount && (
                  <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                    Pieces: {offer.piecesCount}
                  </Typography>
                )}

                {offer.serviceType && (
                  <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                    Service: {offer.serviceType.toUpperCase()}
                  </Typography>
                )}

                <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', mt: 0.5 }}>
                  {offer.isFragile && (
                    <Chip size="sm" color="warning" variant="soft">
                      Fragile
                    </Chip>
                  )}
                  {offer.isRefrigerated && (
                    <Chip size="sm" color="primary" variant="soft">
                      Refrigerated
                    </Chip>
                  )}
                  {offer.isHazmat && (
                    <Chip size="sm" color="danger" variant="soft" data-testid="chip-hazmat">
                      Hazmat
                    </Chip>
                  )}
                </Stack>
              </Stack>
            </Grid>
          </Grid>
        </Box>

        {/* Load Requirements */}
        {(offer.loadType || offer.vehicleRequired || offer.requiresDockLevel || offer.isStackable || offer.isCsaFastLoad) && (
          <>
            <Divider />
            <Box>
              <Typography level="title-sm" sx={{ mb: 1 }}>
                Load Requirements
              </Typography>
              
              <Stack spacing={0.5}>
                {offer.loadType && (
                  <Box>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                      Load Type
                    </Typography>
                    <Typography level="body-sm" data-testid="text-load-type">
                      {offer.loadType}
                    </Typography>
                  </Box>
                )}
                
                {offer.vehicleRequired && (
                  <Box sx={{ mt: 0.5 }}>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                      Vehicle Required
                    </Typography>
                    <Typography level="body-sm" data-testid="text-vehicle-required">
                      {offer.vehicleRequired}
                    </Typography>
                  </Box>
                )}
                
                <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap' }}>
                  {offer.requiresDockLevel && (
                    <Chip size="sm" color="primary" variant="soft" data-testid="chip-dock-level">
                      Dock Level
                    </Chip>
                  )}
                  {offer.isStackable && (
                    <Chip size="sm" color="success" variant="soft" data-testid="chip-stackable">
                      Stackable
                    </Chip>
                  )}
                  {offer.isCsaFastLoad && (
                    <Chip size="sm" color="warning" variant="soft" data-testid="chip-csa-fast-load">
                      CSA/Fast Load
                    </Chip>
                  )}
                </Stack>
              </Stack>
            </Box>
          </>
        )}

        {/* Special Instructions / Notes - Between Load Requirements and Posted/Expires */}
        {offer.specialInstructions && (
          <>
            <Divider />
            <Box 
              sx={{ 
                bgcolor: 'warning.softBg', 
                borderRadius: 'sm', 
                p: 1,
                border: '1px solid',
                borderColor: 'warning.outlinedBorder'
              }}
            >
              <Stack direction="row" spacing={1} alignItems="flex-start">
                <InfoRoundedIcon sx={{ fontSize: 14, color: 'warning.600', mt: 0.25 }} />
                <Typography 
                  level="body-sm" 
                  data-testid="text-special-instructions-inline"
                  sx={{ fontWeight: 500 }}
                >
                  {offer.specialInstructions}
                </Typography>
              </Stack>
            </Box>
          </>
        )}

        {/* Posted/Expires Information - Two Column Layout */}
        {(offer.postedAt || offer.expiresAt) && (
          <>
            <Divider />
            <Box>
              <Grid container spacing={2}>
                {/* Left Column: Posted */}
                <Grid xs={12} sm={6}>
                  {offer.postedAt && (
                    <Box>
                      <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                        Posted
                      </Typography>
                      <Typography level="body-sm" data-testid="text-posted-at">
                        {new Date(offer.postedAt).toLocaleString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                          timeZone: 'America/New_York'
                        })} EST
                      </Typography>
                    </Box>
                  )}
                </Grid>

                {/* Right Column: Expires */}
                <Grid xs={12} sm={6}>
                  {offer.expiresAt && (
                    <Box>
                      <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                        Expires
                      </Typography>
                      <Typography level="body-sm" data-testid="text-expires-at">
                        {new Date(offer.expiresAt).toLocaleString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                          timeZone: 'America/New_York'
                        })} EST
                      </Typography>
                    </Box>
                  )}
                </Grid>
              </Grid>
            </Box>
          </>
        )}

        <Divider />

        {/* Broker Information - Two Column Layout */}
        {offer.broker && (
          <>
            <Box>
              <Grid container spacing={2}>
                {/* Left Column: Name & Email */}
                <Grid xs={12} sm={6}>
                  <Stack spacing={0.5}>
                    {(offer.broker.company || offer.broker.name) && (
                      <Typography level="body-sm" data-testid="text-broker-name" sx={{ fontWeight: 600 }}>
                        {offer.broker.company || offer.broker.name}
                      </Typography>
                    )}
                    {offer.broker.email && (
                      <Typography level="body-xs" data-testid="text-broker-email" sx={{ 
                        color: 'text.secondary',
                        wordBreak: 'break-all' 
                      }}>
                        {offer.broker.email}
                      </Typography>
                    )}
                  </Stack>
                </Grid>

                {/* Right Column: Phone */}
                <Grid xs={12} sm={6}>
                  {offer.broker.phone && (
                    <Typography level="body-xs" data-testid="text-broker-phone" sx={{ color: 'text.secondary' }}>
                      {offer.broker.phone}
                    </Typography>
                  )}
                </Grid>
              </Grid>
            </Box>
            <Divider />
          </>
        )}

        {/* Broker Price */}
        {offer.price && offer.price > 0 && (
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
              <AttachMoneyRoundedIcon sx={{ fontSize: 16 }} />
              <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                Broker Price
              </Typography>
            </Stack>
            <Typography level="h4" data-testid="text-broker-price">
              ${offer.price.toLocaleString()}
            </Typography>
          </Box>
        )}

        {/* AI Economic Insights */}
        {(offer as any).aiInsights && (
          <>
            <Divider />
            <Box>
              <AccordionGroup>
                <Accordion defaultExpanded>
                  <AccordionSummary>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <PsychologyRoundedIcon sx={{ fontSize: 18, color: 'primary.500' }} />
                      <Typography level="title-sm" data-testid="text-ai-insights-title">
                        AI Economic Analysis
                      </Typography>
                      <Chip
                        size="sm"
                        variant="soft"
                        color={
                          ((offer as any).aiInsights as AIEconomicInsights).recommendation === "BID"
                            ? "success"
                            : ((offer as any).aiInsights as AIEconomicInsights).recommendation === "PASS"
                            ? "danger"
                            : "warning"
                        }
                        data-testid="chip-ai-recommendation"
                      >
                        {((offer as any).aiInsights as AIEconomicInsights).recommendation}
                      </Chip>
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Stack spacing={2}>
                      {/* Win Probability */}
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                          <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                            Win Probability
                          </Typography>
                          <Typography level="body-sm" fontWeight="bold" data-testid="text-win-probability">
                            {((offer as any).aiInsights as AIEconomicInsights).winProbability}%
                          </Typography>
                        </Stack>
                        <LinearProgress
                          determinate
                          value={((offer as any).aiInsights as AIEconomicInsights).winProbability}
                          color={
                            ((offer as any).aiInsights as AIEconomicInsights).winProbability >= 70
                              ? "success"
                              : ((offer as any).aiInsights as AIEconomicInsights).winProbability >= 40
                              ? "warning"
                              : "danger"
                          }
                          size="sm"
                          data-testid="progress-win-probability"
                        />
                      </Box>

                      {/* Competitiveness Score */}
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                          <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                            Competitiveness
                          </Typography>
                          <Typography level="body-sm" fontWeight="bold" data-testid="text-competitiveness-score">
                            {((offer as any).aiInsights as AIEconomicInsights).competitivenessScore}/100
                          </Typography>
                        </Stack>
                        <LinearProgress
                          determinate
                          value={((offer as any).aiInsights as AIEconomicInsights).competitivenessScore}
                          color="primary"
                          size="sm"
                          data-testid="progress-competitiveness"
                        />
                      </Box>

                      {/* Margin Health */}
                      <Box>
                        <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                          Margin Health
                        </Typography>
                        <Chip
                          size="sm"
                          variant="soft"
                          color={
                            ((offer as any).aiInsights as AIEconomicInsights).marginHealth === "EXCELLENT"
                              ? "success"
                              : ((offer as any).aiInsights as AIEconomicInsights).marginHealth === "GOOD"
                              ? "primary"
                              : ((offer as any).aiInsights as AIEconomicInsights).marginHealth === "FAIR"
                              ? "warning"
                              : "danger"
                          }
                          data-testid="chip-margin-health"
                        >
                          {((offer as any).aiInsights as AIEconomicInsights).marginHealth}
                        </Chip>
                      </Box>

                      {/* Market Rate */}
                      {((offer as any).aiInsights as AIEconomicInsights).marketRate && (
                        <Box>
                          <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                            Estimated Market Rate
                          </Typography>
                          <Typography level="body-sm" fontWeight="bold" data-testid="text-market-rate">
                            ${((offer as any).aiInsights as AIEconomicInsights).marketRate?.toLocaleString()}
                          </Typography>
                        </Box>
                      )}

                      {/* AI Reasoning */}
                      <Box>
                        <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                          AI Analysis
                        </Typography>
                        <Typography level="body-sm" sx={{ color: 'text.secondary' }} data-testid="text-ai-reasoning">
                          {((offer as any).aiInsights as AIEconomicInsights).reasoning}
                        </Typography>
                      </Box>

                      {/* Opportunities */}
                      {((offer as any).aiInsights as AIEconomicInsights).opportunities?.length > 0 && (
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                            <TrendingUpRoundedIcon sx={{ fontSize: 14, color: 'success.500' }} />
                            <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                              Opportunities
                            </Typography>
                          </Stack>
                          <Stack spacing={0.5}>
                            {((offer as any).aiInsights as AIEconomicInsights).opportunities.map((opp: string, idx: number) => (
                              <Stack key={idx} direction="row" spacing={0.5} alignItems="flex-start">
                                <CheckCircleRoundedIcon sx={{ fontSize: 14, color: 'success.500', mt: 0.25 }} />
                                <Typography level="body-xs" sx={{ color: 'text.secondary', flex: 1 }} data-testid={`text-opportunity-${idx}`}>
                                  {opp}
                                </Typography>
                              </Stack>
                            ))}
                          </Stack>
                        </Box>
                      )}

                      {/* Risks */}
                      {((offer as any).aiInsights as AIEconomicInsights).risks?.length > 0 && (
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                            <WarningRoundedIcon sx={{ fontSize: 14, color: 'warning.500' }} />
                            <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                              Risks
                            </Typography>
                          </Stack>
                          <Stack spacing={0.5}>
                            {((offer as any).aiInsights as AIEconomicInsights).risks.map((risk: string, idx: number) => (
                              <Stack key={idx} direction="row" spacing={0.5} alignItems="flex-start">
                                <TrendingDownRoundedIcon sx={{ fontSize: 14, color: 'danger.500', mt: 0.25 }} />
                                <Typography level="body-xs" sx={{ color: 'text.secondary', flex: 1 }} data-testid={`text-risk-${idx}`}>
                                  {risk}
                                </Typography>
                              </Stack>
                            ))}
                          </Stack>
                        </Box>
                      )}
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              </AccordionGroup>
            </Box>
          </>
        )}

        <Divider />

        {/* Bidding Form - Enhanced with Broker/Driver Pricing */}
        <Box>
          <Stack spacing={2}>
            {/* Broker Price */}
            <Box>
              <Typography level="body-xs" sx={{ mb: 0.5, color: 'text.tertiary' }}>
                Broker Price ($)
              </Typography>
              <Input
                type="number"
                value={brokerPrice}
                onChange={(e) => setBrokerPrice(e.target.value)}
                placeholder="Enter broker price"
                startDecorator={<AttachMoneyRoundedIcon />}
                data-testid="input-broker-price"
                disabled={createBidMutation.isPending || autoDispatchMutation.isPending}
              />
              <Typography level="body-xs" sx={{ mt: 0.5, color: 'text.secondary' }}>
                Price you'll charge the broker
              </Typography>
            </Box>

            {/* Driver Price with Recommendation */}
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                <Typography level="body-xs" sx={{ color: 'text.tertiary', flex: 1 }}>
                  Driver Price ($)
                </Typography>
                <Button
                  size="sm"
                  variant="outlined"
                  color="primary"
                  onClick={getDriverPriceRecommendation}
                  loading={isLoadingRecommendation}
                  disabled={createBidMutation.isPending || autoDispatchMutation.isPending || isLoadingRecommendation}
                  data-testid="button-get-recommendation"
                  sx={{ fontSize: '0.75rem', py: 0.25, px: 1 }}
                >
                  Get Recommendation
                </Button>
              </Stack>
              <Input
                type="number"
                value={driverPrice}
                onChange={(e) => setDriverPrice(e.target.value)}
                placeholder="Enter driver price"
                startDecorator={<AttachMoneyRoundedIcon />}
                data-testid="input-driver-price"
                disabled={createBidMutation.isPending || autoDispatchMutation.isPending}
              />
              <Typography level="body-xs" sx={{ mt: 0.5, color: 'text.secondary' }}>
                Price you'll pay the driver
              </Typography>
            </Box>

            {/* Organization Margin Setting Display */}
            {dispatchSettingsData?.settings && (
              <Box
                sx={{
                  p: 1.5,
                  bgcolor: 'primary.softBg',
                  borderRadius: 'sm',
                  border: '1px solid',
                  borderColor: 'primary.200',
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                  <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                    Organization Margin Setting
                  </Typography>
                  <Chip size="sm" variant="soft" color="primary" data-testid="chip-org-margin">
                    {dispatchSettingsData.settings.dispatcherMarginPercent.toFixed(0)}%
                  </Chip>
                </Stack>
                <Typography level="body-xs" sx={{ mt: 0.5, color: 'text.secondary', fontStyle: 'italic' }}>
                  Pricing Engine applies {dispatchSettingsData.settings.dispatcherMarginPercent.toFixed(0)}% margin on all bids
                </Typography>
              </Box>
            )}

            {/* Margin Display */}
            {brokerPrice && driverPrice && (
              <Box
                sx={{
                  p: 1.5,
                  bgcolor: calculatedMargin > 0 ? 'success.softBg' : 'danger.softBg',
                  borderRadius: 'sm',
                }}
              >
                <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                  Calculated Margin
                </Typography>
                <Stack direction="row" spacing={2} alignItems="baseline">
                  <Typography 
                    level="h4" 
                    data-testid="text-calculated-margin"
                    sx={{ color: calculatedMargin > 0 ? 'success.500' : 'danger.500' }}
                  >
                    ${calculatedMargin.toFixed(2)}
                  </Typography>
                  <Typography 
                    level="body-sm" 
                    data-testid="text-calculated-margin-percent"
                    sx={{ color: calculatedMargin > 0 ? 'success.600' : 'danger.600' }}
                  >
                    ({calculatedMarginPercent.toFixed(1)}%)
                  </Typography>
                </Stack>
              </Box>
            )}

            <Divider />

            {/* Email Content - Editable styled template section */}
            <Box>
              <Typography level="body-xs" sx={{ mb: 0.5, color: 'text.tertiary' }}>
                Email Content (editable)
              </Typography>
              <Textarea
                data-testid="input-custom-body-text"
                value={customBodyText}
                onChange={(e) => setCustomBodyText(e.target.value)}
                placeholder="MC# 123456&#10;Truck is 50 miles out&#10;Dims: 147x55x71&#10;ETA is 1h 30m (per Google Maps)"
                minRows={4}
                maxRows={6}
                disabled={createBidMutation.isPending || autoDispatchMutation.isPending}
                sx={{
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  lineHeight: 1.6,
                }}
              />
              <Typography level="body-xs" sx={{ mt: 0.5, color: 'text.tertiary', fontStyle: 'italic' }}>
                This appears in the styled email body. Edit MC#, Dims, Truck location, ETA as needed.
              </Typography>
            </Box>

            <Button
              onClick={handleSubmitBid}
              loading={createBidMutation.isPending}
              disabled={!brokerPrice || !driverPrice || !selectedVehicleId || createBidMutation.isPending || autoDispatchMutation.isPending}
              data-testid="button-submit-bid"
              fullWidth
            >
              Submit Bid
            </Button>

            {/* Auto-Dispatch Button */}
            <Button
              onClick={() => autoDispatchMutation.mutate(undefined)}
              loading={autoDispatchMutation.isPending}
              disabled={createBidMutation.isPending || autoDispatchMutation.isPending}
              data-testid="button-auto-dispatch"
              fullWidth
              variant="soft"
              color="primary"
              startDecorator={<PsychologyRoundedIcon />}
            >
              Auto-Dispatch with AI
            </Button>
          </Stack>
        </Box>
        </Box>

        {/* Right Column - Vehicle Selection Table */}
        <Box
          sx={{
            flex: 1,
            minWidth: 600,
            overflowY: 'auto',
            p: 2,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <VehicleSelectorTable
            offer={offer}
            selectedVehicleId={selectedVehicleId}
            onVehicleSelect={(vehicleId, driverId) => {
              setSelectedVehicleId(vehicleId);
              setSelectedDriverId(driverId);
            }}
          />
        </Box>
      </Box>

      {/* Confirmation Modal for unsaved notes */}
      <Modal open={pendingOfferSwitch} onClose={() => setPendingOfferSwitch(false)}>
        <ModalDialog variant="outlined" role="alertdialog">
          <DialogTitle>
            Unsaved Notes
          </DialogTitle>
          <DialogContent>
            You have unsaved notes for the previous offer. Do you want to discard them and switch to the new offer?
          </DialogContent>
          <DialogActions>
            <Button variant="solid" color="danger" onClick={handleDiscardAndSwitch}>
              Discard & Switch
            </Button>
            <Button variant="plain" color="neutral" onClick={handleKeepNotes}>
              Go Back
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </Sheet>
  );
}
