import { useState, useEffect } from 'react';
import { Box, IconButton, Badge, Tabs, TabList, Tab, Modal, ModalDialog, Typography, Stack, Button, Divider, Chip, CircularProgress } from '@mui/joy';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import BusinessCenterRoundedIcon from '@mui/icons-material/BusinessCenterRounded';
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded';
import MyLocationRoundedIcon from '@mui/icons-material/MyLocationRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import DirectionsCarRoundedIcon from '@mui/icons-material/DirectionsCarRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import AccountCircleRoundedIcon from '@mui/icons-material/AccountCircleRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import NotificationPopover from './NotificationPopover';

const allMenuItems = [
  { path: '/', label: 'Dashboard', icon: DashboardRoundedIcon, license: 'dispatcher' },
  { path: '/offers', label: 'Load Board', icon: LocalShippingRoundedIcon, license: 'dispatcher' },
  { path: '/bids', label: 'Bids', icon: GavelRoundedIcon, license: 'dispatcher' },
  { path: '/orders', label: 'Orders', icon: AssignmentRoundedIcon, license: 'dispatcher' },
  { path: '/units', label: 'Units', icon: GridViewRoundedIcon, license: 'dispatcher' },
  { path: '/drivers', label: 'Drivers', icon: DirectionsCarRoundedIcon, license: 'dispatcher' },
  { path: '/vehicles', label: 'Vehicles', icon: LocalShippingRoundedIcon, license: 'dispatcher' },
  { path: '/carriers', label: 'Carriers', icon: BusinessRoundedIcon, license: 'dispatcher' },
  { path: '/brokers', label: 'Brokers', icon: BusinessCenterRoundedIcon, license: 'dispatcher' },
  { path: '/owners', label: 'Owners', icon: GroupsRoundedIcon, license: 'dispatcher' },
  { path: '/tracking', label: 'Tracking', icon: MyLocationRoundedIcon, license: 'tracker' },
  { path: '/finances', label: 'Finances', icon: AttachMoneyRoundedIcon, license: 'admin' },
  { path: '/settings/dispatch', label: 'Settings', icon: SettingsRoundedIcon, license: 'dispatcher' },
];

interface AppBarProps {}

