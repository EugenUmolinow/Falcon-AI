import { useState, useEffect } from 'react';
import {
  Box,
  Table,
  Sheet,
  Typography,
  IconButton,
  Checkbox,
  Stack,
  Chip,
  Modal,
  ModalDialog,
  ModalClose,
  Button,
  Divider,
  Grid,
} from '@mui/joy';
import SettingsIcon from '@mui/icons-material/Settings';
import { Offer, OfferWithBroker } from '@shared/schema';
import BrokerNotesEditor from './BrokerNotesEditor';

interface LoadBrokersTableProps {
  offers: OfferWithBroker[];
}

interface ColumnConfig {
  key: keyof Offer;
  label: string;
  visible: boolean;
  category: string;
  format?: (value: any, offer: Offer) => React.ReactNode;
}

const STORAGE_KEY = 'loadboard-visible-columns';

const getDefaultColumns = (): ColumnConfig[] => [
  // Basic Info
  { key: 'id', label: 'Offer ID', visible: true, category: 'Basic' },
  { 
    key: 'status', 
    label: 'Status', 
    visible: true, 
    category: 'Basic',
    format: (value) => {
      const status = String(value || '').toLowerCase();
      const displayStatus = status.charAt(0).toUpperCase() + status.slice(1);
      
      return (
        <Chip
          size="sm"
          color={
            status === 'open' ? 'success' :
            status === 'bidding' ? 'warning' :
            status === 'awarded' ? 'primary' :
            'neutral'
          }
        >
          {displayStatus}
        </Chip>
      );
    }
  },
  { 
    key: 'price', 
    label: 'Price', 
    visible: true, 
    category: 'Basic',
    format: (value) => value ? `$${value.toLocaleString()}` : 'N/A'
  },

  // Pickup Details
  { key: 'pickupAddress', label: 'Pickup Address', visible: true, category: 'Pickup' },
  { key: 'pickupCity', label: 'Pickup City', visible: false, category: 'Pickup' },
  { key: 'pickupState', label: 'Pickup State', visible: false, category: 'Pickup' },
  { key: 'pickupZipCode', label: 'Pickup ZIP', visible: false, category: 'Pickup' },
  { 
    key: 'pickupDate', 
    label: 'Pickup Date', 
    visible: false, 
    category: 'Pickup',
    format: (value) => value ? new Date(value).toLocaleDateString() : 'N/A'
  },
  { key: 'pickupContactName', label: 'Pickup Contact', visible: false, category: 'Pickup' },
  { key: 'pickupContactPhone', label: 'Pickup Phone', visible: false, category: 'Pickup' },
  { key: 'pickupContactEmail', label: 'Pickup Email', visible: false, category: 'Pickup' },

  // Delivery Details
  { key: 'deliveryAddress', label: 'Delivery Address', visible: true, category: 'Delivery' },
  { key: 'deliveryCity', label: 'Delivery City', visible: false, category: 'Delivery' },
  { key: 'deliveryState', label: 'Delivery State', visible: false, category: 'Delivery' },
  { key: 'deliveryZipCode', label: 'Delivery ZIP', visible: false, category: 'Delivery' },
  { 
    key: 'deliveryDate', 
    label: 'Delivery Date', 
    visible: false, 
    category: 'Delivery',
    format: (value) => value ? new Date(value).toLocaleDateString() : 'N/A'
  },
  { key: 'deliveryContactName', label: 'Delivery Contact', visible: false, category: 'Delivery' },
  { key: 'deliveryContactPhone', label: 'Delivery Phone', visible: false, category: 'Delivery' },
  { key: 'deliveryContactEmail', label: 'Delivery Email', visible: false, category: 'Delivery' },

  // Route & Distance
  { 
    key: 'distanceMiles', 
    label: 'Distance', 
    visible: true, 
    category: 'Route',
    format: (value) => value ? `${value.toLocaleString()} mi` : 'N/A'
  },

  // Cargo Details
  { key: 'cargoDescription', label: 'Cargo Description', visible: false, category: 'Cargo' },
  { 
    key: 'cargoWeight', 
    label: 'Weight', 
    visible: false, 
    category: 'Cargo',
    format: (value) => value ? `${value.toLocaleString()} lbs` : 'N/A'
  },
  { key: 'cargoDimensions', label: 'Dimensions', visible: false, category: 'Cargo' },
  { 
    key: 'cargoValue', 
    label: 'Cargo Value', 
    visible: false, 
    category: 'Cargo',
    format: (value) => value ? `$${value.toLocaleString()}` : 'N/A'
  },
  { key: 'piecesCount', label: 'Pieces', visible: false, category: 'Cargo' },
  { key: 'palletCount', label: 'Pallets', visible: false, category: 'Cargo' },
  { key: 'boxCount', label: 'Boxes', visible: false, category: 'Cargo' },
  { 
    key: 'exactWeightLbs', 
    label: 'Exact Weight', 
    visible: false, 
    category: 'Cargo',
    format: (value) => value ? `${value.toLocaleString()} lbs` : 'N/A'
  },

  // Vehicle & Service
  { 
    key: 'serviceType', 
    label: 'Service Type', 
    visible: false, 
    category: 'Service',
    format: (value) => value ? String(value).toUpperCase() : 'FTL'
  },
  { key: 'loadType', label: 'Load Type', visible: false, category: 'Service' },
  { key: 'vehicleRequired', label: 'Vehicle Required', visible: false, category: 'Service' },

  // Requirements
  { 
    key: 'requiresLiftgate', 
    label: 'Liftgate', 
    visible: false, 
    category: 'Requirements',
    format: (value) => value ? 'Yes' : 'No'
  },
  { 
    key: 'requiresWhiteGlove', 
    label: 'White Glove', 
    visible: false, 
    category: 'Requirements',
    format: (value) => value ? 'Yes' : 'No'
  },
  { 
    key: 'isFragile', 
    label: 'Fragile', 
    visible: false, 
    category: 'Requirements',
    format: (value) => value ? 'Yes' : 'No'
  },
  { 
    key: 'isRefrigerated', 
    label: 'Refrigerated', 
    visible: false, 
    category: 'Requirements',
    format: (value) => value ? 'Yes' : 'No'
  },
  { 
    key: 'isUrgent', 
    label: 'Urgent', 
    visible: false, 
    category: 'Requirements',
    format: (value) => value ? 'Yes' : 'No'
  },
  { 
    key: 'isHazmat', 
    label: 'Hazmat', 
    visible: false, 
    category: 'Requirements',
    format: (value) => value ? 'Yes' : 'No'
  },
  { key: 'hazmatClass', label: 'Hazmat Class', visible: false, category: 'Requirements' },

  // Broker Info (these come from email parsing and broker relationship)
  { 
    key: 'brokerId', 
    label: 'Broker', 
    visible: true, 
    category: 'Broker',
    format: (value, offer: any) => {
      const brokerData = offer.broker;
      if (!brokerData) {
        return <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>No broker info</Typography>;
      }
      
      return (
        <Box>
          <Typography level="body-sm" sx={{ fontWeight: 600 }}>
            {brokerData.name || brokerData.company || `Broker #${brokerData.id}`}
          </Typography>
          {brokerData.email && (
            <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
              {brokerData.email}
            </Typography>
          )}
          {brokerData.company && brokerData.name && (
            <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
              {brokerData.company}
            </Typography>
          )}
          <BrokerNotesEditor
            brokerId={brokerData.id}
            initialNotes={brokerData.notes}
            brokerName={brokerData.name}
          />
        </Box>
      );
    }
  },
  { key: 'brokerEmail', label: 'Broker Email', visible: false, category: 'Broker' },

  // Dates
  { 
    key: 'postedAt', 
    label: 'Posted At', 
    visible: false, 
    category: 'Dates',
    format: (value) => value ? new Date(value).toLocaleString() : 'N/A'
  },
  { 
    key: 'expiresAt', 
    label: 'Expires At', 
    visible: false, 
    category: 'Dates',
    format: (value) => value ? new Date(value).toLocaleString() : 'N/A'
  },
  { 
    key: 'createdAt', 
    label: 'Created', 
    visible: false, 
    category: 'Dates',
    format: (value) => value ? new Date(value).toLocaleDateString() : 'N/A'
  },
  { 
    key: 'updatedAt', 
    label: 'Updated', 
    visible: false, 
    category: 'Dates',
    format: (value) => value ? new Date(value).toLocaleDateString() : 'N/A'
  },
];

