import { Box, Typography, Stack } from '@mui/joy';

export default function Footer() {
  return (
    <Box
      component="footer"
      sx={{
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.surface',
        py: 3,
        px: 4,
        mt: 'auto',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems="center"
        spacing={2}
      >
        <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
          © 2025 Falcon AI TMS. Transportation Management System
        </Typography>
        <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
          Version 1.0.0
        </Typography>
      </Stack>
    </Box>
  );
}
