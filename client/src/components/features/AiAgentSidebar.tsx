import { useState, useRef, useEffect } from 'react';
import { Box, Typography, Textarea, IconButton, Stack, Sheet, Chip, Tooltip, Input, Button } from '@mui/joy';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import MicOffRoundedIcon from '@mui/icons-material/MicOffRounded';
import { Truck, MapPin, Ruler, Scale, Lightbulb, Package, AlertTriangle, User, FileText, Check, Edit, Paperclip } from 'lucide-react';
import { useWebSocket } from '@/lib/websocket';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import type { Event as SystemEvent, Offer } from '../../../../shared/schema';
import AnimatedLogo from './AnimatedLogo';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useToast } from '@/hooks/use-toast';

interface NavigationAction {
  type: 'navigate_tracking';
  orderId: string;
  orderData?: any;
}

interface DriverOnboardingData {
  sessionId: string;
  extractedData: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    licenseNumber?: string;
    licenseClass?: string;
    licenseState?: string;
    licenseExpiry?: string;
    cdlNumber?: string;
    cdlExpiry?: string;
    dotMedicalExpiry?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  };
  documents: Array<{
    id: number;
    fileName: string;
    documentType: string;
  }>;
  status: 'analyzing' | 'confirming' | 'completed';
  confidence?: number;
  missingFields?: string[];
}

interface DriverSupplementationData {
  sessionId: string;
  driverId: number;
  driverName: string;
  currentData: Record<string, any>;
  proposedData: Record<string, any>;
  status: 'analyzing' | 'confirming' | 'completed';
}

interface DriverUpdateData {
  driverId: number;
  driverName: string;
  currentData: Record<string, any>;
  updates: Record<string, any>;
  status: 'confirming' | 'completed';
}

interface VehicleOnboardingData {
  sessionId: string;
  extractedData: {
    vin?: string;
    make?: string;
    model?: string;
    year?: number;
    vehicleType?: string;
    payloadLbs?: number;
    insuranceCompany?: string;
    insurancePolicy?: string;
    insuranceExpiry?: string;
    registrationNumber?: string;
    registrationState?: string;
    registrationExpiry?: string;
    dotInspectionDate?: string;
    dotInspectionExpiry?: string;
  };
  documents: Array<{
    id: number;
    fileName: string;
    documentType: string;
  }>;
  status: 'analyzing' | 'confirming' | 'completed';
  confidence?: number;
  missingFields?: string[];
  assignedDriverId?: number;
}

interface Message {
  id: string;
  role: 'user' | 'agent' | 'system' | 'driver_onboarding' | 'driver_supplementation' | 'driver_update' | 'vehicle_onboarding';
  content: string;
  timestamp: Date;
  matches?: VehicleMatch[];
  event?: SystemEvent;
  action?: NavigationAction;
  onboardingData?: DriverOnboardingData;
  vehicleOnboardingData?: VehicleOnboardingData;
  supplementationData?: DriverSupplementationData;
  updateData?: DriverUpdateData;
  assignment?: {
    type: 'assign' | 'unassign';
    driverId: number;
    driverName: string;
    vehicleId?: number;
    vehicleName?: string;
  };
}

interface VehicleMatch {
  id: number;
  makeModel: string;
  location: string;
  distance: number;
  capacity: number;
  status: string;
  reasoning: string;
}

interface AiAgentSidebarProps {
  onOpenOffer?: (offer: Offer) => void;
}