export default function LoadBrokersTable({ offers }: LoadBrokersTableProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [columns, setColumns] = useState<ColumnConfig[]>(() => {
    // Load from localStorage
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const savedKeys = JSON.parse(saved);
        const defaults = getDefaultColumns();
        return defaults.map(col => ({
          ...col,
          visible: savedKeys.includes(col.key)
        }));
      } catch {
        return getDefaultColumns();
      }
    }
    return getDefaultColumns();
  });

  // Save to localStorage when columns change
  useEffect(() => {
    const visibleKeys = columns.filter(c => c.visible).map(c => c.key);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visibleKeys));
  }, [columns]);

  const toggleColumn = (key: keyof Offer) => {
    setColumns(prev =>
      prev.map(col =>
        col.key === key ? { ...col, visible: !col.visible } : col
      )
    );
  };

  const visibleColumns = columns.filter(col => col.visible);

  // Group columns by category
  const categories = Array.from(new Set(columns.map(c => c.category)));

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
          {offers.length} offers available
        </Typography>
        <IconButton
          variant="outlined"
          color="neutral"
          size="sm"
          onClick={() => setSettingsOpen(true)}
          data-testid="button-column-settings"
        >
          <SettingsIcon />
        </IconButton>
      </Stack>

      <Sheet
        variant="outlined"
        sx={{
          borderRadius: 'sm',
          overflow: 'auto',
          maxHeight: 500,
        }}
      >
        <Table
          stickyHeader
          hoverRow
          sx={{
            '--TableCell-headBackground': 'var(--joy-palette-background-level1)',
            '--Table-headerUnderlineThickness': '1px',
            '--TableRow-hoverBackground': 'var(--joy-palette-background-level2)',
            '& thead th': {
              fontWeight: 600,
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            },
          }}
        >
          <thead>
            <tr>
              {visibleColumns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {offers.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length}>
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                      No offers found
                    </Typography>
                  </Box>
                </td>
              </tr>
            ) : (
              offers.map((offer) => (
                <tr key={offer.id} data-testid={`row-offer-${offer.id}`}>
                  {visibleColumns.map((col) => (
                    <td key={col.key}>
                      {col.format
                        ? col.format(offer[col.key], offer)
                        : String(offer[col.key] ?? 'N/A')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </Sheet>

      {/* Column Settings Modal */}
      <Modal 
        open={settingsOpen} 
        onClose={() => setSettingsOpen(false)}
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <ModalDialog
          sx={{
            maxWidth: 700,
            width: '90vw',
            maxHeight: '80vh',
            overflow: 'auto',
            position: 'relative',
          }}
        >
          <ModalClose />
          <Typography level="h4" sx={{ mb: 2 }}>
            Show/Hide Columns
          </Typography>
          <Typography level="body-sm" sx={{ mb: 3, color: 'text.secondary' }}>
            Select which columns to display in the Load Board table
          </Typography>

          <Stack spacing={3}>
            {categories.map((category) => (
              <Box key={category}>
                <Typography level="title-sm" sx={{ mb: 1, fontWeight: 'bold' }}>
                  {category}
                </Typography>
                <Grid container spacing={1}>
                  {columns
                    .filter(col => col.category === category)
                    .map((col) => (
                      <Grid key={col.key} xs={12} sm={6}>
                        <Checkbox
                          label={col.label}
                          checked={col.visible}
                          onChange={() => toggleColumn(col.key)}
                          size="sm"
                          data-testid={`checkbox-column-${col.key}`}
                        />
                      </Grid>
                    ))}
                </Grid>
                <Divider sx={{ mt: 2 }} />
              </Box>
            ))}
          </Stack>

          <Stack direction="row" spacing={2} sx={{ mt: 3, justifyContent: 'flex-end' }}>
            <Button
              variant="plain"
              color="neutral"
              onClick={() => setSettingsOpen(false)}
            >
              Close
            </Button>
          </Stack>
        </ModalDialog>
      </Modal>
    </Box>
  );
}
