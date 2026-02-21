import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Box,
  Typography,
  Stack,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Table,
  IconButton,
  Modal,
  ModalDialog,
  ModalClose,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Sheet,
  Menu,
  MenuItem,
  Dropdown,
  MenuButton,
  ListItemDecorator,
  AccordionGroup,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/joy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MapIcon from '@mui/icons-material/Map';
import InfoIcon from '@mui/icons-material/Info';
import DescriptionIcon from '@mui/icons-material/Description';
import HistoryIcon from '@mui/icons-material/History';
import ChatIcon from '@mui/icons-material/Chat';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteIcon from '@mui/icons-material/Delete';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import PendingIcon from '@mui/icons-material/Pending';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PhoneIcon from '@mui/icons-material/Phone';
import { APIProvider, Map, AdvancedMarker } from '@vis.gl/react-google-maps';
import { Polyline } from '@/components/map/Polyline';
import polyline from '@mapbox/polyline';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/hooks/use-websocket';
import type { OrderDocument } from '@shared/schema';
import HTMLRenderer from '@/components/common/HTMLRenderer';
import ChatBox from '@/components/common/ChatBox';
import { useMemo } from 'react';

type Bid = {
  id: number;
  offerId: number;
  carrierId: number;
  userId: number;
  price: number;
  brokerPrice: number | null;
  driverPrice: number | null;
  margin: number | null;
  marginPercent: number | null;
  assignedDriverId: number | null;
  assignedVehicleId: number | null;
  brokerStatus: string;
  driverStatus: string;
  orderId: number | null;
  equipmentType: string | null;
  notes: string | null;
  status: string;
  isAutoBid: boolean | null;
  createdAt: string;
  updatedAt: string;
  offer?: {
    id: number;
    brokerCompany: string | null;
    pickupAddress: string;
    pickupCity: string | null;
    pickupState: string | null;
    pickupLat: number | null;
    pickupLng: number | null;
    deliveryAddress: string;
    deliveryCity: string | null;
    deliveryState: string | null;
    deliveryLat: number | null;
    deliveryLng: number | null;
    pickupDate: string | null;
    deliveryDate: string | null;
    distanceMiles: number | null;
    routePolyline: string | null;
    cargoDescription: string | null;
    cargoWeight: number | null;
  };
  carrier?: {
    companyName: string;
    mcNumber: string | null;
  };
  assignedDriver?: {
    firstName: string;
    lastName: string;
    phone: string | null;
  };
  assignedVehicle?: {
    vin: string;
    makeModel: string | null;
    lat: number | null;
    lng: number | null;
  };
  broker?: {
    id: number;
    name: string | null;
    email: string;
    company: string | null;
    phone: string | null;
    notes: string | null;
  };
};

