import { useState, useEffect } from 'react';
import { Box, Typography, Stack, Button, Input, Select, Option, Switch, Card, Divider, Textarea } from '@mui/joy';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import Snackbar from '@mui/joy/Snackbar';
import LoadingSpinner from '@/components/common/LoadingSpinner';

interface DispatchSettings {
  autoMode: 'full' | 'semi' | 'manual';
  distanceFilterMiles: number;
  dispatcherMarginPercent: number;
  sendEmailImmediately: boolean;
  emailSignature: string;
}

export default function DispatchSettings() {
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  
  // Fetch current settings
  const { data, isLoading } = useQuery({
    queryKey: ['/api/dispatch-settings'],
  });

  const settings = (data as { settings?: DispatchSettings })?.settings;

  // Form state
  const [autoMode, setAutoMode] = useState<'full' | 'semi' | 'manual'>('manual');
  const [distanceFilterMiles, setDistanceFilterMiles] = useState('200');
  const [dispatcherMarginPercent, setDispatcherMarginPercent] = useState('12');
  const [sendEmailImmediately, setSendEmailImmediately] = useState(true);
  const [emailSignature, setEmailSignature] = useState('<p>Best regards,<br>Falcon AI TMS Dispatch Team</p>');

  // Hydrate form state when settings load
  useEffect(() => {
    if (settings) {
      setAutoMode(settings.autoMode);
      setDistanceFilterMiles(settings.distanceFilterMiles.toString());
      setDispatcherMarginPercent(settings.dispatcherMarginPercent.toString());
      setSendEmailImmediately(settings.sendEmailImmediately);
      setEmailSignature(settings.emailSignature);
    }
  }, [settings]);

  // Check if there are unsaved changes
  const hasChanges = settings && (
    autoMode !== settings.autoMode ||
    distanceFilterMiles !== settings.distanceFilterMiles.toString() ||
    dispatcherMarginPercent !== settings.dispatcherMarginPercent.toString() ||
    sendEmailImmediately !== settings.sendEmailImmediately ||
    emailSignature !== settings.emailSignature
  );

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: DispatchSettings) => {
      const res = await apiRequest('PUT', '/api/dispatch-settings', data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update settings');
      }
      return await res.json();
    },
    onSuccess: () => {
      setSnackbarOpen(true);
      queryClient.invalidateQueries({ queryKey: ['/api/dispatch-settings'] });
    },
    onError: (error: Error) => {
      alert(error.message);
    },
  });

  const handleSave = () => {
    const distance = parseFloat(distanceFilterMiles);
    const dispatcherMargin = parseFloat(dispatcherMarginPercent);

    // Validation
    if (isNaN(distance) || distance < 0) {
      alert('Distance must be a valid positive number');
      return;
    }

    if (isNaN(dispatcherMargin) || dispatcherMargin < 0 || dispatcherMargin > 100) {
      alert('Dispatcher margin must be between 0% and 100%');
      return;
    }

    updateMutation.mutate({
      autoMode,
      distanceFilterMiles: distance,
      dispatcherMarginPercent: dispatcherMargin,
      sendEmailImmediately,
      emailSignature,
    });
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
      <Stack spacing={3}>
        {/* Header */}
        <Stack direction="row" spacing={2} alignItems="center">
          <SettingsRoundedIcon sx={{ fontSize: 32, color: 'primary.500' }} />
          <Box>
            <Typography level="h2" data-testid="text-page-title">
              Dispatch Settings
            </Typography>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Configure auto-dispatch behavior and preferences
            </Typography>
          </Box>
        </Stack>

        <Card variant="outlined">
          <Stack spacing={3}>
            {/* Auto Mode */}
            <Box>
              <Typography level="title-sm" sx={{ mb: 1 }}>
                Auto-Dispatch Mode
              </Typography>
              <Select
                value={autoMode}
                onChange={(_, value) => value && setAutoMode(value as 'full' | 'semi' | 'manual')}
                data-testid="select-auto-mode"
                disabled={updateMutation.isPending}
              >
                <Option value="manual">Manual - Dispatcher initiates dispatch</Option>
                <Option value="semi">Semi-Auto - AI recommends, dispatcher approves</Option>
                <Option value="full">Full Auto - Complete automation</Option>
              </Select>
              <Typography level="body-xs" sx={{ mt: 0.5, color: 'text.tertiary' }}>
                Controls how offers are dispatched to drivers and brokers
              </Typography>
            </Box>

            <Divider />

            {/* Distance Filter */}
            <Box>
              <Typography level="title-sm" sx={{ mb: 1 }}>
                Maximum Distance Filter
              </Typography>
              <Input
                type="number"
                value={distanceFilterMiles}
                onChange={(e) => setDistanceFilterMiles(e.target.value)}
                placeholder="Any distance"
                endDecorator="miles"
                data-testid="input-distance-filter"
                disabled={updateMutation.isPending}
              />
              <Typography level="body-xs" sx={{ mt: 0.5, color: 'text.tertiary' }}>
                Maximum distance from vehicle to pickup location (no limits)
              </Typography>
            </Box>

            <Divider />

            {/* Unified Pricing Engine v2.0 - Dispatcher Margin */}
            <Typography level="title-md">Unified Pricing Engine v2.0</Typography>

            <Box>
              <Typography level="title-sm" sx={{ mb: 1 }}>
                Dispatcher Margin
              </Typography>
              <Input
                type="number"
                value={dispatcherMarginPercent}
                onChange={(e) => setDispatcherMarginPercent(e.target.value)}
                placeholder="12"
                endDecorator="%"
                slotProps={{
                  input: {
                    min: 0,
                    max: 100,
                    step: 0.5,
                  },
                }}
                data-testid="input-dispatcher-margin"
                disabled={updateMutation.isPending}
              />
              <Typography level="body-xs" sx={{ mt: 0.5, color: 'text.tertiary' }}>
                Our dispatcher profit margin (0-100%). Driver cost is calculated using market rates + multipliers + minimums.
              </Typography>
              <Typography level="body-xs" sx={{ mt: 0.5, color: 'warning.500' }}>
                💡 Market rates: $3.49/mi (0-100mi), $0.98/mi (100-500mi), $0.69/mi (500-1000mi), $0.66/mi (1000+mi)
              </Typography>
            </Box>

            <Divider />

            {/* Email Settings */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography level="title-sm">
                  Send Broker Email Immediately
                </Typography>
                <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                  Send email to broker immediately after creating bids
                </Typography>
              </Box>
              <Switch
                checked={sendEmailImmediately}
                onChange={(e) => setSendEmailImmediately(e.target.checked)}
                data-testid="switch-send-email"
                disabled={updateMutation.isPending}
              />
            </Stack>

            <Divider />

            {/* Save Button */}
            <Button
              onClick={handleSave}
              loading={updateMutation.isPending}
              disabled={updateMutation.isPending || !hasChanges}
              startDecorator={<SaveRoundedIcon />}
              data-testid="button-save-settings"
              size="lg"
              variant={hasChanges ? "solid" : "soft"}
              color="primary"
            >
              {hasChanges ? 'Save Settings' : 'No Changes'}
            </Button>
          </Stack>
        </Card>

        {/* Email Signature Settings */}
        <Card variant="outlined">
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} alignItems="center">
              <EmailRoundedIcon sx={{ color: 'primary.500' }} />
              <Typography level="title-md">Email Signature Settings</Typography>
            </Stack>
            
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Customize the signature that appears in broker bid emails for your organization
            </Typography>

            <Divider />

            <Box>
              <Typography level="title-sm" sx={{ mb: 1 }}>
                Email Signature (HTML supported)
              </Typography>
              <Textarea
                value={emailSignature}
                onChange={(e) => setEmailSignature(e.target.value)}
                placeholder="<p>Best regards,<br>Falcon AI TMS Dispatch Team</p>"
                minRows={8}
                maxRows={15}
                data-testid="textarea-email-signature"
                disabled={updateMutation.isPending}
                sx={{ fontFamily: 'monospace', fontSize: '13px' }}
              />
              <Typography level="body-xs" sx={{ mt: 1, color: 'text.tertiary' }}>
                This HTML signature will be used in all broker bid emails. Template variables: {'{{brokerPrice}}'}, {'{{miles}}'}, {'{{eta}}'}, {'{{dims}}'}
              </Typography>
              <Typography level="body-xs" sx={{ mt: 0.5, color: 'text.tertiary' }}>
                {emailSignature.length} / 5000 characters
              </Typography>
            </Box>
          </Stack>
        </Card>
      </Stack>

      {/* Success notification */}
      <Snackbar
        open={snackbarOpen}
        onClose={() => setSnackbarOpen(false)}
        autoHideDuration={3000}
        color="success"
        variant="soft"
      >
        Settings saved successfully!
      </Snackbar>
    </Box>
  );
}