export default function AiAgentSidebar({ onOpenOffer }: AiAgentSidebarProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem('aiChatCollapsed');
    return saved === 'true';
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { events, subscribe } = useWebSocket();
  
  const { 
    isListening, 
    transcript, 
    startListening, 
    stopListening, 
    resetTranscript,
    isSupported,
    error: speechError 
  } = useSpeechRecognition();

  const sidebarWidth = collapsed ? 60 : 350;

  // Get current user to retrieve organizationId
  const { data: userData } = useQuery<{ user: { organizationId: number | null } }>({
    queryKey: ['/api/auth/me'],
  });

  // Get organization data for logo
  const { data: orgData } = useQuery<{ organization: { id: number; name: string; logoUrl: string | null } }>({
    queryKey: ['/api/organizations', userData?.user?.organizationId],
    enabled: !!userData?.user?.organizationId,
  });

  const logoUrl = orgData?.organization?.logoUrl;
  const orgName = orgData?.organization?.name || 'FALCON AI TMS';

  useEffect(() => {
    localStorage.setItem('aiChatCollapsed', String(collapsed));
  }, [collapsed]);

  // Removed automatic system event messages in chat
  // useEffect(() => {
  //   const unsubscribe = subscribe((event: SystemEvent) => {
  //     const systemMessage: Message = {
  //       id: `event-${event.id}`,
  //       role: 'system',
  //       content: formatEventMessage(event),
  //       timestamp: event.createdAt,
  //       event,
  //     };
  //     
  //     setMessages(prev => [...prev, systemMessage]);
  //   });

  //   return unsubscribe;
  // }, [subscribe]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (transcript) {
      setInput(transcript);
    }
  }, [transcript]);

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      resetTranscript();
      startListening();
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    // Build chat history for context (last 20 messages)
    const chatHistory = messages
      .filter(m => m.role === 'user' || m.role === 'agent')
      .slice(-20)
      .map(m => ({
        role: m.role === 'user' ? 'user' as const : 'assistant' as const,
        content: m.content
      }));

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: input.trim(),
          history: chatHistory
        }),
      });

      const data = await response.json();

      if (data.driverIntent) {
        const intentMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: data.message + "\n\nNote: Full driver supplementation/update UI is under development. Backend API is ready at /api/drivers/:driverId/supplement/* endpoints.",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, intentMessage]);
      } else if (data.vehicleIntent) {
        const vehicleMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: data.message + "\n\nNote: Vehicle document upload via AI chat is under development. You can onboard vehicles at /vehicles/new page.",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, vehicleMessage]);
      } else if (data.assignment) {
        const assignmentMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: `✅ ${data.message}`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, assignmentMessage]);
      } else if (data.unassignment) {
        const unassignmentMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: `✅ ${data.message}`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, unassignmentMessage]);
      } else {
        const agentMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: data.message || 'An error occurred',
          timestamp: new Date(),
          matches: data.matches,
          action: data.action,
        };

        setMessages(prev => [...prev, agentMessage]);
      }

      // Handle navigation action
      if (data.action?.type === 'navigate_tracking') {
        console.log('[AI Agent] Navigating to tracking page with orderId:', data.action.orderId);
        
        // Store navigation data in localStorage for tracking page to pick up
        localStorage.setItem('aiNavigationData', JSON.stringify({
          selectedOrderId: data.action.orderId,
          timestamp: Date.now()
        }));
        
        // Wait a bit for the message to be displayed
        setTimeout(() => {
          setLocation('/tracking');
        }, 1000);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: 'Failed to process request. Please try again later.',
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingFiles(true);

    try {
      // Add user message about uploading documents
      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: `Uploading ${files.length} document(s): ${Array.from(files).map(f => f.name).join(', ')}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, userMessage]);

      // Add analyzing message
      const analyzingMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: '🔍 Analyzing documents with AI to determine type (driver vs vehicle)...',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, analyzingMessage]);

      // Use universal upload-and-analyze endpoint
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append('documents', file);
      });

      const response = await fetch('/api/onboarding/universal/upload-and-analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401) {
          throw new Error('You must be logged in to upload documents. Please log in first.');
        }
        throw new Error(errorData.error || errorData.message || 'Failed to process documents');
      }

      const data = await response.json();

      console.log('[AI Agent] Universal onboarding response:', data);

      // Create appropriate onboarding message based on document type
      if (data.sessionType === 'driver') {
        const onboardingMessage: Message = {
          id: (Date.now() + 2).toString(),
          role: 'driver_onboarding',
          content: `✅ Driver documents detected! Information extracted with ${Math.round((data.confidence?.overallConfidence || 0) * 100)}% confidence. Please review and edit if needed.`,
          timestamp: new Date(),
          onboardingData: {
            sessionId: data.sessionId,
            extractedData: data.extractedData,
            documents: data.documents,
            status: 'confirming',
            confidence: data.confidence?.overallConfidence || 0,
            missingFields: data.missingFields || [],
          },
        };
        setMessages(prev => [...prev, onboardingMessage]);

        toast({
          title: 'Driver documents analyzed',
          description: `Found: ${data.classification?.detectedDocuments?.join(', ') || 'driver documents'}`,
        });
      } else if (data.sessionType === 'vehicle') {
        const vehicleMessage: Message = {
          id: (Date.now() + 2).toString(),
          role: 'vehicle_onboarding',
          content: `✅ Vehicle documents detected! Information extracted with ${Math.round((data.confidence?.overallConfidence || 0) * 100)}% confidence. Please review and edit if needed.`,
          timestamp: new Date(),
          vehicleOnboardingData: {
            sessionId: data.sessionId,
            extractedData: data.extractedData,
            documents: data.documents,
            status: 'confirming',
            confidence: data.confidence?.overallConfidence || 0,
            missingFields: data.missingFields || [],
          },
        };
        setMessages(prev => [...prev, vehicleMessage]);

        toast({
          title: 'Vehicle documents analyzed',
          description: `Found: ${data.classification?.detectedDocuments?.join(', ') || 'vehicle documents'}`,
        });
      } else {
        throw new Error('Could not determine document type. Please upload clearer images.');
      }

    } catch (error: any) {
      console.error('Error processing documents:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 3).toString(),
        role: 'agent',
        content: `❌ Failed to process documents: ${error.message}. Please upload clearer images of driver license/CDL or vehicle registration/VIN documents.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);

      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsUploadingFiles(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAttachClick = () => {
    fileInputRef.current?.click();
  };

  if (collapsed) {
    return (
      <Box
        sx={{
          width: sidebarWidth,
          height: '100vh',
          bgcolor: 'background.surface',
          borderRight: '1px solid',
          borderColor: 'divider',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          alignItems: 'center',
          position: 'relative',
          py: 2,
        }}
        data-testid="ai-agent-sidebar-collapsed"
      >
        {/* Organization Logo */}
        <Tooltip title={`Expand ${orgName}`} placement="right">
          <Box sx={{ mb: 2, cursor: 'pointer' }} onClick={() => setCollapsed(false)}>
            {logoUrl ? (
              <Box
                component="img"
                src={logoUrl}
                alt={orgName}
                sx={{
                  width: 40,
                  height: 40,
                  objectFit: 'contain',
                }}
              />
            ) : (
              <AnimatedLogo 
                size={40} 
                onClick={() => setCollapsed(false)}
                cursor="pointer"
              />
            )}
          </Box>
        </Tooltip>

        {/* Spacer */}
        <Box sx={{ flex: 1 }} />

        {/* Settings Icon */}
        <Tooltip title="Settings" placement="right">
          <IconButton
            variant="plain"
            color="neutral"
            sx={{ mb: 2 }}
            data-testid="button-settings-collapsed"
          >
            <SettingsRoundedIcon />
          </IconButton>
        </Tooltip>

        {/* Expand Button */}
        <Tooltip title="Expand" placement="right">
          <IconButton
            variant="soft"
            color="primary"
            onClick={() => setCollapsed(false)}
            data-testid="button-expand-sidebar"
          >
            <ChevronRightRoundedIcon />
          </IconButton>
        </Tooltip>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: sidebarWidth,
        height: '100vh',
        bgcolor: 'background.surface',
        borderRight: '1px solid',
        borderColor: 'divider',
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        position: 'relative',
      }}
      data-testid="ai-agent-sidebar"
    >
      {/* Logo Header Block */}
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          {logoUrl ? (
            <Box
              component="img"
              src={logoUrl}
              alt={orgName}
              sx={{
                width: 32,
                height: 32,
                objectFit: 'contain',
              }}
            />
          ) : (
            <AnimatedLogo size={32} />
          )}
          <Typography 
            level="title-md" 
            sx={{ 
              fontWeight: 700,
              letterSpacing: '0.5px',
            }}
          >
            {orgName}
          </Typography>
        </Stack>
        <Tooltip title="Collapse" placement="left">
          <IconButton
            variant="plain"
            color="neutral"
            size="sm"
            onClick={() => setCollapsed(true)}
            data-testid="button-collapse-sidebar"
          >
            <ChevronLeftRoundedIcon />
          </IconButton>
        </Tooltip>
      </Box>
      {/* Messages */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          p: 2,
          pb: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} onOpenOffer={onOpenOffer} />
        ))}
        {isLoading && (
          <Sheet
            variant="soft"
            sx={{
              p: 1.5,
              borderRadius: 'md',
              width: '100%',
              alignSelf: 'flex-start',
            }}
          >
            <Typography level="body-sm">Thinking...</Typography>
          </Sheet>
        )}
        <div ref={messagesEndRef} />
      </Box>

      {/* Fixed Input */}
      <Box
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          width: sidebarWidth,
          p: 2,
          bgcolor: 'background.surface',
          borderTop: '1px solid',
          borderColor: 'divider',
          boxShadow: 'md',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          multiple
          style={{ display: 'none' }}
          onChange={handleFileSelect}
          data-testid="file-input-hidden"
        />
        <Stack direction="row" spacing={1}>
          <Tooltip title="Attach driver documents" placement="top">
            <IconButton
              onClick={handleAttachClick}
              disabled={isLoading || isUploadingFiles}
              color="neutral"
              variant="soft"
              data-testid="ai-chat-attach"
            >
              <Paperclip size={18} />
            </IconButton>
          </Tooltip>
          <Textarea
            placeholder={isUploadingFiles ? "Uploading..." : isListening ? "Listening..." : "Type or speak your request..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading || isUploadingFiles}
            minRows={1}
            maxRows={4}
            sx={{ flex: 1 }}
            data-testid="ai-chat-input"
          />
          {isSupported && (
            <Tooltip title={isListening ? "Stop recording" : "Voice input"} placement="top">
              <IconButton
                onClick={handleMicClick}
                disabled={isLoading || isUploadingFiles}
                color={isListening ? "danger" : "neutral"}
                variant={isListening ? "solid" : "soft"}
                data-testid="ai-chat-voice"
                aria-label={isListening ? "Stop voice recording" : "Start voice input"}
                sx={{
                  animation: isListening ? 'pulse 1.5s ease-in-out infinite' : 'none',
                  '@keyframes pulse': {
                    '0%, 100%': { transform: 'scale(1)' },
                    '50%': { transform: 'scale(1.1)' },
                  },
                }}
              >
                {isListening ? <MicRoundedIcon /> : <MicOffRoundedIcon />}
              </IconButton>
            </Tooltip>
          )}
          <IconButton
            onClick={handleSend}
            disabled={!input.trim() || isLoading || isUploadingFiles}
            color="primary"
            data-testid="ai-chat-send"
          >
            <SendRoundedIcon />
          </IconButton>
        </Stack>
        {speechError && (
          <Typography level="body-xs" sx={{ color: 'danger.500', mt: 0.5 }}>
            {speechError}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function MessageBubble({ message, onOpenOffer }: { message: Message; onOpenOffer?: (offer: Offer) => void }) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';
  const isOnboarding = message.role === 'driver_onboarding';
  const isVehicleOnboarding = message.role === 'vehicle_onboarding';

  if (isSystem && message.event) {
    return <EventMessageCard event={message.event} onOpenOffer={onOpenOffer} />;
  }

  if (isOnboarding && message.onboardingData) {
    return <DriverOnboardingMessageCard message={message} />;
  }

  if (isVehicleOnboarding && message.vehicleOnboardingData) {
    return <VehicleOnboardingMessageCard message={message} />;
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
      }}
    >
      <Box sx={{ width: '100%' }}>
        <Sheet
          variant="soft"
          color={isUser ? 'primary' : 'neutral'}
          sx={{
            p: 1.5,
            borderRadius: 'md',
          }}
        >
          <Typography
            level="body-sm"
            sx={{ color: isUser ? 'primary.plainColor' : 'text.primary', whiteSpace: 'pre-wrap' }}
          >
            {message.content}
          </Typography>
        </Sheet>

        {message.matches && message.matches.length > 0 && (
          <Stack spacing={1} sx={{ mt: 1 }}>
            {message.matches.map((match) => (
              <VehicleMatchCard key={match.id} match={match} />
            ))}
          </Stack>
        )}
      </Box>
    </Box>
  );
}

