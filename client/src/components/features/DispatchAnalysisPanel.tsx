/**
 * DispatchAnalysisPanel
 * Visual breakdown of semi-auto dispatch decision rationale
 * Shows driver selection, load suitability, timing verification, and pricing
 */

import { Sheet, Typography, Box, Chip, Accordion, AccordionSummary, AccordionDetails, Divider } from "@mui/joy";
import { ExpandMore, CheckCircle, Warning, Cancel, LocalShipping, Scale, AccessTime, AttachMoney } from "@mui/icons-material";
import type { DispatchContextAnalysis } from "@shared/schema";

interface Props {
  analysis: DispatchContextAnalysis;
}

function StatusIcon({ status }: { status: 'ok' | 'warning' | 'error' }) {
  switch (status) {
    case 'ok':
      return <CheckCircle sx={{ color: 'success.500', fontSize: 18 }} />;
    case 'warning':
      return <Warning sx={{ color: 'warning.500', fontSize: 18 }} />;
    case 'error':
      return <Cancel sx={{ color: 'danger.500', fontSize: 18 }} />;
  }
}

function InfoRow({ label, value, status }: { label: string; value: string | number | null; status?: 'ok' | 'warning' | 'error' }) {
  if (value === null || value === undefined) return null;
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 0.5 }}>
      <Typography level="body-sm" sx={{ color: 'text.secondary' }}>{label}</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {status && <StatusIcon status={status} />}
        <Typography level="body-sm" fontWeight="md">{value}</Typography>
      </Box>
    </Box>
  );
}

function FlagsSection({ flags }: { flags: DispatchContextAnalysis['flags'] }) {
  if (!flags.hasWarnings && !flags.hasBlockingIssues) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, bgcolor: 'success.softBg', borderRadius: 'sm' }}>
        <CheckCircle sx={{ color: 'success.500' }} />
        <Typography level="body-sm" sx={{ color: 'success.700' }}>All checks passed - ready for approval</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {flags.blockingIssues.map((issue, i) => (
        <Box key={`block-${i}`} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, p: 1, bgcolor: 'danger.softBg', borderRadius: 'sm' }}>
          <Cancel sx={{ color: 'danger.500', flexShrink: 0, mt: 0.25 }} />
          <Typography level="body-sm" sx={{ color: 'danger.700' }}>{issue}</Typography>
        </Box>
      ))}
      {flags.warnings.map((warning, i) => (
        <Box key={`warn-${i}`} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, p: 1, bgcolor: 'warning.softBg', borderRadius: 'sm' }}>
          <Warning sx={{ color: 'warning.600', flexShrink: 0, mt: 0.25 }} />
          <Typography level="body-sm" sx={{ color: 'warning.700' }}>{warning}</Typography>
        </Box>
      ))}
    </Box>
  );
}

function DriverSelectionSection({ data }: { data: DispatchContextAnalysis['driverSelection'] }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <InfoRow label="Vehicle" value={`#${data.vehicleNumber} (${data.vehicleType})`} />
      <InfoRow label="Driver" value={data.driverName} />
      {data.driverType && <InfoRow label="Driver Type" value={data.driverType === 'team' ? 'Team Drivers' : 'Solo Driver'} />}
      <InfoRow label="Deadhead" value={`${data.deadheadMiles} mi`} status={data.deadheadMiles > 100 ? 'warning' : 'ok'} />
      {data.currentLocation && <InfoRow label="Current Location" value={data.currentLocation} />}
      <InfoRow label="GPS Status" value={data.isMoving ? 'Moving' : 'Stationary'} />
      <InfoRow 
        label="Vehicle Match" 
        value={data.vehicleTypeMatch ? 'Match' : 'Mismatch'} 
        status={data.vehicleTypeMatch ? 'ok' : 'error'} 
      />
      {data.vehicleTypePriceImpact && (
        <Typography level="body-xs" sx={{ color: 'text.tertiary', pl: 1 }}>{data.vehicleTypePriceImpact}</Typography>
      )}
      {data.driverNotesMatch && (
        <Typography level="body-xs" sx={{ pl: 1 }}>{data.driverNotesMatch}</Typography>
      )}
    </Box>
  );
}

