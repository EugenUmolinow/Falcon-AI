import { Stack, FormControl, FormLabel, Select, Option, Input } from '@mui/joy';
import { OfferFilters as OfferFiltersType, OfferStatus, CargoType } from '@/types/offers';

interface OfferFiltersComponentProps {
  filters: OfferFiltersType;
  onFiltersChange: (filters: OfferFiltersType) => void;
}

const statusOptions: { value: OfferStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'bidding', label: 'Bidding' },
  { value: 'awarded', label: 'Awarded' },
  { value: 'rejected', label: 'Rejected' },
];

const cargoTypeOptions: { value: CargoType; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'refrigerated', label: 'Refrigerated' },
  { value: 'hazmat', label: 'Hazmat' },
  { value: 'oversized', label: 'Oversized' },
  { value: 'fragile', label: 'Fragile' },
];

export default function OfferFiltersComponent({ filters, onFiltersChange }: OfferFiltersComponentProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ flexWrap: 'wrap' }}
    >
      <FormControl sx={{ minWidth: 150 }}>
        <FormLabel>Status</FormLabel>
        <Select
          data-testid="select-status-filter"
          placeholder="All statuses"
          value={filters.status || null}
          onChange={(_, value) => onFiltersChange({ ...filters, status: value as OfferStatus | undefined })}
        >
          <Option value={undefined}>All statuses</Option>
          {statusOptions.map((option) => (
            <Option key={option.value} value={option.value}>
              {option.label}
            </Option>
          ))}
        </Select>
      </FormControl>

      <FormControl sx={{ minWidth: 150 }}>
        <FormLabel>Cargo Type</FormLabel>
        <Select
          data-testid="select-cargo-filter"
          placeholder="All types"
          value={filters.cargoType || null}
          onChange={(_, value) => onFiltersChange({ ...filters, cargoType: value as CargoType | undefined })}
        >
          <Option value={undefined}>All types</Option>
          {cargoTypeOptions.map((option) => (
            <Option key={option.value} value={option.value}>
              {option.label}
            </Option>
          ))}
        </Select>
      </FormControl>

      <FormControl sx={{ minWidth: 150 }}>
        <FormLabel>From Date</FormLabel>
        <Input
          data-testid="input-date-from"
          type="date"
          value={filters.dateFrom || ''}
          onChange={(e) => onFiltersChange({ ...filters, dateFrom: e.target.value })}
        />
      </FormControl>

      <FormControl sx={{ minWidth: 150 }}>
        <FormLabel>To Date</FormLabel>
        <Input
          data-testid="input-date-to"
          type="date"
          value={filters.dateTo || ''}
          onChange={(e) => onFiltersChange({ ...filters, dateTo: e.target.value })}
        />
      </FormControl>
    </Stack>
  );
}
