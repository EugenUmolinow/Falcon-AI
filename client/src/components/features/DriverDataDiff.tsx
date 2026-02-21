import { Box, Typography, Stack, Sheet, Chip } from "@mui/joy";

interface DriverDataDiffProps {
  currentData: Record<string, any>;
  proposedData: Record<string, any>;
  title?: string;
}

const FIELD_LABELS: Record<string, string> = {
  firstName: "First Name",
  lastName: "Last Name",
  email: "Email",
  phone: "Phone",
  licenseNumber: "License Number",
  licenseState: "License State",
  licenseClass: "License Class",
  licenseExpiryDate: "License Expiry",
  licenseExpiry: "License Expiry",
  dateOfBirth: "Date of Birth",
  address: "Address",
  city: "City",
  state: "State",
  zipCode: "ZIP Code",
  dotMedicalExpiry: "DOT Medical Expiry",
  status: "Status",
  vehicleId: "Vehicle ID",
};

function formatValue(value: any): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  
  if (value instanceof Date) {
    return value.toLocaleDateString();
  }
  
  if (typeof value === 'string' && value.includes('T') && value.includes('Z')) {
    try {
      return new Date(value).toLocaleDateString();
    } catch {
      return value;
    }
  }
  
  return String(value);
}

function hasChange(currentValue: any, proposedValue: any): boolean {
  const current = formatValue(currentValue);
  const proposed = formatValue(proposedValue);
  
  return current !== proposed && proposed !== '—';
}

export default function DriverDataDiff({ currentData, proposedData, title }: DriverDataDiffProps) {
  const allFields = new Set([
    ...Object.keys(currentData),
    ...Object.keys(proposedData),
  ]);
  
  const changedFields = Array.from(allFields).filter((field) =>
    hasChange(currentData[field], proposedData[field])
  );
  
  const unchangedFields = Array.from(allFields).filter((field) =>
    !hasChange(currentData[field], proposedData[field])
  );
  
  if (changedFields.length === 0) {
    return (
      <Sheet variant="soft" sx={{ p: 2, borderRadius: 'md' }}>
        <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
          No changes detected
        </Typography>
      </Sheet>
    );
  }
  
  return (
    <Box>
      {title && (
        <Typography level="title-sm" sx={{ mb: 1.5, fontWeight: 600 }}>
          {title}
        </Typography>
      )}
      
      <Stack spacing={1.5}>
        {changedFields.map((field) => {
          const label = FIELD_LABELS[field] || field;
          const currentValue = formatValue(currentData[field]);
          const proposedValue = formatValue(proposedData[field]);
          const isNewField = currentValue === '—' && proposedValue !== '—';
          
          return (
            <Sheet
              key={field}
              variant="outlined"
              sx={{
                p: 1.5,
                borderRadius: 'sm',
                borderColor: isNewField ? 'success.outlinedBorder' : 'warning.outlinedBorder',
              }}
              data-testid={`diff-${field}`}
            >
              <Stack spacing={0.5}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography level="body-xs" fontWeight="md" sx={{ color: 'text.secondary' }}>
                    {label}
                  </Typography>
                  {isNewField && (
                    <Chip size="sm" color="success" variant="soft">
                      New
                    </Chip>
                  )}
                  {!isNewField && (
                    <Chip size="sm" color="warning" variant="soft">
                      Changed
                    </Chip>
                  )}
                </Stack>
                
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box sx={{ flex: 1 }}>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.25 }}>
                      Current
                    </Typography>
                    <Typography
                      level="body-sm"
                      sx={{
                        fontFamily: 'monospace',
                        color: currentValue === '—' ? 'text.tertiary' : 'text.primary',
                        textDecoration: currentValue === '—' ? 'none' : 'line-through',
                        opacity: currentValue === '—' ? 0.6 : 1,
                      }}
                    >
                      {currentValue}
                    </Typography>
                  </Box>
                  
                  <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                    →
                  </Typography>
                  
                  <Box sx={{ flex: 1 }}>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.25 }}>
                      Proposed
                    </Typography>
                    <Typography
                      level="body-sm"
                      fontWeight="md"
                      sx={{
                        fontFamily: 'monospace',
                        color: isNewField ? 'success.plainColor' : 'warning.plainColor',
                      }}
                    >
                      {proposedValue}
                    </Typography>
                  </Box>
                </Stack>
              </Stack>
            </Sheet>
          );
        })}
      </Stack>
      
      {unchangedFields.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 1 }}>
            {unchangedFields.length} field(s) unchanged
          </Typography>
        </Box>
      )}
    </Box>
  );
}
