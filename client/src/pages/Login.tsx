import { useState } from 'react';
import { Box, Card, CardContent, Typography, Input, Button, Stack, FormControl, FormLabel, Alert } from '@mui/joy';
import { useLocation } from 'wouter';
import { queryClient } from '@/lib/queryClient';

export default function Login() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState('dispatcher@falcontms.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Login failed');
      }

      // Invalidate auth cache to refresh user data
      await queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });

      // Redirect to dashboard
      setLocation('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        bgcolor: 'background.level1',
        px: 2,
      }}
    >
      <Card
        sx={{
          maxWidth: 420,
          width: '100%',
        }}
      >
        <CardContent>
          <Stack spacing={3}>
            <Stack spacing={1} alignItems="center">
              <Typography level="h2" sx={{ color: 'primary.500' }}>
                Falcon AI TMS
              </Typography>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Sign in to continue
              </Typography>
            </Stack>

            <form onSubmit={handleLogin}>
              <Stack spacing={2}>
                {error && (
                  <Alert color="danger" data-testid="alert-login-error">
                    {error}
                  </Alert>
                )}

                <FormControl>
                  <FormLabel>Email</FormLabel>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    data-testid="input-email"
                  />
                </FormControl>

                <FormControl>
                  <FormLabel>Password</FormLabel>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    data-testid="input-password"
                  />
                </FormControl>

                <Button
                  type="submit"
                  loading={isLoading}
                  fullWidth
                  data-testid="button-login"
                >
                  Sign In
                </Button>

                <Typography level="body-sm" sx={{ textAlign: 'center', color: 'text.tertiary' }}>
                  Demo: dispatcher@falcontms.com / password123
                </Typography>
              </Stack>
            </form>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
