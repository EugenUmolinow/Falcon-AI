import { useState } from 'react';
import CreateBidModal from '../features/CreateBidModal';
import { Button } from '@mui/joy';

export default function CreateBidModalExample() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        Open Create Bid Modal
      </Button>
      <CreateBidModal
        open={open}
        onClose={() => setOpen(false)}
        offerId="OFF-2025-001"
        offerRoute="Chicago, IL → Dallas, TX"
      />
    </>
  );
}