function LoadSuitabilitySection({ data }: { data: DispatchContextAnalysis['loadSuitability'] }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <InfoRow 
        label="Cargo Fits" 
        value={data.cargoFits ? 'Yes' : 'No'} 
        status={data.cargoFits ? (data.tightFit ? 'warning' : 'ok') : 'error'} 
      />
      {data.cargoFitMargins && (
        <Typography level="body-xs" sx={{ color: 'text.tertiary', pl: 1 }}>
          Margins: L:{data.cargoFitMargins.length}" W:{data.cargoFitMargins.width}" H:{data.cargoFitMargins.height}"
        </Typography>
      )}
      {data.tightFit && (
        <Chip size="sm" color="warning" variant="soft" sx={{ alignSelf: 'flex-start' }}>Tight Fit</Chip>
      )}
      {data.cargoFitIssues.length > 0 && data.cargoFitIssues.map((issue, i) => (
        <Typography key={i} level="body-xs" sx={{ color: 'danger.500', pl: 1 }}>{issue}</Typography>
      ))}
      
      <Divider sx={{ my: 0.5 }} />
      
      <InfoRow 
        label="Weight Fits" 
        value={data.weightFits ? 'Yes' : 'No'} 
        status={data.weightFits ? (data.weightUtilization && data.weightUtilization > 90 ? 'warning' : 'ok') : 'error'} 
      />
      {data.weightUtilization !== null && (
        <InfoRow 
          label="Capacity Used" 
          value={`${data.weightUtilization.toFixed(0)}%`} 
          status={data.weightUtilization > 95 ? 'warning' : 'ok'}
        />
      )}
      {data.weightMargin !== null && (
        <InfoRow label="Remaining" value={`${data.weightMargin.toFixed(0)} lbs`} />
      )}
      {data.weightIssue && (
        <Typography level="body-xs" sx={{ color: 'danger.500', pl: 1 }}>{data.weightIssue}</Typography>
      )}
      
      {data.loadNotesBreakdown.length > 0 && (
        <>
          <Divider sx={{ my: 0.5 }} />
          <Typography level="body-xs" fontWeight="md" sx={{ color: 'text.secondary' }}>Load Notes:</Typography>
          {data.loadNotesBreakdown.map((note, i) => (
            <Typography key={i} level="body-xs" sx={{ pl: 1 }}>{note}</Typography>
          ))}
        </>
      )}
    </Box>
  );
}

function TimingSection({ data }: { data: DispatchContextAnalysis['timing'] }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      {data.pickupDate && <InfoRow label="Pickup Date" value={data.pickupDate} />}
      {data.deliveryDate && <InfoRow label="Delivery Date" value={data.deliveryDate} />}
      {data.pickupTime && <InfoRow label="Pickup Time" value={data.pickupTime} />}
      {data.deliveryTime && <InfoRow label="Delivery Time" value={data.deliveryTime} />}
      
      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', my: 0.5 }}>
        {data.isSameDay && <Chip size="sm" color="warning" variant="soft">Same Day</Chip>}
        {data.isTodayOrTomorrow === 'today' && <Chip size="sm" color="danger" variant="soft">Today</Chip>}
        {data.isTodayOrTomorrow === 'tomorrow' && <Chip size="sm" color="warning" variant="soft">Tomorrow</Chip>}
        {data.isAsapDirect && <Chip size="sm" color="primary" variant="soft">ASAP/Direct</Chip>}
        {data.pickupIsAirport && <Chip size="sm" color="neutral" variant="soft">Airport PU</Chip>}
        {data.deliveryIsAirport && <Chip size="sm" color="neutral" variant="soft">Airport DEL</Chip>}
      </Box>
      
      <Divider sx={{ my: 0.5 }} />
      
      <InfoRow label="Est. Drive Time" value={`${data.driveTimeHours} hrs`} />
      <InfoRow 
        label="Solo Driver" 
        value={data.soloDriverCanComplete ? 'Can Complete' : 'Issue'} 
        status={data.soloDriverCanComplete ? 'ok' : 'error'}
      />
      {data.soloDriverIssue && (
        <Typography level="body-xs" sx={{ color: 'warning.600', pl: 1 }}>{data.soloDriverIssue}</Typography>
      )}
      
      <InfoRow 
        label="Delivery Buffer" 
        value={data.canMakeDeliveryWith1HourBuffer ? 'OK (+1hr)' : 'Tight'} 
        status={data.canMakeDeliveryWith1HourBuffer ? 'ok' : 'warning'}
      />
      {data.arrivalTimeEstimate && <InfoRow label="Est. Arrival" value={data.arrivalTimeEstimate} />}
      {data.bufferTimingIssue && (
        <Typography level="body-xs" sx={{ color: 'warning.600', pl: 1 }}>{data.bufferTimingIssue}</Typography>
      )}
      
      {data.airportPremiumApplied && (
        <Chip size="sm" color="success" variant="soft" sx={{ alignSelf: 'flex-start', mt: 0.5 }}>
          +10% Airport Premium Applied
        </Chip>
      )}
    </Box>
  );
}

