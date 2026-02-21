import { useState } from 'react';
import {
  Modal,
  ModalDialog,
  ModalClose,
  Typography,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Button,
  Stack,
} from '@mui/joy';

interface CreateBidModalProps {
  open: boolean;
  onClose: () => void;
  offerId: string;
  offerRoute: string;
}

export default function CreateBidModal({ open, onClose, offerId, offerRoute }: CreateBidModalProps) {
  const [formData, setFormData] = useState({
    carrierName: '',
    proposedPrice: '',
    estimatedDelivery: '',
    notes: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // TODO: Replace with actual API call
    console.log('Creating bid:', { offerId, ...formData });
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsSubmitting(false);
    onClose();
    
    // Reset form
    setFormData({
      carrierName: '',
      proposedPrice: '',
      estimatedDelivery: '',
      notes: '',
    });
  };

  return (
    <Modal open={open} onClose={onClose}>
      <ModalDialog sx={{ minWidth: { xs: '90vw', sm: 500 } }}>
        <ModalClose />
        <Typography level="h3" sx={{ mb: 2 }}>
          Create Bid
        </Typography>
        
        <Typography level="body-sm" sx={{ mb: 3, color: 'text.secondary' }}>
          Route: {offerRoute}
        </Typography>

        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <FormControl required>
              <FormLabel>Carrier Name</FormLabel>
              <Input
                data-testid="input-carrier-name"
                placeholder="Enter carrier company name"
                value={formData.carrierName}
                onChange={(e) => setFormData({ ...formData, carrierName: e.target.value })}
              />
            </FormControl>

            <FormControl required>
              <FormLabel>Proposed Price ($)</FormLabel>
              <Input
                data-testid="input-proposed-price"
                type="number"
                placeholder="0.00"
                value={formData.proposedPrice}
                onChange={(e) => setFormData({ ...formData, proposedPrice: e.target.value })}
                startDecorator="$"
              />
            </FormControl>

            <FormControl required>
              <FormLabel>Estimated Delivery Date</FormLabel>
              <Input
                data-testid="input-delivery-date"
                type="date"
                value={formData.estimatedDelivery}
                onChange={(e) => setFormData({ ...formData, estimatedDelivery: e.target.value })}
              />
            </FormControl>

            <FormControl>
              <FormLabel>Additional Notes</FormLabel>
              <Textarea
                data-testid="textarea-notes"
                placeholder="Any special requirements or notes..."
                minRows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </FormControl>

            <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mt: 2 }}>
              <Button
                data-testid="button-cancel-bid"
                variant="outlined"
                color="neutral"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                data-testid="button-submit-bid"
                type="submit"
                loading={isSubmitting}
              >
                Submit Bid
              </Button>
            </Stack>
          </Stack>
        </form>
      </ModalDialog>
    </Modal>
  );
}