function formatEventMessage(event: SystemEvent): string {
  const data = event.data as any;
  
  switch (event.type) {
    case 'new_offer':
      return `New offer #${event.entityId}: ${data.pickup} → ${data.delivery}, ${data.weight}t, $${data.price}`;
    case 'driver_assigned':
      return `Driver ${data.driverName} assigned to offer #${event.entityId}`;
    case 'vehicle_alert':
      return `${data.alertType}: Truck #${event.entityId} - ${data.message}`;
    case 'user_bid':
      return `User ${data.userName} placed bid $${data.price} on offer #${data.offerId}`;
    case 'status_change':
      return `Offer #${event.entityId}: status changed to "${data.newStatus}"`;
    default:
      return `System event: ${event.type}`;
  }
}

function getEventIcon(eventType: string) {
  switch (eventType) {
    case 'new_offer':
      return Package;
    case 'driver_assigned':
      return User;
    case 'vehicle_alert':
      return AlertTriangle;
    case 'user_bid':
      return User;
    default:
      return Package;
  }
}

function getEventColor(eventType: string): 'primary' | 'success' | 'warning' | 'neutral' {
  switch (eventType) {
    case 'new_offer':
      return 'primary';
    case 'driver_assigned':
      return 'success';
    case 'vehicle_alert':
      return 'warning';
    case 'user_bid':
      return 'neutral';
    default:
      return 'neutral';
  }
}