function DetailsTab({ 
  bid, 
  distanceData, 
  isDistanceLoading 
}: { 
  bid: Bid;
  distanceData?: {
    distanceMiles: number;
    distanceMeters: number;
    durationSeconds: number;
    durationText: string;
  };
  isDistanceLoading: boolean;
}) {
  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Bid Information
          </Typography>
          <Grid container spacing={2}>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Bid ID
              </Typography>
              <Typography level="body-md">#{bid.id}</Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Status
              </Typography>
              <Chip
                size="sm"
                color={bid.status === 'accepted' ? 'success' : bid.status === 'rejected' ? 'danger' : 'neutral'}
              >
                {bid.status}
              </Chip>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Broker Status
              </Typography>
              <Chip
                size="sm"
                color={bid.brokerStatus === 'confirmed' ? 'success' : bid.brokerStatus === 'rejected' ? 'danger' : 'neutral'}
              >
                {bid.brokerStatus}
              </Chip>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Driver Status
              </Typography>
              <Chip
                size="sm"
                color={bid.driverStatus === 'accepted' ? 'success' : bid.driverStatus === 'rejected' ? 'danger' : 'neutral'}
              >
                {bid.driverStatus}
              </Chip>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Pricing
          </Typography>
          <Grid container spacing={2}>
            <Grid xs={12} md={4}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Broker Price
              </Typography>
              <Typography level="h3" sx={{ color: 'primary.500' }}>
                ${bid.brokerPrice?.toFixed(2) || bid.price?.toFixed(2) || '0.00'}
              </Typography>
            </Grid>
            <Grid xs={12} md={4}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Driver Price
              </Typography>
              <Typography level="h3">
                ${bid.driverPrice?.toFixed(2) || '0.00'}
              </Typography>
            </Grid>
            <Grid xs={12} md={4}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Margin
              </Typography>
              <Typography level="h3" sx={{ color: 'success.500' }}>
                ${bid.margin?.toFixed(2) || '0.00'}
                {bid.marginPercent && (
                  <Typography level="body-sm" sx={{ ml: 1 }}>
                    ({bid.marginPercent.toFixed(1)}%)
                  </Typography>
                )}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Route Details
          </Typography>
          <Grid container spacing={2}>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 1 }}>
                Pickup
              </Typography>
              <Typography level="body-md">
                {bid.offer?.pickupAddress}
              </Typography>
              <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                {bid.offer?.pickupCity}, {bid.offer?.pickupState}
              </Typography>
              {bid.offer?.pickupDate && (
                <Typography level="body-sm" sx={{ mt: 1 }}>
                  Date: {new Date(bid.offer.pickupDate).toLocaleDateString()}
                </Typography>
              )}
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary', mb: 1 }}>
                Delivery
              </Typography>
              <Typography level="body-md">
                {bid.offer?.deliveryAddress}
              </Typography>
              <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                {bid.offer?.deliveryCity}, {bid.offer?.deliveryState}
              </Typography>
              {bid.offer?.deliveryDate && (
                <Typography level="body-sm" sx={{ mt: 1 }}>
                  Date: {new Date(bid.offer.deliveryDate).toLocaleDateString()}
                </Typography>
              )}
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Distance
              </Typography>
              {isDistanceLoading ? (
                <CircularProgress size="sm" sx={{ my: 1 }} />
              ) : distanceData ? (
                <Typography level="body-md">
                  {distanceData.distanceMiles.toFixed(1)} miles
                </Typography>
              ) : (
                <Typography level="body-md">
                  {bid.offer?.distanceMiles?.toFixed(1) || 'N/A'} miles
                </Typography>
              )}
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Duration
              </Typography>
              {isDistanceLoading ? (
                <CircularProgress size="sm" sx={{ my: 1 }} />
              ) : distanceData ? (
                <Typography level="body-md">
                  {distanceData.durationText}
                </Typography>
              ) : (
                <Typography level="body-md">N/A</Typography>
              )}
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Assignment
          </Typography>
          <Grid container spacing={2}>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Carrier
              </Typography>
              <Typography level="body-md">
                {bid.carrier?.companyName || 'Not assigned'}
              </Typography>
              {bid.carrier?.mcNumber && (
                <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                  MC# {bid.carrier.mcNumber}
                </Typography>
              )}
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Driver
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography level="body-md">
                  {bid.assignedDriver 
                    ? `${bid.assignedDriver.firstName} ${bid.assignedDriver.lastName}`
                    : 'Not assigned'}
                </Typography>
                {bid.assignedDriver?.phone && (
                  <IconButton
                    component="a"
                    href={`tel:${bid.assignedDriver.phone}`}
                    size="sm"
                    variant="soft"
                    color="primary"
                    data-testid="button-call-driver"
                  >
                    <PhoneIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                )}
              </Box>
              {bid.assignedDriver?.phone && (
                <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                  {bid.assignedDriver.phone}
                </Typography>
              )}
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Vehicle
              </Typography>
              <Typography level="body-md">
                {bid.assignedVehicle
                  ? `${bid.assignedVehicle.vin} - ${bid.assignedVehicle.makeModel || 'Unknown'}`
                  : 'Not assigned'}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {bid.broker && (
        <Card>
          <CardContent>
            <Typography level="h4" sx={{ mb: 2 }}>
              Broker Info
            </Typography>
            <Grid container spacing={2}>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Contact Name
                </Typography>
                <Typography level="body-md">
                  {bid.broker.name || 'N/A'}
                </Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Company
                </Typography>
                <Typography level="body-md">
                  {bid.broker.company || 'N/A'}
                </Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Email
                </Typography>
                <Typography level="body-md">
                  <a href={`mailto:${bid.broker.email}`} style={{ color: 'inherit' }}>
                    {bid.broker.email}
                  </a>
                </Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Phone
                </Typography>
                {bid.broker.phone ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography level="body-md">
                      {bid.broker.phone}
                    </Typography>
                    <IconButton
                      component="a"
                      href={`tel:${bid.broker.phone}`}
                      size="sm"
                      variant="soft"
                      color="primary"
                      data-testid="button-call-broker"
                    >
                      <PhoneIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                ) : (
                  <Typography level="body-md">N/A</Typography>
                )}
              </Grid>
              {bid.broker.notes && (
                <Grid xs={12}>
                  <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                    Notes
                  </Typography>
                  <Typography level="body-md" sx={{ whiteSpace: 'pre-wrap' }}>
                    {bid.broker.notes}
                  </Typography>
                </Grid>
              )}
            </Grid>
          </CardContent>
        </Card>
      )}

      {bid.notes && (
        <Card>
          <CardContent>
            <Typography level="h4" sx={{ mb: 2 }}>
              Notes
            </Typography>
            <HTMLRenderer html={bid.notes} data-testid="text-bid-notes" />
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}

function MapTab({ bid }: { bid: Bid }) {
  const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  if (!bid.offer) {
    return (
      <Card>
        <CardContent>
          <Typography>No offer data available</Typography>
        </CardContent>
      </Card>
    );
  }

  const pickupPosition = bid.offer.pickupLat && bid.offer.pickupLng
    ? { lat: bid.offer.pickupLat, lng: bid.offer.pickupLng }
    : null;

  const deliveryPosition = bid.offer.deliveryLat && bid.offer.deliveryLng
    ? { lat: bid.offer.deliveryLat, lng: bid.offer.deliveryLng }
    : null;

  const vehiclePosition = bid.assignedVehicle?.lat && bid.assignedVehicle?.lng
    ? { lat: bid.assignedVehicle.lat, lng: bid.assignedVehicle.lng }
    : null;

  const center = vehiclePosition || pickupPosition || deliveryPosition || { lat: 39.8283, lng: -98.5795 };

  const routePath = bid.offer.routePolyline
    ? polyline.decode(bid.offer.routePolyline).map(([lat, lng]) => ({ lat, lng }))
    : [];

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
          <Map
            defaultCenter={center}
            defaultZoom={pickupPosition && deliveryPosition ? 6 : 4}
            mapId="bid-detail-map"
            gestureHandling="greedy"
            style={{ width: '100%', height: '100%' }}
          >
            {pickupPosition && (
              <AdvancedMarker
                position={pickupPosition}
                title="Pickup Location"
              />
            )}

            {deliveryPosition && (
              <AdvancedMarker
                position={deliveryPosition}
                title="Delivery Location"
              />
            )}

            {vehiclePosition && (
              <AdvancedMarker
                position={vehiclePosition}
                title={`Vehicle ${bid.assignedVehicle?.vin || ''}`}
              >
                <div style={{
                  width: '32px',
                  height: '32px',
                  backgroundColor: '#1976d2',
                  borderRadius: '50%',
                  border: '3px solid white',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                }} />
              </AdvancedMarker>
            )}

            {routePath.length > 0 && (
              <Polyline
                path={routePath}
                strokeColor="#2196F3"
                strokeOpacity={0.8}
                strokeWeight={4}
              />
            )}
          </Map>
        </APIProvider>
      </Box>
    </Card>
  );
}

