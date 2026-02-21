import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Box, 
  IconButton, 
  Badge, 
  Dropdown, 
  Menu, 
  MenuButton,
  MenuItem,
  ListItemDecorator,
  ListDivider,
  Typography,
  Stack,
  CircularProgress,
  Button,
  Sheet
} from '@mui/joy';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import MarkEmailReadRoundedIcon from '@mui/icons-material/MarkEmailReadRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { formatDistanceToNow } from 'date-fns';
import { useLocation } from 'wouter';
import { useWebSocket, WebSocketEvent } from '@/hooks/use-websocket';

// Sound notification for broker replies
const NOTIFICATION_SOUND_URL = 'https://cdn.freesound.org/previews/536/536419_4921277-lq.mp3';

interface Notification {
  id: number;
  organizationId: number | null;
  userId: number;
  type: 'broker_message' | 'bid_status' | 'order_status' | 'driver_message';
  title: string;
  message: string;
  isRead: boolean;
  actionUrl: string | null;
  brokerMessageId: number | null;
  bidId: number | null;
  orderId: number | null;
  offerId: number | null;
  createdAt: string;
}

interface NotificationResponse {
  notifications: Notification[];
  total: number;
}

export default function NotificationPopover() {
  const [, setLocation] = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio element on mount
  useEffect(() => {
    audioRef.current = new Audio(NOTIFICATION_SOUND_URL);
    audioRef.current.volume = 0.5;
    return () => {
      audioRef.current = null;
    };
  }, []);

  // Play notification sound
  const playNotificationSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch((err) => {
        console.log('[Notification] Sound play prevented:', err.message);
      });
    }
  }, []);

  // Get current user for WebSocket auth
  const { data: currentUser } = useQuery<{ user: { id: number; organizationId: number } }>({
    queryKey: ['/api/auth/me'],
  });

  // Fetch unread count
  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['/api/notifications/unread-count'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // WebSocket connection for real-time updates
  useWebSocket({
    userId: currentUser?.user?.id,
    organizationId: currentUser?.user?.organizationId,
    onEvent: (event: WebSocketEvent) => {
      // Refetch notifications when new notification arrives
      if (event.type === 'new_notification') {
        queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
        queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
      }
      
      // Play sound for broker reply notifications
      if (event.type === 'broker_reply') {
        console.log('[Notification] Broker reply received, playing sound');
        playNotificationSound();
        queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
        queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
      }
    },
  });

  // Fetch notifications when dropdown opens
  const { data: notificationsData, isLoading } = useQuery<NotificationResponse>({
    queryKey: ['/api/notifications'],
    enabled: dropdownOpen === true,
  });

  // Mark notification as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest('POST', `/api/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
    },
  });

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
    },
  });

  // Delete notification mutation
  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest('DELETE', `/api/notifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
    },
  });

  const handleNotificationClick = (notification: Notification) => {
    // Mark as read
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }

    // Navigate to action URL if available
    if (notification.actionUrl && !notification.actionUrl.startsWith('/api/')) {
      setLocation(notification.actionUrl);
    }
    
    // Always close dropdown after clicking notification
    setDropdownOpen(false);
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate();
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'broker_message':
      case 'driver_message':
        return <EmailRoundedIcon />;
      case 'bid_status':
        return <GavelRoundedIcon />;
      case 'order_status':
        return <LocalShippingRoundedIcon />;
      default:
        return <NotificationsRoundedIcon />;
    }
  };

  const unreadCount = unreadData?.count || 0;
  const notifications = notificationsData?.notifications || [];

  return (
    <Dropdown 
      open={dropdownOpen} 
      onOpenChange={(event, isOpen) => {
        setDropdownOpen(isOpen);
      }}
    >
      <MenuButton
        slots={{ root: IconButton }}
        slotProps={{ 
          root: { 
            variant: 'plain', 
            color: 'neutral',
            'data-testid': 'button-notifications'
          } 
        }}
      >
        <Badge badgeContent={unreadCount} color="danger" size="sm">
          <NotificationsRoundedIcon />
        </Badge>
      </MenuButton>

      <Menu
        placement="bottom-end"
        sx={{
          minWidth: 360,
          maxWidth: 400,
          p: 0,
          '--ListDivider-gap': '0px',
        }}
      >
        {/* Header with actions */}
        <Box sx={{ p: 2, bgcolor: 'background.level1', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography level="title-md">Уведомления</Typography>
            {notifications.length > 0 && (
              <Button
                size="sm"
                variant="plain"
                color="primary"
                onClick={handleMarkAllAsRead}
                disabled={markAllAsReadMutation.isPending}
                data-testid="button-mark-all-read"
              >
                Отметить все
              </Button>
            )}
          </Stack>
        </Box>

        {/* Notifications List */}
        <Box sx={{ maxHeight: 400, overflowY: 'auto' }}>
          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress size="sm" />
            </Box>
          ) : notifications.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Нет событий
              </Typography>
            </Box>
          ) : (
            notifications.map((notification, index) => (
              <Box key={notification.id}>
                {index > 0 && <ListDivider sx={{ m: 0 }} />}
                <Box
                  component="button"
                  onClick={() => handleNotificationClick(notification)}
                  data-testid={`notification-${notification.id}`}
                  sx={{
                    display: 'flex',
                    width: '100%',
                    border: 'none',
                    textAlign: 'left',
                    p: 2,
                    bgcolor: notification.isRead ? 'transparent' : 'primary.softBg',
                    '&:hover': {
                      bgcolor: notification.isRead ? 'background.level1' : 'primary.softHoverBg',
                    },
                    cursor: 'pointer',
                    alignItems: 'flex-start',
                    gap: 1.5,
                  }}
                >
                  <Box sx={{ mt: 0.5 }}>
                    {getNotificationIcon(notification.type)}
                  </Box>

                  <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
                    <Typography 
                      level="title-sm" 
                      sx={{ 
                        fontWeight: notification.isRead ? 'normal' : 'bold',
                      }}
                    >
                      {notification.title}
                    </Typography>
                    <Typography 
                      level="body-sm" 
                      sx={{ 
                        color: 'text.secondary',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {notification.message}
                    </Typography>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </Typography>
                  </Stack>

                  <IconButton
                    size="sm"
                    variant="plain"
                    color="danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotificationMutation.mutate(notification.id);
                    }}
                    disabled={deleteNotificationMutation.isPending}
                    data-testid={`button-delete-notification-${notification.id}`}
                  >
                    <DeleteRoundedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Box>
              </Box>
            ))
          )}
        </Box>
      </Menu>
    </Dropdown>
  );
}