function EventMessageCard({ event, onOpenOffer }: { event: SystemEvent; onOpenOffer?: (offer: Offer) => void }) {
  const Icon = getEventIcon(event.type);
  const color = getEventColor(event.type);
  const data = event.data as any;

  const handleClick = async () => {
    if (event.entityType === 'offer' && event.entityId) {
      try {
        const response = await fetch(`/api/offers/${event.entityId}`);
        if (response.ok) {
          const offer = await response.json();
          
          if (onOpenOffer) {
            onOpenOffer(offer);
          } else {
            const customEvent = new CustomEvent('openOfferDetail', { detail: offer });
            window.dispatchEvent(customEvent);
          }
        }
      } catch (error) {
        console.error('Error fetching offer:', error);
      }
    }
  };

  const isClickable = event.entityType === 'offer' && event.entityId;

  return (
    <Sheet
      variant="outlined"
      color={color}
      sx={{
        p: 1.5,
        borderRadius: 'sm',
        cursor: isClickable ? 'pointer' : 'default',
        transition: 'all 0.2s',
        '&:hover': isClickable ? {
          boxShadow: 'sm',
          transform: 'translateY(-1px)',
        } : {},
      }}
      onClick={handleClick}
      data-testid={`event-${event.id}`}
    >
      <Stack direction="row" spacing={1} alignItems="flex-start">
        <Icon size={16} />
        <Box sx={{ flex: 1 }}>
          <Typography level="body-sm" fontWeight="md">
            {formatEventMessage(event)}
          </Typography>
          <Typography level="body-xs" sx={{ color: 'text.tertiary', mt: 0.5 }}>
            {new Date(event.createdAt).toLocaleTimeString()}
          </Typography>
          {isClickable && (
            <Chip size="sm" variant="soft" sx={{ mt: 0.5 }}>
              Кликните для просмотра
            </Chip>
          )}
        </Box>
      </Stack>
    </Sheet>
  );
}

