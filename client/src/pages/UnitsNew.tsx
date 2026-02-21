import { useState } from 'react';
import { useLocation } from 'wouter';
import { useMutation } from '@tanstack/react-query';
import {
  Box,
  Typography,
  Stack,
  Button,
  Select,
  Option,
  Textarea,
  IconButton,
  FormControl,
  FormLabel,
  FormHelperText,
  Radio,
  RadioGroup,
  Input,
} from '@mui/joy';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import MainCard from '@/components/common/MainCard';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export default function UnitsNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [numberMode, setNumberMode] = useState<'auto' | 'manual'>('auto');
  const [manualUnitNumber, setManualUnitNumber] = useState('');
  const [status, setStatus] = useState('available');
  const [notes, setNotes] = useState('');

  // Create unit mutation
  const createMutation = useMutation({
    mutationFn: async () => {
      const endpoint = numberMode === 'auto' ? '/api/units' : '/api/units/manual';
      const body: any = { status, notes: notes || null };
      
      if (numberMode === 'manual') {
        if (!manualUnitNumber.trim()) {
          throw new Error('Unit number is required');
        }
        body.unitNumber = manualUnitNumber.trim();
      }

      const res = await apiRequest('POST', endpoint, body);
      return await res.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: 'Unit created',
        description: `Unit #${data.unit.unitNumber} has been created successfully`,
      });
      setLocation('/units');
    },
    onError: (error: any) => {
      // Parse error message - apiRequest throws "status: text" format
      let message = error.message || 'Failed to create unit';
      if (message.includes('409')) {
        message = 'Unit number already exists. Please choose a different number.';
      }
      toast({
        title: 'Error creating unit',
        description: message,
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  const canSubmit = numberMode === 'auto' || (numberMode === 'manual' && manualUnitNumber.trim() !== '');

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <form onSubmit={handleSubmit}>
        <Stack spacing={3}>
          {/* Header */}
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <IconButton
              variant="outlined"
              onClick={() => setLocation('/units')}
              data-testid="button-back"
            >
              <ArrowBackRoundedIcon />
            </IconButton>
            <Box sx={{ flexGrow: 1 }}>
              <Typography level="h2" data-testid="page-title">
                Add New Unit
              </Typography>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Create a new fleet position
              </Typography>
            </Box>
            <Button
              type="submit"
              variant="solid"
              color="primary"
              startDecorator={<SaveRoundedIcon />}
              disabled={!canSubmit || createMutation.isPending}
              data-testid="button-create"
            >
              {createMutation.isPending ? 'Creating...' : 'Create Unit'}
            </Button>
          </Stack>

          {/* Unit Number Configuration */}
          <MainCard>
            <Stack spacing={2}>
              <Typography level="title-lg">Unit Number</Typography>
              
              <FormControl>
                <FormLabel>Numbering Mode</FormLabel>
                <RadioGroup
                  value={numberMode}
                  onChange={(e) => setNumberMode(e.target.value as 'auto' | 'manual')}
                  data-testid="radio-number-mode"
                >
                  <Radio value="auto" label="Auto-generate (recommended)" />
                  <Radio value="manual" label="Manual entry" />
                </RadioGroup>
                <FormHelperText>
                  {numberMode === 'auto'
                    ? 'System will automatically assign the next available number'
                    : 'Enter a custom unit number (1-20 characters)'}
                </FormHelperText>
              </FormControl>

              {numberMode === 'manual' && (
                <FormControl>
                  <FormLabel>Unit Number</FormLabel>
                  <Input
                    placeholder="e.g., 101, A-1, UNIT-001"
                    value={manualUnitNumber}
                    onChange={(e) => setManualUnitNumber(e.target.value)}
                    data-testid="input-unit-number"
                    slotProps={{
                      input: {
                        maxLength: 20,
                      },
                    }}
                  />
                  <FormHelperText>
                    {manualUnitNumber.length}/20 characters
                  </FormHelperText>
                </FormControl>
              )}
            </Stack>
          </MainCard>

          {/* Status & Notes */}
          <MainCard>
            <Stack spacing={3}>
              <FormControl>
                <FormLabel>Initial Status</FormLabel>
                <Select
                  value={status}
                  onChange={(_, value) => setStatus(value || 'available')}
                  data-testid="select-status"
                >
                  <Option value="available">Available</Option>
                  <Option value="maintenance">Maintenance</Option>
                  <Option value="inactive">Inactive</Option>
                </Select>
                <FormHelperText>
                  Set the initial status for this unit
                </FormHelperText>
              </FormControl>

              <FormControl>
                <FormLabel>Notes (Optional)</FormLabel>
                <Textarea
                  placeholder="Add any notes about this unit..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  minRows={3}
                  maxRows={6}
                  data-testid="textarea-notes"
                  slotProps={{
                    textarea: {
                      maxLength: 120,
                    },
                  }}
                />
                <FormHelperText>
                  {notes.length}/120 characters
                </FormHelperText>
              </FormControl>
            </Stack>
          </MainCard>

          {/* Info Card */}
          <MainCard sx={{ bgcolor: 'primary.softBg' }}>
            <Typography level="title-sm" sx={{ mb: 1 }}>
              What are Units?
            </Typography>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Units represent persistent positions or "slots" in your fleet. They survive driver and vehicle changes,
              making it easier to track fleet composition over time. After creating a unit, you can assign a driver
              and vehicle to it.
            </Typography>
          </MainCard>
        </Stack>
      </form>
    </Box>
  );
}