function DocumentsTab({ bid }: { bid: Bid }) {
  const { toast } = useToast();
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');

  // Fetch documents
  const { data: documentsData, isLoading: documentsLoading } = useQuery<{ documents: OrderDocument[] }>({
    queryKey: ['/api/bids', bid.id, 'documents'],
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async ({ file, notes }: { file: File; notes: string }) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('notes', notes);

      const response = await fetch(`/api/bids/${bid.id}/documents`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to upload document');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bids', bid.id, 'documents'] });
      toast({
        title: 'Document Uploaded',
        description: 'Document has been uploaded successfully',
      });
      setUploadModalOpen(false);
      setSelectedFile(null);
      setNotes('');
    },
    onError: (error: Error) => {
      toast({
        title: 'Upload Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (docId: number) => {
      return await apiRequest('DELETE', `/api/bids/${bid.id}/documents/${docId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bids', bid.id, 'documents'] });
      toast({
        title: 'Document Deleted',
        description: 'Document has been deleted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Delete Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleDownload = async (doc: OrderDocument) => {
    try {
      const response = await fetch(`/api/bids/${bid.id}/documents/${doc.id}/download`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to download document');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: 'Download Failed',
        description: 'Failed to download document',
        variant: 'destructive',
      });
    }
  };

  const handleUpload = () => {
    if (!selectedFile) {
      toast({
        title: 'No File Selected',
        description: 'Please select a file to upload',
        variant: 'destructive',
      });
      return;
    }

    uploadMutation.mutate({ file: selectedFile, notes });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Card>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography level="h4" data-testid="heading-bid-documents">
            Documents
          </Typography>
          <Button
            startDecorator={<AddIcon />}
            onClick={() => setUploadModalOpen(true)}
            data-testid="button-upload-bid-document"
          >
            Upload Document
          </Button>
        </Stack>

        {documentsLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Sheet variant="outlined" sx={{ borderRadius: 'sm', overflow: 'auto' }}>
            <Table stickyHeader>
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Size</th>
                  <th>Uploaded By</th>
                  <th>Upload Date</th>
                  <th style={{ width: 120 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documentsData?.documents && documentsData.documents.length > 0 ? (
                  documentsData.documents.map((doc) => (
                    <tr key={doc.id} data-testid={`row-bid-document-${doc.id}`}>
                      <td>{doc.fileName}</td>
                      <td>{formatFileSize(doc.fileSize)}</td>
                      <td>
                        <Chip size="sm" variant="soft">
                          {doc.uploadedByType || 'Unknown'}
                        </Chip>
                      </td>
                      <td>{new Date(doc.createdAt).toLocaleString()}</td>
                      <td>
                        <Stack direction="row" spacing={1}>
                          <IconButton
                            size="sm"
                            variant="plain"
                            color="primary"
                            onClick={() => handleDownload(doc)}
                            data-testid={`button-download-bid-${doc.id}`}
                          >
                            <DownloadIcon />
                          </IconButton>
                          <IconButton
                            size="sm"
                            variant="plain"
                            color="danger"
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this document?')) {
                                deleteMutation.mutate(doc.id);
                              }
                            }}
                            data-testid={`button-delete-bid-${doc.id}`}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Stack>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>
                      <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                        No documents uploaded yet
                      </Typography>
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Sheet>
        )}
      </CardContent>

      {/* Upload Modal */}
      <Modal open={uploadModalOpen} onClose={() => setUploadModalOpen(false)}>
        <ModalDialog>
          <ModalClose />
          <Typography level="h4" sx={{ mb: 2 }}>
            Upload Document
          </Typography>

          <Stack spacing={2}>
            <FormControl>
              <FormLabel>File</FormLabel>
              <Button
                component="label"
                variant="outlined"
                color="neutral"
                sx={{ justifyContent: 'flex-start' }}
                data-testid="input-bid-file"
              >
                {selectedFile ? selectedFile.name : 'Choose file...'}
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  style={{ display: 'none' }}
                />
              </Button>
              {selectedFile && (
                <Typography level="body-sm" sx={{ mt: 1, color: 'text.secondary' }}>
                  Size: {formatFileSize(selectedFile.size)}
                </Typography>
              )}
            </FormControl>

            <FormControl>
              <FormLabel>Notes (Optional)</FormLabel>
              <Textarea
                minRows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about this document..."
                data-testid="textarea-bid-notes"
              />
            </FormControl>

            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button
                variant="outlined"
                color="neutral"
                onClick={() => setUploadModalOpen(false)}
                data-testid="button-cancel-bid-upload"
              >
                Cancel
              </Button>
              <Button
                startDecorator={<UploadFileIcon />}
                onClick={handleUpload}
                loading={uploadMutation.isPending}
                data-testid="button-confirm-bid-upload"
              >
                Upload
              </Button>
            </Stack>
          </Stack>
        </ModalDialog>
      </Modal>
    </Card>
  );
}

type BrokerMessageAttachment = {
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
};

type BrokerMessage = {
  id: number;
  direction: 'incoming' | 'outgoing';
  fromEmail: string;
  toEmail: string;
  subject: string | null;
  body: string;
  attachments: BrokerMessageAttachment[] | null;
  createdAt: string;
};

function MessagesTab({ bid }: { bid: Bid }) {
  const { toast } = useToast();

  // Get current user for WebSocket auth
  const { data: currentUserData } = useQuery<{ user: { id: number; organizationId: number } }>({
    queryKey: ['/api/auth/me'],
  });
  
  // Fetch broker messages for this bid
  const { data: messagesData, isLoading: isLoadingMessages } = useQuery<{ messages: BrokerMessage[] }>({
    queryKey: ['/api/bids', bid.id, 'messages'],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  // WebSocket for real-time message updates
  useWebSocket({
    userId: currentUserData?.user?.id,
    organizationId: currentUserData?.user?.organizationId,
    onEvent: (event) => {
      // Refresh messages when new broker message is received or sent
      if (event.type === 'broker_message_received' || event.type === 'broker_message_sent') {
        if (event.data?.bidId === bid.id) {
          queryClient.invalidateQueries({ queryKey: ['/api/bids', bid.id, 'messages'] });
          
          if (event.type === 'broker_message_received') {
            toast({
              title: 'New message from broker',
              description: 'You have a new message in your broker conversation',
            });
          }
        }
      }
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (data: { body: string; files?: File[] }) => {
      console.log('[BidDetail] Mutation starting:', { body: data.body, filesCount: data.files?.length || 0 });
      // Use FormData if files are attached
      if (data.files && data.files.length > 0) {
        const formData = new FormData();
        formData.append('body', data.body);
        data.files.forEach((file) => {
          formData.append('attachments', file);
        });

        const response = await fetch(`/api/bids/${bid.id}/messages`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Failed to send message');
        }

        return response.json();
      } else {
        // Regular JSON request if no files
        return apiRequest('POST', `/api/bids/${bid.id}/messages`, { body: data.body });
      }
    },
    onSuccess: (data) => {
      console.log('[BidDetail] Mutation success:', data);
      toast({
        title: 'Message sent',
        description: 'Your message has been sent to the broker via email',
      });
      // WebSocket event will handle refetch automatically - no need to invalidate here
    },
    onError: (error: any) => {
      console.error('[BidDetail] Mutation error:', error);
      toast({
        title: 'Failed to send message',
        description: error.message || 'Please try again',
        variant: 'destructive',
      });
    },
  });

  // Convert broker messages to chat format
  const chatMessages = useMemo(() => {
    if (!messagesData?.messages) return [];
    
    return messagesData.messages.map((msg) => ({
      id: msg.id.toString(),
      sender: msg.direction === 'outgoing' ? ('user' as const) : ('other' as const),
      senderName: msg.direction === 'outgoing' ? 'You' : msg.fromEmail,
      text: msg.body,
      timestamp: new Date(msg.createdAt),
      attachments: msg.attachments || undefined,
    }));
  }, [messagesData]);

  const handleSendMessage = (text: string, files?: File[]) => {
    console.log('[BidDetail] handleSendMessage called:', { text, filesCount: files?.length || 0, bidId: bid.id });
    sendMessageMutation.mutate({ body: text, files });
  };

  if (isLoadingMessages) {
    return (
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size="sm" />
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <ChatBox
          recipientName={bid.offer?.brokerCompany || 'Broker'}
          recipientRole="Broker"
          brokerContactName={bid.broker?.name || undefined}
          brokerCompany={bid.broker?.company || bid.offer?.brokerCompany || undefined}
          brokerEmail={bid.broker?.email || undefined}
          messages={chatMessages}
          onSendMessage={handleSendMessage}
        />
      </CardContent>
    </Card>
  );
}

function HistoryTab({ bid }: { bid: Bid }) {
  return (
    <Card>
      <CardContent>
        <Typography level="h4" sx={{ mb: 2 }}>
          Bid History
        </Typography>
        <Stack spacing={2}>
          <Box>
            <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
              Created
            </Typography>
            <Typography level="body-md">
              {new Date(bid.createdAt).toLocaleString()}
            </Typography>
          </Box>
          
          <Divider />
          
          <Box>
            <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
              Last Updated
            </Typography>
            <Typography level="body-md">
              {new Date(bid.updatedAt).toLocaleString()}
            </Typography>
          </Box>
          
          <Divider />
          
          <Box>
            <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
              Current Status
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Chip
                color={bid.status === 'accepted' ? 'success' : bid.status === 'rejected' ? 'danger' : 'neutral'}
                variant="soft"
              >
                Bid: {bid.status}
              </Chip>
              <Chip
                color={bid.brokerStatus === 'confirmed' ? 'success' : bid.brokerStatus === 'rejected' ? 'danger' : 'warning'}
                variant="soft"
              >
                Broker: {bid.brokerStatus}
              </Chip>
              <Chip
                color={bid.driverStatus === 'accepted' ? 'success' : bid.driverStatus === 'rejected' ? 'danger' : 'warning'}
                variant="soft"
              >
                Driver: {bid.driverStatus}
              </Chip>
            </Stack>
          </Box>
          
          <Divider />
          
          {bid.orderId && (
            <Box>
              <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                Converted to Order
              </Typography>
              <Typography level="body-md">
                Order #{bid.orderId}
              </Typography>
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function BidDetail() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [expandedSections, setExpandedSections] = useState<string[]>(['details']);

  const { data: bidData, isLoading } = useQuery<{ bid: Bid }>({
    queryKey: ['/api/bids', id],
  });

  // Mark broker messages as read when opening an auto-bid detail page
  useEffect(() => {
    if (bidData?.bid?.isAutoBid && id) {
      // Call API to mark all broker messages for this bid as read for current user
      apiRequest('POST', `/api/notifications/broker-messages/read-by-bid/${id}`)
        .catch((error) => {
          console.error('Failed to mark broker messages as read:', error);
        });
    }
  }, [bidData?.bid?.isAutoBid, id]);

  // Mutation for updating bid status
  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      const result = await apiRequest('PATCH', `/api/bids/${id}/status`, { status: newStatus });
      return result.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bids', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/bids'] });
      toast({
        title: 'Success',
        description: 'Bid status updated successfully',
        variant: 'default',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update bid status',
        variant: 'destructive',
      });
    },
  });

  // Automatically calculate route distance using Google Maps API
  const { data: distanceData, isLoading: isDistanceLoading } = useQuery<{
    distanceMiles: number;
    distanceMeters: number;
    durationSeconds: number;
    durationText: string;
  }>({
    queryKey: ['/api/bids', id, 'distance'],
    enabled: !!bidData?.bid?.offer,
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!bidData?.bid) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography level="h3">Bid not found</Typography>
        <Button onClick={() => navigate('/bids')} sx={{ mt: 2 }}>
          Back to Bids
        </Button>
      </Box>
    );
  }

  const bid = bidData.bid;

  return (
    <Box sx={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2, flexShrink: 0 }}>
        <Button
          variant="plain"
          startDecorator={<ArrowBackIcon />}
          onClick={() => navigate('/bids')}
          data-testid="button-back"
        >
          Back to Bids
        </Button>
        <Box sx={{ flex: 1 }}>
          <Typography level="h3" data-testid="heading-bid-number">
            {bid.offer?.pickupCity && bid.offer?.deliveryCity 
              ? `${bid.offer.pickupCity}, ${bid.offer.pickupState} → ${bid.offer.deliveryCity}, ${bid.offer.deliveryState} - Bid #${bid.id}`
              : `Bid #${bid.id}`
            }
          </Typography>
          <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
            Created: {new Date(bid.createdAt).toLocaleString()}
          </Typography>
        </Box>
        <Dropdown>
          <MenuButton
            slots={{ root: Chip }}
            slotProps={{
              root: {
                size: 'lg',
                color: bid.status === 'accepted' ? 'success' : bid.status === 'rejected' ? 'danger' : 'warning',
                variant: 'soft',
                endDecorator: <ExpandMoreIcon />,
                sx: { cursor: 'pointer' },
              } as any,
            }}
            data-testid="button-status-menu"
          >
            {bid.status}
          </MenuButton>
          <Menu placement="bottom-end" data-testid="menu-status">
            <MenuItem
              onClick={() => updateStatusMutation.mutate('pending')}
              data-testid="menuitem-status-pending"
            >
              <ListItemDecorator>
                <PendingIcon color="warning" />
              </ListItemDecorator>
              Pending
            </MenuItem>
            <MenuItem
              onClick={() => updateStatusMutation.mutate('accepted')}
              data-testid="menuitem-status-accepted"
            >
              <ListItemDecorator>
                <CheckCircleIcon color="success" />
              </ListItemDecorator>
              Accepted
            </MenuItem>
            <MenuItem
              onClick={() => updateStatusMutation.mutate('rejected')}
              data-testid="menuitem-status-rejected"
            >
              <ListItemDecorator>
                <CancelIcon color="error" />
              </ListItemDecorator>
              Rejected
            </MenuItem>
          </Menu>
        </Dropdown>
      </Stack>

      {/* 3-Column Layout */}
      <Grid container spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        {/* Left Column - Map (1/3) */}
        <Grid xs={12} md={4} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Typography level="title-md" startDecorator={<MapIcon />} sx={{ mb: 1, flexShrink: 0 }}>
            Route Map
          </Typography>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <MapTab bid={bid} />
          </Box>
        </Grid>

        {/* Center Column - Details (1/3) */}
        <Grid xs={12} md={4} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <AccordionGroup sx={{ maxWidth: '100%', flex: 1, overflow: 'auto' }}>
            <Accordion 
              expanded={expandedSections.includes('details')}
              onChange={(_, expanded) => {
                setExpandedSections(prev => 
                  expanded ? [...prev, 'details'] : prev.filter(s => s !== 'details')
                );
              }}
            >
              <AccordionSummary>
                <Typography startDecorator={<InfoIcon />}>Details</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <DetailsTab bid={bid} distanceData={distanceData} isDistanceLoading={isDistanceLoading} />
              </AccordionDetails>
            </Accordion>

            <Accordion 
              expanded={expandedSections.includes('documents')}
              onChange={(_, expanded) => {
                setExpandedSections(prev => 
                  expanded ? [...prev, 'documents'] : prev.filter(s => s !== 'documents')
                );
              }}
            >
              <AccordionSummary>
                <Typography startDecorator={<DescriptionIcon />}>Documents</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <DocumentsTab bid={bid} />
              </AccordionDetails>
            </Accordion>

            <Accordion 
              expanded={expandedSections.includes('history')}
              onChange={(_, expanded) => {
                setExpandedSections(prev => 
                  expanded ? [...prev, 'history'] : prev.filter(s => s !== 'history')
                );
              }}
            >
              <AccordionSummary>
                <Typography startDecorator={<HistoryIcon />}>History</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <HistoryTab bid={bid} />
              </AccordionDetails>
            </Accordion>
          </AccordionGroup>
        </Grid>

        {/* Right Column - Messages (1/3) */}
        <Grid xs={12} md={4} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Typography level="title-md" startDecorator={<ChatIcon />} sx={{ mb: 1, flexShrink: 0 }}>
            Message to Broker
          </Typography>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <MessagesTab bid={bid} />
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}