function VehicleMatchCard({ match }: { match: VehicleMatch }) {
  return (
    <Sheet
      variant="outlined"
      sx={{
        p: 1.5,
        borderRadius: 'sm',
        bgcolor: 'background.surface',
      }}
    >
      <Stack spacing={0.5}>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <Truck size={14} />
          <Typography level="title-sm" fontWeight="lg">
            {match.makeModel}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <MapPin size={12} />
          <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
            {match.location}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <Ruler size={12} />
          <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
            {match.distance} miles away
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <Scale size={12} />
          <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
            {match.capacity.toLocaleString()} lbs capacity
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.5} alignItems="flex-start" sx={{ mt: 1 }}>
          <Lightbulb size={12} />
          <Typography level="body-xs" sx={{ fontStyle: 'italic', color: 'text.tertiary' }}>
            {match.reasoning}
          </Typography>
        </Stack>
      </Stack>
    </Sheet>
  );
}

function DriverOnboardingMessageCard({ message }: { message: Message }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editedData, setEditedData] = useState(message.onboardingData?.extractedData || {});

  if (!message.onboardingData) return null;

  const { sessionId, extractedData, documents, status, confidence, missingFields } = message.onboardingData;

  const handleUpdate = async (field: string, value: string) => {
    const updated = { ...editedData, [field]: value };
    setEditedData(updated);

    try {
      await fetch(`/api/onboarding/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value }),
      });
    } catch (error) {
      console.error('Failed to update field:', error);
    }
  };

  const handleCreateDriver = async () => {
    setIsCreating(true);
    
    try {
      const response = await fetch(`/api/onboarding/sessions/${sessionId}/confirm`, {
        method: 'POST',
      });

      if (!response.ok) {
        let errorMessage = 'Failed to create driver profile';
        let requiredFields: string[] | null = null;
        
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.clone().json().catch(() => null);
          if (errorData) {
            errorMessage = errorData.error || errorData.details || errorMessage;
            requiredFields = errorData.required;
          }
        }
        
        const description = requiredFields && Array.isArray(requiredFields)
          ? `${errorMessage}. Missing: ${requiredFields.join(', ')}`
          : errorMessage;
        
        toast({
          title: '❌ Failed to create driver',
          description,
          variant: 'destructive',
          duration: 8000, // Error messages need more time to read
        });
        
        return;
      }

      const data = await response.json();

      toast({
        title: '✅ Driver created successfully!',
        description: `Driver profile #${data.driver?.id || data.driverId} has been created and is now active in the system.`,
        duration: 7000, // Show for 7 seconds for better visibility
      });

      // Navigate to drivers page after 1 second
      setTimeout(() => {
        setLocation('/drivers');
      }, 1000);

    } catch (error: any) {
      console.error('Error creating driver:', error);
      toast({
        title: '❌ Failed to create driver',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
        duration: 8000, // Error messages need more time to read
      });
    } finally {
      setIsCreating(false);
    }
  };

  const renderField = (label: string, field: keyof typeof editedData, required = false) => {
    const value = editedData[field] || '';
    const isMissing = missingFields?.includes(field);

    return (
      <Box key={field} sx={{ mb: 1 }}>
        <Typography level="body-xs" sx={{ color: 'text.secondary', mb: 0.5 }}>
          {label} {required && '*'} {isMissing && '(Missing)'}
        </Typography>
        {isEditing ? (
          <Input
            size="sm"
            value={value}
            onChange={(e) => handleUpdate(field, e.target.value)}
            color={isMissing ? 'warning' : 'neutral'}
            data-testid={`input-${field}`}
          />
        ) : (
          <Typography level="body-sm" sx={{ color: isMissing ? 'warning.500' : 'text.primary' }}>
            {value || '-'}
          </Typography>
        )}
      </Box>
    );
  };

  return (
    <Sheet
      variant="outlined"
      color="success"
      sx={{
        p: 2,
        borderRadius: 'md',
        width: '100%',
      }}
    >
      <Stack spacing={1.5}>
        {/* Header */}
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1} alignItems="center">
            <FileText size={18} />
            <Typography level="title-sm" fontWeight="lg">
              Driver Information Extracted
            </Typography>
          </Stack>
          {confidence && (
            <Chip size="sm" color="success" variant="soft">
              {Math.round(confidence * 100)}% confidence
            </Chip>
          )}
        </Stack>

        {/* Message Content */}
        <Typography level="body-sm" sx={{ color: 'text.primary' }}>
          {message.content}
        </Typography>

        {/* Documents */}
        {documents && documents.length > 0 && (
          <Box>
            <Typography level="body-xs" sx={{ color: 'text.secondary', mb: 0.5 }}>
              Uploaded Documents:
            </Typography>
            <Stack spacing={0.5}>
              {documents.map((doc) => (
                <Chip key={doc.id} size="sm" variant="outlined">
                  {doc.fileName}
                </Chip>
              ))}
            </Stack>
          </Box>
        )}

        {/* Extracted Data */}
        <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography level="title-sm">Extracted Data</Typography>
            <IconButton
              size="sm"
              variant="soft"
              onClick={() => setIsEditing(!isEditing)}
              data-testid="button-toggle-edit"
            >
              <Edit size={14} />
            </IconButton>
          </Stack>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            {renderField('First Name', 'firstName', true)}
            {renderField('Last Name', 'lastName', true)}
            {renderField('Email', 'email', true)}
            {renderField('Phone', 'phone', true)}
            {renderField('Date of Birth', 'dateOfBirth')}
            {renderField('License Number', 'licenseNumber', true)}
            {renderField('License Class', 'licenseClass')}
            {renderField('License State', 'licenseState')}
            {renderField('CDL Number', 'cdlNumber')}
            {renderField('CDL Expiry', 'cdlExpiry')}
            {renderField('DOT Medical Expiry', 'dotMedicalExpiry')}
            {renderField('Address', 'address')}
            {renderField('City', 'city')}
            {renderField('State', 'state')}
            {renderField('Zip Code', 'zipCode')}
          </Box>
        </Box>

        {/* Missing Fields Warning */}
        {missingFields && missingFields.length > 0 && (
          <Sheet variant="soft" color="warning" sx={{ p: 1, borderRadius: 'sm' }}>
            <Typography level="body-xs">
              <AlertTriangle size={12} style={{ display: 'inline', marginRight: 4 }} />
              {missingFields.length} field(s) missing: {missingFields.join(', ')}
            </Typography>
          </Sheet>
        )}

        {/* Actions */}
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button
            size="sm"
            variant="solid"
            color="success"
            onClick={handleCreateDriver}
            loading={isCreating}
            startDecorator={<Check size={16} />}
            data-testid="button-create-driver"
          >
            Create Driver Profile
          </Button>
        </Stack>
      </Stack>
    </Sheet>
  );
}