function PricingSection({ data }: { data: DispatchContextAnalysis['pricing'] }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <InfoRow label="Base Rate" value={`$${data.baseRatePerMile.toFixed(2)}/mi`} />
      <InfoRow label="Distance" value={`${data.distanceMiles} mi`} />
      <InfoRow label="Deadhead" value={`${data.deadheadMiles} mi ($${data.deadheadCost.toFixed(0)})`} />
      
      <Divider sx={{ my: 0.5 }} />
      
      {data.weightMultiplier !== 1 && <InfoRow label="Weight Multiplier" value={`${data.weightMultiplier.toFixed(2)}x`} />}
      {data.vehicleTypeMultiplier !== 1 && <InfoRow label="Vehicle Multiplier" value={`${data.vehicleTypeMultiplier.toFixed(2)}x`} />}
      {data.specialMultiplier !== 1 && <InfoRow label="Special Multiplier" value={`${data.specialMultiplier.toFixed(2)}x`} />}
      
      {data.appliedSurcharges.length > 0 && (
        <>
          <Typography level="body-xs" fontWeight="md" sx={{ color: 'text.secondary', mt: 0.5 }}>Surcharges:</Typography>
          {data.appliedSurcharges.map((s, i) => (
            <Typography key={i} level="body-xs" sx={{ pl: 1, color: 'success.600' }}>{s}</Typography>
          ))}
        </>
      )}
      
      <Divider sx={{ my: 0.5 }} />
      
      <Box sx={{ bgcolor: 'background.level1', p: 1, borderRadius: 'sm' }}>
        <InfoRow label="Driver Cost" value={`$${data.driverCost.toFixed(0)}`} />
        <InfoRow label="Our Margin" value={`$${data.ourMargin.toFixed(0)} (${data.ourMarginPercent.toFixed(1)}%)`} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography level="title-sm">Broker Price</Typography>
          <Typography level="title-lg" color="primary">${data.brokerPrice.toFixed(0)}</Typography>
        </Box>
      </Box>
      
      {data.minimumApplied && (
        <Chip size="sm" color="neutral" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
          Min. Guarantee Applied: ${data.minimumGuarantee}
        </Chip>
      )}
    </Box>
  );
}

export function DispatchAnalysisPanel({ analysis }: Props) {
  const defaultExpanded = ['flags'];
  
  if (analysis.flags.hasBlockingIssues || analysis.flags.hasWarnings) {
    defaultExpanded.push('driver', 'load', 'timing');
  }

  return (
    <Sheet 
      variant="outlined" 
      sx={{ 
        borderRadius: 'md', 
        overflow: 'hidden',
        bgcolor: 'background.surface'
      }}
      data-testid="dispatch-analysis-panel"
    >
      <Box sx={{ p: 1.5, bgcolor: 'primary.softBg', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography level="title-sm" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          AI Dispatch Analysis
          <Chip size="sm" variant="soft" color="primary">v{analysis.version}</Chip>
        </Typography>
        <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
          Generated: {new Date(analysis.generatedAt).toLocaleString()}
        </Typography>
      </Box>

      <Box sx={{ p: 1.5 }}>
        <FlagsSection flags={analysis.flags} />
      </Box>

      <Accordion defaultExpanded={defaultExpanded.includes('driver')}>
        <AccordionSummary expandIcon={<ExpandMore />} sx={{ px: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LocalShipping sx={{ fontSize: 18 }} />
            <Typography level="title-sm">Driver & Vehicle</Typography>
            <StatusIcon status={analysis.driverSelection.vehicleTypeMatch ? 'ok' : 'error'} />
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 1.5, pb: 1.5 }}>
          <DriverSelectionSection data={analysis.driverSelection} />
        </AccordionDetails>
      </Accordion>

      <Accordion defaultExpanded={defaultExpanded.includes('load')}>
        <AccordionSummary expandIcon={<ExpandMore />} sx={{ px: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Scale sx={{ fontSize: 18 }} />
            <Typography level="title-sm">Load Suitability</Typography>
            <StatusIcon 
              status={
                !analysis.loadSuitability.cargoFits || !analysis.loadSuitability.weightFits 
                  ? 'error' 
                  : analysis.loadSuitability.tightFit 
                    ? 'warning' 
                    : 'ok'
              } 
            />
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 1.5, pb: 1.5 }}>
          <LoadSuitabilitySection data={analysis.loadSuitability} />
        </AccordionDetails>
      </Accordion>

      <Accordion defaultExpanded={defaultExpanded.includes('timing')}>
        <AccordionSummary expandIcon={<ExpandMore />} sx={{ px: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AccessTime sx={{ fontSize: 18 }} />
            <Typography level="title-sm">Timing & Feasibility</Typography>
            <StatusIcon 
              status={
                !analysis.timing.soloDriverCanComplete 
                  ? 'error' 
                  : !analysis.timing.canMakeDeliveryWith1HourBuffer || analysis.timing.isSameDay
                    ? 'warning' 
                    : 'ok'
              } 
            />
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 1.5, pb: 1.5 }}>
          <TimingSection data={analysis.timing} />
        </AccordionDetails>
      </Accordion>

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMore />} sx={{ px: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AttachMoney sx={{ fontSize: 18 }} />
            <Typography level="title-sm">Pricing Breakdown</Typography>
            <Typography level="body-sm" sx={{ color: 'primary.500' }}>
              ${analysis.pricing.brokerPrice.toFixed(0)}
            </Typography>
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ px: 1.5, pb: 1.5 }}>
          <PricingSection data={analysis.pricing} />
        </AccordionDetails>
      </Accordion>
    </Sheet>
  );
}
