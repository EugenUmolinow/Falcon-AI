import { Box, CircularProgress, Skeleton, Stack, Typography } from '@mui/joy';

interface LoadingSpinnerProps {
  variant?: 'spinner' | 'skeleton';
  text?: string;
  rows?: number;
}

export default function LoadingSpinner({ 
  variant = 'spinner', 
  text,
  rows = 3 
}: LoadingSpinnerProps) {
  if (variant === 'skeleton') {
    return (
      <Stack spacing={2} sx={{ width: '100%', p: 2 }}>
        {Array.from({ length: rows }).map((_, index) => (
          <Skeleton key={index} variant="rectangular" height={60} />
        ))}
      </Stack>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        p: 4,
      }}
    >
      <CircularProgress size="lg" />
      {text && (
        <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
          {text}
        </Typography>
      )}
    </Box>
  );
}