export default function AppBar({}: AppBarProps) {
  const [location, setLocation] = useLocation();
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Get current user to check license
  const { data: currentUser } = useQuery<{ user: { licenseType: string; username: string; email: string; organizationId: number | null } }>({
    queryKey: ['/api/auth/me'],
  });

  const userLicense = currentUser?.user?.licenseType || 'full';
  const organizationId = currentUser?.user?.organizationId;

  // Gmail connection status
  const [gmailConnected, setGmailConnected] = useState<boolean | null>(null);
  const [gmailLoading, setGmailLoading] = useState(false);

  useEffect(() => {
    if (profileModalOpen && organizationId) {
      checkGmailStatus();
    }
  }, [profileModalOpen, organizationId]);

  const checkGmailStatus = async () => {
    if (!organizationId) return;
    setGmailLoading(true);
    try {
      const response = await fetch(`/api/gmail/connection-status?organizationId=${organizationId}`);
      const data = await response.json();
      setGmailConnected(data.connected);
    } catch (error) {
      console.error('Failed to check Gmail status:', error);
      setGmailConnected(false);
    } finally {
      setGmailLoading(false);
    }
  };

  const handleConnectGmail = () => {
    if (organizationId) {
      window.location.href = `/api/gmail/auth?organizationId=${organizationId}`;
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      
      // Clear query cache
      queryClient.clear();
      
      // Redirect to login
      setLocation('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Filter menu items based on user license
  const menuItems = allMenuItems.filter(item => {
    if (userLicense === 'full' || userLicense === 'admin') return true; // Full and admin licenses have access to everything
    return item.license === userLicense; // Otherwise only show items matching user's license
  });

  const currentTabIndex = menuItems.findIndex(item => item.path === location);
  const tabValue = currentTabIndex !== -1 ? currentTabIndex : null;

  return (
    <Box
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        px: 2,
        py: 0.5,
        bgcolor: 'background.surface',
        height: 48,
      }}
    >
      {/* Navigation Tabs - Left */}
      <Tabs
        value={tabValue}
        onChange={(_, value) => {
          if (typeof value === 'number') {
            setLocation(menuItems[value].path);
          }
        }}
        sx={{
          bgcolor: 'transparent',
          flex: 1,
          borderBottom: 'none !important',
          boxShadow: 'none !important',
          '--Tabs-spacing': '0px',
          '& .MuiTabList-root': {
            borderBottom: 'none !important',
            boxShadow: 'none !important',
          },
          '&::after': {
            display: 'none !important',
          },
          '&::before': {
            display: 'none !important',
          },
          '& > *': {
            borderBottom: 'none !important',
          },
        }}
      >
        <TabList
          sx={{
            overflowX: 'auto',
            overflowY: 'hidden',
            scrollbarWidth: 'thin',
            '&::-webkit-scrollbar': {
              height: 4,
            },
            '& .MuiTab-root::after': {
              display: 'none !important',
            },
            '& .MuiTabs-indicator': {
              display: 'none !important',
            },
            '&::before': {
              display: 'none !important',
            },
            '&::after': {
              display: 'none !important',
            },
            borderBottom: 'none !important',
            boxShadow: 'none !important',
            py: 0,
            justifyContent: 'flex-start',
            '--List-gap': '0px',
            '--ListItem-paddingY': '0px',
            '--List-decorator-size': '0px',
            '& > div': {
              borderBottom: 'none !important',
              boxShadow: 'none !important',
            },
            '& *': {
              borderBottom: 'none !important',
            },
          }}
        >
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <Tab
                key={item.path}
                value={index}
                data-testid={`nav-${item.label.toLowerCase()}`}
                aria-label={item.label}
                sx={{ 
                  gap: 1,
                  minWidth: { xs: 'auto', md: 'auto' },
                  px: { xs: 1.5, md: 2 },
                }}
              >
                <Icon sx={{ fontSize: 18 }} />
                <Box
                  component="span"
                  sx={{
                    display: { xs: 'none', sm: 'inline' },
                  }}
                >
                  {item.label}
                </Box>
              </Tab>
            );
          })}
        </TabList>
      </Tabs>

      {/* Right side actions */}
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        {/* Notifications */}
        <NotificationPopover />

        {/* User Profile */}
        <IconButton
          data-testid="button-profile"
          variant="plain"
          color="neutral"
          onClick={() => setProfileModalOpen(true)}
        >
          <AccountCircleRoundedIcon />
        </IconButton>
      </Box>

      {/* Profile Modal */}
      <Modal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      >
        <ModalDialog
          sx={{
            maxWidth: 320,
            width: '90%',
            p: 2,
          }}
        >
          <Stack spacing={2}>
            {/* User Information */}
            {currentUser?.user && (
              <Box>
                <Typography level="title-lg" sx={{ mb: 0.5 }}>
                  {currentUser.user.username}
                </Typography>
                <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 0.5 }}>
                  {currentUser.user.email}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <Chip size="sm" variant="soft" color="primary">
                    {currentUser.user.licenseType || 'full'}
                  </Chip>
                  {currentUser.user.organizationId && (
                    <Chip size="sm" variant="soft" color="neutral">
                      Org #{currentUser.user.organizationId}
                    </Chip>
                  )}
                </Stack>
              </Box>
            )}

            <Divider />

            {/* Actions */}
            <Stack spacing={0.5}>
              <Button
                variant="plain"
                color="neutral"
                startDecorator={<SettingsRoundedIcon />}
                onClick={() => {
                  setLocation('/profile-settings');
                  setProfileModalOpen(false);
                }}
                data-testid="button-profile-settings"
                sx={{
                  justifyContent: 'flex-start',
                  px: 2,
                  py: 1.5,
                }}
              >
                Profile Settings
              </Button>

              <Button
                variant="plain"
                color="danger"
                startDecorator={<LogoutRoundedIcon />}
                onClick={handleLogout}
                data-testid="button-logout"
                sx={{
                  justifyContent: 'flex-start',
                  px: 2,
                  py: 1.5,
                }}
              >
                Logout
              </Button>
            </Stack>
          </Stack>
        </ModalDialog>
      </Modal>
    </Box>
  );
}