function VehicleOnboardingMessageCard({ message }: { message: Message }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);
  const [editedData, setEditedData] = useState(message.vehicleOnboardingData?.extractedData || {});
  const [drivers, setDrivers] = useState<any[]>([]);

  useEffect(() => {
    // Load drivers for assignment
    fetch('/api/drivers')
      .then(res => res.json())
      .then(data => setDrivers(data.drivers || []))
      .catch(err => console.error('Failed to load drivers:', err));
  }, []);

  if (!message.vehicleOnboardingData) return null;

  const { sessionId, extractedData, documents, status, confidence, missingFields } = message.vehicleOnboardingData;

  const handleUpdate = async (field: string, value: string | number) => {
    const updated = { ...editedData, [field]: value };
    setEditedData(updated);

    try {
      await fetch(`/api/vehicle-onboarding/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value }),
      });
    } catch (error) {
      console.error('Failed to update field:', error);
    }
  };

  const handleCreateVehicle = async () => {
    setIsCreating(true);
    
    try {
      const response = await fetch(`/api/vehicle-onboarding/sessions/${sessionId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedDriverId: selectedDriverId }),
      });

      if (!response.ok) {
        throw new Error('Failed to create vehicle profile');
      }

      const data = await response.json();

      toast({
        title: '✅ Vehicle created successfully!',
        description: `Vehicle #${data.vehicleId} has been created and is now active in the fleet${selectedDriverId ? ' with assigned driver' : ''}.`,
        duration: 7000, // Show for 7 seconds for better visibility
      });

      // Navigate to vehicles page after 1 second
      setTimeout(() => {
        setLocation('/vehicles');
      }, 1000);

    } catch (error: any) {
      console.error('Error creating vehicle:', error);
      toast({
        title: '❌ Failed to create vehicle',
        description: error.message,
        variant: 'destructive',
        duration: 8000, // Error messages need more time to read
      });
    } finally {
      setIsCreating(false);
    }
  };

  const renderField = (label: string, field: keyof typeof editedData, required = false) => {
    const value = editedData[field] || '';
    const isMissing = missingFields?.includes(field);

    return (
      <Box key={field} sx={{ mb: 1 }}>
        <Typography level="body-xs" sx={{ color: 'text.secondary', mb: 0.5 }}>
          {label} {required && '*'} {isMissing && '(Missing)'}
        </Typography>
        {isEditing ? (
          <Input
            size="sm"
            value={value}
            onChange={(e) => handleUpdate(field, e.target.value)}
            color={isMissing ? 'warning' : 'neutral'}
            data-testid={`input-${field}`}
          />
        ) : (
          <Typography level="body-sm" sx={{ color: isMissing ? 'warning.500' : 'text.primary' }}>
            {value || '-'}
          </Typography>
        )}
      </Box>
    );
  };

  return (
    <Sheet
      variant="outlined"
      color="success"
      sx={{
        p: 2,
        borderRadius: 'md',
        width: '100%',
      }}
    >
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1} alignItems="center">
            <FileText size={18} />
            <Typography level="title-sm" fontWeight="lg">
              Vehicle Information Extracted
            </Typography>
          </Stack>
          {confidence && (
            <Chip size="sm" color="success" variant="soft">
              {Math.round(confidence * 100)}% confidence
            </Chip>
          )}
        </Stack>

        <Typography level="body-sm" sx={{ color: 'text.primary' }}>
          {message.content}
        </Typography>

        {documents && documents.length > 0 && (
          <Box>
            <Typography level="body-xs" sx={{ color: 'text.secondary', mb: 0.5 }}>
              Uploaded Documents:
            </Typography>
            <Stack spacing={0.5}>
              {documents.map((doc) => (
                <Chip key={doc.id} size="sm" variant="outlined">
                  {doc.fileName}
                </Chip>
              ))}
            </Stack>
          </Box>
        )}

        <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography level="title-sm">Extracted Data</Typography>
            <IconButton
              size="sm"
              variant="soft"
              onClick={() => setIsEditing(!isEditing)}
              data-testid="button-toggle-edit-vehicle"
            >
              <Edit size={14} />
            </IconButton>
          </Stack>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            {renderField('VIN', 'vin', true)}
            {renderField('Make', 'make', true)}
            {renderField('Model', 'model', true)}
            {renderField('Year', 'year')}
            {renderField('Vehicle Type', 'vehicleType')}
            {renderField('Payload (lbs)', 'payloadLbs')}
            {renderField('Insurance Company', 'insuranceCompany')}
            {renderField('Insurance Policy', 'insurancePolicy')}
            {renderField('Insurance Expiry', 'insuranceExpiry')}
            {renderField('Registration #', 'registrationNumber')}
            {renderField('Registration State', 'registrationState')}
            {renderField('DOT Inspection', 'dotInspectionDate')}
          </Box>
        </Box>

        {missingFields && missingFields.length > 0 && (
          <Sheet variant="soft" color="warning" sx={{ p: 1, borderRadius: 'sm' }}>
            <Typography level="body-xs">
              <AlertTriangle size={12} style={{ display: 'inline', marginRight: 4 }} />
              {missingFields.length} field(s) missing: {missingFields.join(', ')}
            </Typography>
          </Sheet>
        )}

        <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1.5 }}>
          <Typography level="body-xs" sx={{ color: 'text.secondary', mb: 0.5 }}>
            Assign Driver (Optional)
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
            {drivers.filter(d => d.status === 'available').slice(0, 5).map((driver) => (
              <Chip
                key={driver.id}
                size="sm"
                variant={selectedDriverId === driver.id ? 'solid' : 'outlined'}
                color={selectedDriverId === driver.id ? 'primary' : 'neutral'}
                onClick={() => setSelectedDriverId(selectedDriverId === driver.id ? null : driver.id)}
                sx={{ cursor: 'pointer' }}
                data-testid={`chip-driver-${driver.id}`}
              >
                {driver.firstName} {driver.lastName}
              </Chip>
            ))}
          </Stack>
        </Box>

        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button
            size="sm"
            variant="solid"
            color="success"
            onClick={handleCreateVehicle}
            loading={isCreating}
            startDecorator={<Check size={16} />}
            data-testid="button-create-vehicle"
          >
            Create Vehicle Profile
          </Button>
        </Stack>
      </Stack>
    </Sheet>
  );
}
