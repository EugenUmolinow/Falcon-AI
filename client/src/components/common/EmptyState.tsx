import { Box, Button, Typography } from '@mui/joy';
import InboxRoundedIcon from '@mui/icons-material/InboxRounded';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 8,
        px: 4,
        textAlign: 'center',
      }}
    >
      <Box sx={{ color: 'text.tertiary', mb: 2 }}>
        {icon || <InboxRoundedIcon sx={{ fontSize: 48 }} />}
      </Box>
      <Typography level="h3" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {description && (
        <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 3, maxWidth: 400 }}>
          {description}
        </Typography>
      )}
      {actionLabel && onAction && (
        <Button onClick={onAction} data-testid="button-action">
          {actionLabel}
        </Button>
      )}
    </Box>
  );
}
