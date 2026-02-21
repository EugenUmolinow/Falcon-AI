import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Stack,
  IconButton,
  Input,
  Textarea,
  Button,
  Divider,
  Chip,
  Sheet,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  AccordionGroup,
  LinearProgress,
  Select,
  Option,
  FormControl,
  FormLabel,
  ToggleButtonGroup,
  Skeleton,
} from '@mui/joy';
import { keyframes } from '@emotion/react';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import { useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { DispatchAnalysisPanel } from './DispatchAnalysisPanel';
import type { DispatchContextAnalysis } from '@shared/schema';

interface BidWithDetails {
  id: number;
  offerId: number;
  price: number;
  brokerPrice: number | null;
  driverPrice: number | null;
  margin: number | null;
  marginPercent: number | null;
  assignedDriverId: number | null;
  assignedVehicleId: number | null;
  approvalStatus: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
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
  marketRateRange: string | null;
  minimumApplied: boolean | null;
  minimumGuarantee: number | null;
  confidence: string | null;
  calculationMethod: string | null;
  weightRange: string | null;
  specialMultiplier: number | null;
  appliedSurcharges: string | null;
  contextAnalysis: string | null;
  offer?: {
    id: number;
    pickupCity: string;
    pickupState: string;
    deliveryCity: string;
    deliveryState: string;
    distanceMiles: number | null;
    cargoWeight: number | null;
    equipmentType: string | null;
    brokerEmail: string | null;
  };
  assignedDriver?: {
    id: number;
    firstName: string;
    lastName: string;
  } | null;
  assignedVehicle?: {
    id: number;
    vehicleNumber: string;
    vehicleType: string;
  } | null;
}

interface BidDetailSidebarProps {
  bid: BidWithDetails;
  onClose: () => void;
  onBidUpdated?: () => void;
}

const slideIn = keyframes`
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
`;

const fadeIn = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`;

function SidebarSkeleton({ onClose }: { onClose: () => void }) {
  return (
    <Box sx={{ p: 2, animation: `${fadeIn} 0.2s ease-out` }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Skeleton variant="text" level="h4" sx={{ width: 120 }} />
        <IconButton onClick={onClose} data-testid="button-close-sidebar-skeleton">
          <CloseRoundedIcon />
        </IconButton>
      </Stack>
      
      <Stack direction="row" alignItems="center" spacing={1} mb={3}>
        <Skeleton variant="circular" width={24} height={24} />
        <Skeleton variant="text" sx={{ width: '70%' }} />
      </Stack>

      <Box sx={{ mb: 3 }}>
        <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 'md', mb: 2 }} />
        <Stack spacing={1}>
          <Skeleton variant="text" sx={{ width: '60%' }} />
          <Skeleton variant="text" sx={{ width: '80%' }} />
          <Skeleton variant="text" sx={{ width: '40%' }} />
        </Stack>
      </Box>

      <Divider sx={{ my: 2 }} />

      <Box sx={{ mb: 3 }}>
        <Skeleton variant="text" level="title-sm" sx={{ width: 150, mb: 1 }} />
        <Skeleton variant="rectangular" height={80} sx={{ borderRadius: 'md' }} />
      </Box>

      <Stack direction="row" spacing={1}>
        <Skeleton variant="rectangular" height={36} sx={{ flex: 1, borderRadius: 'md' }} />
        <Skeleton variant="rectangular" height={36} sx={{ flex: 1, borderRadius: 'md' }} />
      </Stack>
    </Box>
  );
}

export default function BidDetailSidebar({ bid, onClose, onBidUpdated }: BidDetailSidebarProps) {
  const [isContentReady, setIsContentReady] = useState(false);
  const [adjustedPrice, setAdjustedPrice] = useState<string>(bid.price?.toString() || '');
  const [approvalNotes, setApprovalNotes] = useState<string>('');
  // Removed rejectReason - using approvalNotes for both approve and reject
  
  const [feedbackOutcome, setFeedbackOutcome] = useState<string>(bid.outcome || '');
  const [feedbackFinalPrice, setFeedbackFinalPrice] = useState<string>(bid.finalPrice?.toString() || '');
  const [feedbackLossReason, setFeedbackLossReason] = useState<string>(bid.lossReason || '');
  const [feedbackCompetitorPrice, setFeedbackCompetitorPrice] = useState<string>(bid.competitorPrice?.toString() || '');
  const [feedbackQuality, setFeedbackQuality] = useState<number>(bid.loadQuality || 0);
  const [feedbackTags, setFeedbackTags] = useState<string[]>(() => {
    try {
      return bid.brokerTags ? JSON.parse(bid.brokerTags) : [];
    } catch {
      return [];
    }
  });
  const [feedbackNotes, setFeedbackNotes] = useState<string>(bid.dispatcherFeedback || '');
  
  const { toast } = useToast();

  const isPendingApproval = bid.approvalStatus === 'pending_approval';
  const isApproved = bid.approvalStatus === 'approved';

  // Parse contextAnalysis once at the top - single source of truth
  const parsedContextAnalysis: DispatchContextAnalysis | null = (() => {
    if (!bid.contextAnalysis) return null;
    try {
      return JSON.parse(bid.contextAnalysis) as DispatchContextAnalysis;
    } catch {
      return null;
    }
  })();

  // When contextAnalysis exists, use it as the source of truth for pricing data
  const hasContextAnalysis = parsedContextAnalysis !== null;

  useEffect(() => {
    setIsContentReady(false);
    const timer = setTimeout(() => {
      setIsContentReady(true);
    }, 250);
    return () => clearTimeout(timer);
  }, [bid.id]);

  const approveMutation = useMutation({
    mutationFn: async () => {
      console.log('[BidDetailSidebar] Approve mutation called for bid:', bid.id);
      try {
        const response = await apiRequest('POST', `/api/bids/${bid.id}/approve`, {
          adjustedPrice: parseFloat(adjustedPrice) || bid.price,
          notes: approvalNotes,
        });
        console.log('[BidDetailSidebar] Approve response:', response);
        return response;
      } catch (err) {
        console.error('[BidDetailSidebar] Approve fetch error:', err, String(err));
        throw err;
      }
    },
    onSuccess: () => {
      console.log('[BidDetailSidebar] Approve success');
      toast({ title: 'Bid approved', description: 'Email sent to broker' });
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      onBidUpdated?.();
    },
    onError: (error: Error) => {
      console.error('[BidDetailSidebar] Approve error:', error, error.message, String(error));
      toast({ title: 'Error', description: error.message || 'Unknown error', variant: 'destructive' });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      console.log('[BidDetailSidebar] Reject mutation called for bid:', bid.id);
      try {
        const response = await apiRequest('POST', `/api/bids/${bid.id}/reject-approval`, {
          reason: approvalNotes, // Use same notes field for both approve and reject
        });
        console.log('[BidDetailSidebar] Reject response:', response);
        return response;
      } catch (err) {
        console.error('[BidDetailSidebar] Reject fetch error:', err, String(err));
        throw err;
      }
    },
    onSuccess: () => {
      console.log('[BidDetailSidebar] Reject success');
      toast({ title: 'Bid rejected', description: 'Bid will not be sent to broker' });
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      onBidUpdated?.();
    },
    onError: (error: Error) => {
      console.error('[BidDetailSidebar] Reject error:', error, error.message, String(error));
      toast({ title: 'Error', description: error.message || 'Unknown error', variant: 'destructive' });
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/bids/${bid.id}/feedback`, {
        outcome: feedbackOutcome || undefined,
        finalPrice: feedbackFinalPrice ? parseFloat(feedbackFinalPrice) : undefined,
        lossReason: feedbackLossReason || undefined,
        competitorPrice: feedbackCompetitorPrice ? parseFloat(feedbackCompetitorPrice) : undefined,
        loadQuality: feedbackQuality || undefined,
        brokerTags: feedbackTags.length > 0 ? feedbackTags : undefined,
        dispatcherFeedback: feedbackNotes || undefined,
      });
    },
    onSuccess: () => {
      toast({ title: 'Feedback saved', description: 'Data saved for AI training' });
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      onBidUpdated?.();
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const renderStars = (rating: number, onChange: (val: number) => void) => {
    return (
      <Stack direction="row" spacing={0.5}>
        {[1, 2, 3, 4, 5].map((star) => (
          <IconButton
            key={star}
            size="sm"
            variant="plain"
            color={star <= rating ? 'warning' : 'neutral'}
            onClick={() => onChange(star)}
            data-testid={`star-rating-${star}`}
          >
            {star <= rating ? <StarRoundedIcon /> : <StarBorderRoundedIcon />}
          </IconButton>
        ))}
      </Stack>
    );
  };

  const calculateBaseCost = () => {
    const baseRate = bid.baseRatePerMile || 2.85;
    const distance = bid.distanceMiles || bid.offer?.distanceMiles || 0;
    return baseRate * distance;
  };

  const formatCurrency = (value: number | null | undefined) => {
    if (value === null || value === undefined) return 'N/A';
    return `$${value.toFixed(2)}`;
  };

  // Parse appliedSurcharges from JSON string to array
  const parsedSurcharges: string[] = (() => {
    if (!bid.appliedSurcharges) return [];
    try {
      const parsed = JSON.parse(bid.appliedSurcharges);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  // Determine if a surcharge is a discount (negative) or premium (positive)
  const isDiscount = (label: string) => label.includes('-') || label.toLowerCase().includes('discount');
  
  // Calculate per-mile rates
  const distance = bid.distanceMiles || bid.offer?.distanceMiles || 0;
  const brokerPerMile = distance > 0 ? bid.price / distance : 0;
  const driverPerMile = distance > 0 && bid.driverPrice ? bid.driverPrice / distance : 0;

  return (
    <Sheet
      sx={{
        position: 'fixed',
        top: 0,
        right: 0,
        width: { xs: '100%', md: 480 },
        height: '100vh',
        overflow: 'auto',
        zIndex: 9999,
        boxShadow: 'lg',
        borderLeft: '1px solid',
        borderColor: 'divider',
        animation: `${slideIn} 0.25s ease-out`,
      }}
      data-testid="bid-detail-sidebar"
    >
      {!isContentReady ? (
        <SidebarSkeleton onClose={onClose} />
      ) : (
      <Box sx={{ p: 2, animation: `${fadeIn} 0.2s ease-out` }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography level="h4" data-testid="text-bid-id">
            Bid #{bid.id}
          </Typography>
          <Stack direction="row" spacing={1}>
            {isPendingApproval && (
              <Chip color="warning" size="sm" data-testid="chip-pending-approval">
                Pending Approval
              </Chip>
            )}
            <IconButton onClick={onClose} data-testid="button-close-sidebar">
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </Stack>

        <Stack direction="row" alignItems="center" spacing={1} mb={2}>
          <LocationOnRoundedIcon color="primary" />
          <Box>
            <Typography level="title-md" data-testid="text-route">
              {bid.offer?.pickupCity}, {bid.offer?.pickupState} → {bid.offer?.deliveryCity}, {bid.offer?.deliveryState}
            </Typography>
            <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
              {bid.offer?.distanceMiles ? `${bid.offer.distanceMiles} miles` : ''}{bid.offer?.distanceMiles && bid.offer?.equipmentType ? ' • ' : ''}{bid.offer?.equipmentType || ''}
            </Typography>
          </Box>
        </Stack>

        {/* Our Bid price - always shown prominently at the top */}
        <Box sx={{ 
          textAlign: 'center', 
          py: 2, 
          mb: 2,
          bgcolor: 'success.softBg',
          borderRadius: 'md',
          border: '1px solid',
          borderColor: 'success.outlinedBorder'
        }}>
          <Typography level="body-xs" sx={{ color: 'text.secondary', mb: 0.5 }}>
            Our Bid
          </Typography>
          <Typography level="h2" color="success" data-testid="text-bid-price">
            {formatCurrency(bid.price)}
          </Typography>
          {bid.aiConfidence && (
            <Stack direction="row" justifyContent="center" spacing={2} mt={1}>
              <Chip size="sm" color="primary" startDecorator={<PsychologyRoundedIcon />}>
                AI Confidence: {bid.aiConfidence.toFixed(0)}%
              </Chip>
              {bid.aiWinProbability && (
                <Chip size="sm" color="success">
                  Win Prob: {bid.aiWinProbability.toFixed(0)}%
                </Chip>
              )}
            </Stack>
          )}
        </Box>

        {/* Show DispatchAnalysisPanel for pending approval bids with context analysis */}
        {isPendingApproval && parsedContextAnalysis && (
          <Box sx={{ mb: 2 }}>
            <DispatchAnalysisPanel analysis={parsedContextAnalysis} />
          </Box>
        )}

        <AccordionGroup sx={{ mb: 2 }}>

          {/* Economics section - hide when DispatchAnalysisPanel is shown (it has this data) */}
          {!hasContextAnalysis && (
            <Accordion defaultExpanded>
              <AccordionSummary>
                <Stack direction="row" spacing={1} alignItems="center">
                  <TrendingUpRoundedIcon color="primary" />
                  <Typography level="title-sm">Economics</Typography>
                </Stack>
              </AccordionSummary>
              <AccordionDetails>
                <Stack spacing={1}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography level="body-sm">Driver Cost:</Typography>
                    <Typography level="body-sm" fontWeight="md" data-testid="text-driver-cost">
                      {formatCurrency(bid.driverPrice)}
                    </Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography level="body-sm">Our Margin:</Typography>
                    <Typography level="body-sm" fontWeight="md" color="success" data-testid="text-margin">
                      {formatCurrency(bid.margin)} ({bid.marginPercent?.toFixed(1) || 0}%)
                    </Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography level="body-sm">Deadhead:</Typography>
                    <Typography level="body-sm" fontWeight="md" data-testid="text-deadhead">
                      {bid.deadheadMiles?.toFixed(1) || 'N/A'} mi
                    </Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography level="body-sm">$/Loaded Mile:</Typography>
                    <Typography level="body-sm" fontWeight="md" data-testid="text-per-mile">
                      {bid.offer?.distanceMiles 
                        ? formatCurrency(bid.price / bid.offer.distanceMiles)
                        : 'N/A'}
                    </Typography>
                  </Stack>
                </Stack>
              </AccordionDetails>
            </Accordion>
          )}

          {/* Price Breakdown section - hide when DispatchAnalysisPanel is shown (it has complete pricing) */}
          {!hasContextAnalysis && (
          <Accordion defaultExpanded>
            <AccordionSummary>
              <Stack direction="row" spacing={1} alignItems="center">
                <ReceiptLongRoundedIcon color="primary" />
                <Typography level="title-sm">Price Breakdown (Unified Pricing Engine v2.0)</Typography>
                {bid.confidence && (
                  <Chip 
                    size="sm" 
                    color={bid.confidence === 'HIGH' ? 'success' : bid.confidence === 'MEDIUM' ? 'warning' : 'danger'}
                    data-testid="chip-confidence"
                  >
                    {bid.confidence}
                  </Chip>
                )}
              </Stack>
            </AccordionSummary>
            <AccordionDetails>
              <Stack spacing={1.5} sx={{ fontSize: 'sm' }}>
                <Typography level="body-xs" sx={{ color: 'text.tertiary', fontStyle: 'italic' }}>
                  Step 1: Market Rate by Distance
                </Typography>
                <Stack direction="row" justifyContent="space-between" sx={{ pl: 1 }}>
                  <Typography level="body-xs">
                    Market Rate {bid.marketRateRange ? `(${bid.marketRateRange})` : ''}: ${bid.baseRatePerMile?.toFixed(2) || '2.85'}/mi
                  </Typography>
                  <Typography level="body-xs" fontWeight="md">
                    × {bid.offer?.distanceMiles?.toFixed(0) || 0} mi = {formatCurrency(calculateBaseCost())}
                  </Typography>
                </Stack>

                <Typography level="body-xs" sx={{ color: 'text.tertiary', fontStyle: 'italic', mt: 1 }}>
                  Step 2: Weight Adjustment
                </Typography>
                <Stack direction="row" justifyContent="space-between" sx={{ pl: 1 }}>
                  <Typography level="body-xs">
                    Weight: {bid.offer?.cargoWeight?.toLocaleString() || 0} lbs {bid.weightRange ? `(${bid.weightRange})` : ''}
                  </Typography>
                  <Typography level="body-xs" fontWeight="md">
                    × {bid.weightMultiplier?.toFixed(2) || '1.00'}x
                  </Typography>
                </Stack>

                <Typography level="body-xs" sx={{ color: 'text.tertiary', fontStyle: 'italic', mt: 1 }}>
                  Step 3: Vehicle Type
                </Typography>
                <Stack direction="row" justifyContent="space-between" sx={{ pl: 1 }}>
                  <Typography level="body-xs">
                    {bid.offer?.equipmentType || 'Standard'}
                  </Typography>
                  <Typography level="body-xs" fontWeight="md">
                    × {bid.vehicleTypeMultiplier?.toFixed(2) || '1.00'}x
                  </Typography>
                </Stack>

                <Typography level="body-xs" sx={{ color: 'text.tertiary', fontStyle: 'italic', mt: 1 }}>
                  Step 4: Surcharges & Discounts
                </Typography>
                {parsedSurcharges.length > 0 ? (
                  <Stack spacing={0.5} sx={{ pl: 1 }}>
                    {parsedSurcharges.map((surcharge, idx) => (
                      <Stack key={idx} direction="row" justifyContent="space-between" alignItems="center">
                        <Typography level="body-xs">
                          {isDiscount(surcharge) ? '✓' : '●'} {surcharge}
                        </Typography>
                        <Chip 
                          size="sm" 
                          variant="soft"
                          color={isDiscount(surcharge) ? 'success' : 'warning'}
                          sx={{ fontSize: '10px', minHeight: '18px' }}
                        >
                          {isDiscount(surcharge) ? 'Discount' : 'Premium'}
                        </Chip>
                      </Stack>
                    ))}
                    <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5, pt: 0.5, borderTop: '1px dashed', borderColor: 'divider' }}>
                      <Typography level="body-xs" fontWeight="md">Combined Multiplier:</Typography>
                      <Typography level="body-xs" fontWeight="md" color={bid.specialMultiplier && bid.specialMultiplier < 1 ? 'success' : bid.specialMultiplier && bid.specialMultiplier > 1 ? 'warning' : 'neutral'}>
                        × {bid.specialMultiplier?.toFixed(3) || '1.000'}x
                      </Typography>
                    </Stack>
                  </Stack>
                ) : (
                  <Stack direction="row" justifyContent="space-between" sx={{ pl: 1 }}>
                    <Typography level="body-xs" sx={{ color: 'text.secondary' }}>No special adjustments</Typography>
                    <Typography level="body-xs" fontWeight="md">× 1.00x</Typography>
                  </Stack>
                )}

                <Divider sx={{ my: 1 }} />
                
                <Typography level="body-xs" sx={{ color: 'text.tertiary', fontStyle: 'italic' }}>
                  Step 5: Calculated vs Minimum Guarantee
                </Typography>
                <Stack spacing={0.5} sx={{ pl: 1 }}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography level="body-xs">Calculated Price:</Typography>
                    <Typography level="body-xs" fontWeight="md">
                      {formatCurrency(calculateBaseCost() * (bid.weightMultiplier || 1) * (bid.vehicleTypeMultiplier || 1) * (bid.specialMultiplier || 1))}
                    </Typography>
                  </Stack>
                  {bid.minimumGuarantee && bid.minimumGuarantee > 0 && (
                    <Stack direction="row" justifyContent="space-between">
                      <Typography level="body-xs">Minimum Guarantee:</Typography>
                      <Typography level="body-xs" fontWeight="md" color={bid.minimumApplied ? 'success' : 'neutral'}>
                        {formatCurrency(bid.minimumGuarantee)} {bid.minimumApplied && '✓ Applied'}
                      </Typography>
                    </Stack>
                  )}
                </Stack>

                <Divider sx={{ my: 1 }} />

                <Stack direction="row" justifyContent="space-between" sx={{ bgcolor: 'background.level1', p: 1, borderRadius: 'sm' }}>
                  <Typography level="body-sm" fontWeight="lg">Driver Cost (MAX):</Typography>
                  <Typography level="body-sm" fontWeight="lg">{formatCurrency(bid.driverPrice)}</Typography>
                </Stack>

                {bid.deadheadCost && bid.deadheadCost > 0 && (
                  <Stack direction="row" justifyContent="space-between" sx={{ pl: 1 }}>
                    <Typography level="body-xs">+ Deadhead ({bid.deadheadMiles?.toFixed(0) || 0} mi × $1.50/mi)</Typography>
                    <Typography level="body-xs" fontWeight="md">+{formatCurrency(bid.deadheadCost)}</Typography>
                  </Stack>
                )}

                <Typography level="body-xs" sx={{ color: 'text.tertiary', fontStyle: 'italic', mt: 1 }}>
                  Dispatcher Margin
                </Typography>
                <Stack direction="row" justifyContent="space-between" sx={{ pl: 1 }}>
                  <Typography level="body-xs">Organization Margin ({bid.marginPercent?.toFixed(0) || 0}%)</Typography>
                  <Typography level="body-xs" fontWeight="md" color="success">+{formatCurrency(bid.margin)}</Typography>
                </Stack>

                <Divider sx={{ my: 1 }} />
                
                <Stack direction="row" justifyContent="space-between" sx={{ bgcolor: 'success.softBg', p: 1.5, borderRadius: 'sm' }}>
                  <Typography level="title-md" color="success">FINAL BID TO BROKER</Typography>
                  <Typography level="title-md" color="success">{formatCurrency(bid.price)}</Typography>
                </Stack>

                {/* Per-Mile Rates Summary */}
                <Stack 
                  direction="row" 
                  spacing={2} 
                  justifyContent="center" 
                  sx={{ 
                    mt: 1.5, 
                    p: 1, 
                    bgcolor: 'background.level1', 
                    borderRadius: 'sm',
                    border: '1px solid',
                    borderColor: 'divider'
                  }}
                >
                  <Stack alignItems="center">
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>Broker $/mi</Typography>
                    <Typography level="body-sm" fontWeight="lg" color="primary">
                      ${brokerPerMile.toFixed(2)}
                    </Typography>
                  </Stack>
                  <Divider orientation="vertical" />
                  <Stack alignItems="center">
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>Driver $/mi</Typography>
                    <Typography level="body-sm" fontWeight="lg">
                      ${driverPerMile.toFixed(2)}
                    </Typography>
                  </Stack>
                  <Divider orientation="vertical" />
                  <Stack alignItems="center">
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>Margin $/mi</Typography>
                    <Typography level="body-sm" fontWeight="lg" color="success">
                      ${(brokerPerMile - driverPerMile).toFixed(2)}
                    </Typography>
                  </Stack>
                </Stack>

                {bid.calculationMethod && (
                  <Typography level="body-xs" sx={{ color: 'text.tertiary', textAlign: 'center', mt: 1 }}>
                    Calculated by: {bid.calculationMethod}
                  </Typography>
                )}
              </Stack>
            </AccordionDetails>
          </Accordion>
          )}

          {/* Vehicle Match section - hide when DispatchAnalysisPanel is shown (it has Driver & Vehicle section) */}
          {!hasContextAnalysis && (
          <Accordion>
            <AccordionSummary>
              <Stack direction="row" spacing={1} alignItems="center">
                <LocalShippingRoundedIcon color="primary" />
                <Typography level="title-sm">Vehicle Match</Typography>
              </Stack>
            </AccordionSummary>
            <AccordionDetails>
              <Stack spacing={1}>
                {bid.assignedVehicle && (
                  <Typography level="body-sm" data-testid="text-vehicle">
                    Unit #{bid.assignedVehicle.vehicleNumber} • {bid.assignedVehicle.vehicleType}
                  </Typography>
                )}
                {bid.assignedDriver && (
                  <Typography level="body-sm" data-testid="text-driver">
                    Driver: {bid.assignedDriver.firstName} {bid.assignedDriver.lastName}
                  </Typography>
                )}
                {bid.deadheadMiles && (
                  <Typography level="body-sm">
                    {bid.deadheadMiles.toFixed(1)} mi away from pickup
                  </Typography>
                )}
                {bid.notes && (
                  <Typography level="body-xs" sx={{ mt: 1, fontStyle: 'italic' }}>
                    {bid.notes}
                  </Typography>
                )}
              </Stack>
            </AccordionDetails>
          </Accordion>
          )}
        </AccordionGroup>

        <Divider sx={{ my: 2 }} />

        {isPendingApproval && (
          <Box sx={{ mb: 3 }}>
            <Typography level="title-sm" mb={2}>
              <PsychologyRoundedIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
              Dispatcher Approval
            </Typography>
            
            <Stack spacing={2}>
              <FormControl>
                <FormLabel>Adjust Price (optional)</FormLabel>
                <Input
                  type="number"
                  value={adjustedPrice}
                  onChange={(e) => setAdjustedPrice(e.target.value)}
                  startDecorator="$"
                  data-testid="input-adjusted-price"
                />
              </FormControl>
              
              <FormControl>
                <FormLabel>Notes (optional)</FormLabel>
                <Textarea
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  placeholder="Add any notes for this bid..."
                  minRows={2}
                  data-testid="input-approval-notes"
                />
              </FormControl>

              <Stack direction="row" spacing={2}>
                <Button
                  color="success"
                  startDecorator={<CheckCircleRoundedIcon />}
                  onClick={() => approveMutation.mutate()}
                  loading={approveMutation.isPending}
                  fullWidth
                  data-testid="button-approve-bid"
                >
                  Approve & Send
                </Button>
                <Button
                  color="danger"
                  variant="outlined"
                  startDecorator={<CancelRoundedIcon />}
                  onClick={() => rejectMutation.mutate()}
                  loading={rejectMutation.isPending}
                  fullWidth
                  data-testid="button-reject-bid"
                >
                  Reject
                </Button>
              </Stack>
            </Stack>
          </Box>
        )}

        {isApproved && (
          <Box>
            <Typography level="title-sm" mb={2}>
              <StarRoundedIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
              Outcome Feedback (for AI Training)
            </Typography>

            <Stack spacing={2}>
              <FormControl>
                <FormLabel>Result</FormLabel>
                <Select
                  value={feedbackOutcome}
                  onChange={(_, value) => setFeedbackOutcome(value as string)}
                  placeholder="Select outcome..."
                  data-testid="select-outcome"
                >
                  <Option value="won">Won</Option>
                  <Option value="lost">Lost</Option>
                  <Option value="no_response">No Response</Option>
                  <Option value="withdrawn">Withdrawn</Option>
                </Select>
              </FormControl>

              {feedbackOutcome === 'won' && (
                <FormControl>
                  <FormLabel>Final Price (if negotiated)</FormLabel>
                  <Input
                    type="number"
                    value={feedbackFinalPrice}
                    onChange={(e) => setFeedbackFinalPrice(e.target.value)}
                    startDecorator="$"
                    placeholder={bid.price?.toString()}
                    data-testid="input-final-price"
                  />
                </FormControl>
              )}

              {feedbackOutcome === 'lost' && (
                <>
                  <FormControl>
                    <FormLabel>Reason for Loss</FormLabel>
                    <Select
                      value={feedbackLossReason}
                      onChange={(_, value) => setFeedbackLossReason(value as string)}
                      placeholder="Select reason..."
                      data-testid="select-loss-reason"
                    >
                      <Option value="price_too_high">Price Too High</Option>
                      <Option value="slow_response">Slow Response</Option>
                      <Option value="equipment_mismatch">Equipment Mismatch</Option>
                      <Option value="broker_choice">Broker Chose Another</Option>
                      <Option value="other">Other</Option>
                    </Select>
                  </FormControl>
                  <FormControl>
                    <FormLabel>Competitor Price (if known)</FormLabel>
                    <Input
                      type="number"
                      value={feedbackCompetitorPrice}
                      onChange={(e) => setFeedbackCompetitorPrice(e.target.value)}
                      startDecorator="$"
                      data-testid="input-competitor-price"
                    />
                  </FormControl>
                </>
              )}

              <FormControl>
                <FormLabel>Load Quality Rating</FormLabel>
                {renderStars(feedbackQuality, setFeedbackQuality)}
              </FormControl>

              <FormControl>
                <FormLabel>Broker Tags</FormLabel>
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                  {['quick_response', 'negotiated', 'repeat_customer', 'ghost'].map((tag) => (
                    <Chip
                      key={tag}
                      size="sm"
                      variant={feedbackTags.includes(tag) ? 'solid' : 'outlined'}
                      color={feedbackTags.includes(tag) ? 'primary' : 'neutral'}
                      onClick={() => {
                        if (feedbackTags.includes(tag)) {
                          setFeedbackTags(feedbackTags.filter(t => t !== tag));
                        } else {
                          setFeedbackTags([...feedbackTags, tag]);
                        }
                      }}
                      sx={{ cursor: 'pointer' }}
                      data-testid={`chip-tag-${tag}`}
                    >
                      {tag.replace(/_/g, ' ')}
                    </Chip>
                  ))}
                </Stack>
              </FormControl>

              <FormControl>
                <FormLabel>Notes for AI</FormLabel>
                <Textarea
                  value={feedbackNotes}
                  onChange={(e) => setFeedbackNotes(e.target.value)}
                  placeholder="Any additional context for AI training..."
                  minRows={2}
                  data-testid="input-feedback-notes"
                />
              </FormControl>

              <Button
                color="primary"
                onClick={() => feedbackMutation.mutate()}
                loading={feedbackMutation.isPending}
                data-testid="button-save-feedback"
              >
                Save Feedback
              </Button>
            </Stack>
          </Box>
        )}
      </Box>
      )}
    </Sheet>
  );
}
