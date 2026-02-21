import { Box, List, ListItem, ListItemButton, ListItemContent, Typography } from '@mui/joy';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import DirectionsCarRoundedIcon from '@mui/icons-material/DirectionsCarRounded';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import BusinessCenterRoundedIcon from '@mui/icons-material/BusinessCenterRounded';
import PeopleRoundedIcon from '@mui/icons-material/PeopleRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import TrackChangesRoundedIcon from '@mui/icons-material/TrackChangesRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const allMenuItems = [
  { path: '/', label: 'Dashboard', icon: DashboardRoundedIcon, license: 'dispatcher' },
  { path: '/offers', label: 'Load Board', icon: LocalShippingRoundedIcon, license: 'dispatcher' },
  { path: '/orders', label: 'Orders', icon: LocalShippingRoundedIcon, license: 'dispatcher' },
  { path: '/carriers', label: 'Carriers', icon: BusinessRoundedIcon, license: 'dispatcher' },
  { path: '/brokers', label: 'Brokers', icon: BusinessCenterRoundedIcon, license: 'dispatcher' },
  { path: '/units', label: 'Units', icon: GridViewRoundedIcon, license: 'dispatcher' },
  { path: '/vehicles', label: 'Vehicles', icon: DirectionsCarRoundedIcon, license: 'dispatcher' },
  { path: '/drivers', label: 'Drivers', icon: PersonRoundedIcon, license: 'dispatcher' },
  { path: '/owners', label: 'Owners', icon: PeopleRoundedIcon, license: 'dispatcher' },
  { path: '/tracking', label: 'Tracking', icon: TrackChangesRoundedIcon, license: 'tracker' },
  { path: '/finances', label: 'Finances', icon: AttachMoneyRoundedIcon, license: 'admin' },
  { path: '/settings', label: 'Settings', icon: SettingsRoundedIcon, license: 'dispatcher' },
];

export default function Sidebar({ open, onClose }: SidebarProps) {
  const [location, setLocation] = useLocation();

  // Get current user to retrieve organizationId and licenseType
  const { data: userData } = useQuery<{ user: { organizationId: number | null; licenseType: string } }>({
    queryKey: ['/api/auth/me'],
  });

  // Get organization data for logo
  const { data: orgData } = useQuery<{ organization: { id: number; name: string; logoUrl: string | null } }>({
    queryKey: ['/api/organizations', userData?.user?.organizationId],
    enabled: !!userData?.user?.organizationId,
  });

  const handleNavigation = (path: string) => {
    setLocation(path);
    onClose();
  };

  const logoUrl = orgData?.organization?.logoUrl;
  const orgName = orgData?.organization?.name || 'Falcon AI TMS';

  // Filter menu items based on user license
  const userLicense = userData?.user?.licenseType || 'full';
  const menuItems = allMenuItems.filter(item => {
    if (userLicense === 'full' || userLicense === 'admin') return true; // Full and admin licenses have access to everything
    return item.license === userLicense; // Otherwise only show items matching user's license
  });

  return (
    <>
      {open && (
        <Box
          sx={{
            position: 'fixed',
            top: 64,
            left: 0,
            right: 0,
            bottom: 0,
            bgcolor: 'background.backdrop',
            zIndex: 998,
            display: { lg: 'none' },
          }}
          onClick={onClose}
        />
      )}

      <Box
        sx={{
          position: { xs: 'fixed', lg: 'sticky' },
          top: { xs: 64, lg: 0 },
          left: { xs: open ? 0 : -280, lg: 0 },
          width: 280,
          height: { xs: 'calc(100vh - 64px)', lg: '100vh' },
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.surface',
          transition: 'left 0.3s ease',
          zIndex: 999,
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
        }}
      >
        {/* Logo/Brand Section */}
        <Box 
          sx={{ 
            p: 3, 
            pt: { xs: 2, lg: 3 },
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          {logoUrl ? (
            <Box
              component="img"
              src={logoUrl}
              alt={orgName}
              data-testid="org-logo"
              sx={{
                maxWidth: '100%',
                height: 'auto',
                maxHeight: 48,
                objectFit: 'contain',
                transition: 'opacity 0.3s ease-in-out',
                opacity: logoUrl ? 1 : 0,
              }}
            />
          ) : (
            <Typography 
              level="h4" 
              data-testid="org-name"
              sx={{
                transition: 'opacity 0.3s ease-in-out',
                opacity: 1,
              }}
            >
              {orgName}
            </Typography>
          )}
        </Box>

        {/* Navigation Menu */}
        <Box sx={{ p: 3, pt: { xs: 2, lg: 3 } }}>
          <List size="sm" sx={{ '--ListItem-radius': '8px' }}>
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.path;
              
              return (
                <ListItem key={item.path}>
                  <ListItemButton
                    data-testid={`nav-${item.label.toLowerCase()}`}
                    selected={isActive}
                    onClick={() => handleNavigation(item.path)}
                    sx={{
                      py: 1.5,
                      px: 2,
                    }}
                  >
                    <Icon sx={{ mr: 2, fontSize: 20 }} />
                    <ListItemContent>
                      <Typography level="body-md" fontWeight={isActive ? 'lg' : 'md'}>
                        {item.label}
                      </Typography>
                    </ListItemContent>
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Box>
      </Box>
    </>
  );
}
