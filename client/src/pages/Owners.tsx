import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Box,
  Typography,
  Stack,
  Table,
  Chip,
  IconButton,
  Tooltip,
  Sheet,
  Input,
  Button,
  Modal,
  ModalDialog,
  ModalClose,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  FormLabel,
  Grid,
} from '@mui/joy';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import SearchIcon from '@mui/icons-material/Search';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded';
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import WarningRoundedIcon from '@mui/icons-material/WarningRounded';
import { Owner } from '@shared/schema';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import MainCard from '@/components/common/MainCard';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface OwnerFormData {
  companyName: string;
  firstName: string;
  lastName: string;
  email: string;
  phones: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  taxpayerId: string;
}

const initialFormData: OwnerFormData = {
  companyName: '',
  firstName: '',
  lastName: '',
  email: '',
  phones: '',
  address: '',
  city: '',
  state: '',
  zip: '',
  taxpayerId: '',
};

export default function Owners() {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [ownerToDelete, setOwnerToDelete] = useState<Owner | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [formData, setFormData] = useState<OwnerFormData>(initialFormData);
  const { toast } = useToast();
  
  const pageSize = 20;

  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  const { data: ownersData, isLoading, error } = useQuery<{ owners: Owner[] }>({
    queryKey: ['/api/owners'],
  });

  const allOwners = ownersData?.owners || [];

  const filteredOwners = useMemo(() => {
    const trimmedQuery = searchQuery.trim();
    
    if (trimmedQuery.length < 2) {
      return allOwners;
    }
    
    const query = trimmedQuery.toLowerCase();
    return allOwners.filter(owner => 
      owner.companyName?.toLowerCase().includes(query) ||
      owner.firstName?.toLowerCase().includes(query) ||
      owner.lastName?.toLowerCase().includes(query) ||
      owner.email?.toLowerCase().includes(query) ||
      owner.city?.toLowerCase().includes(query)
    );
  }, [allOwners, searchQuery]);

  const paginatedOwners = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return filteredOwners.slice(start, end);
  }, [filteredOwners, page, pageSize]);

  const totalPages = Math.ceil(filteredOwners.length / pageSize);

  const hasActiveFilters = searchQuery.trim().length >= 2;

  const handleClearFilters = () => {
    setSearchQuery('');
    setPage(1);
  };

  const createMutation = useMutation({
    mutationFn: async (data: OwnerFormData) => {
      const payload = {
        ...data,
        phones: data.phones ? JSON.stringify(data.phones.split(',').map(p => p.trim()).filter(Boolean)) : null,
      };
      const res = await apiRequest('POST', '/api/owners', payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/owners'] });
      toast({
        title: 'Owner created',
        description: 'Owner has been successfully created',
      });
      setEditModalOpen(false);
      setFormData(initialFormData);
    },
    onError: (error: any) => {
      toast({
        title: 'Error creating owner',
        description: error.message || 'Failed to create owner',
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: OwnerFormData }) => {
      const payload = {
        ...data,
        phones: data.phones ? JSON.stringify(data.phones.split(',').map(p => p.trim()).filter(Boolean)) : null,
      };
      const res = await apiRequest('PUT', `/api/owners/${id}`, payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/owners'] });
      toast({
        title: 'Owner updated',
        description: 'Owner has been successfully updated',
      });
      setEditModalOpen(false);
      setEditingOwner(null);
      setFormData(initialFormData);
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating owner',
        description: error.message || 'Failed to update owner',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (ownerId: number) => {
      await apiRequest('DELETE', `/api/owners/${ownerId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/owners'] });
      toast({
        title: 'Owner deleted',
        description: 'Owner has been successfully deleted',
      });
      setDeleteModalOpen(false);
      setOwnerToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error deleting owner',
        description: error.message || 'Failed to delete owner',
        variant: 'destructive',
      });
    },
  });

  const handleAddClick = () => {
    setEditingOwner(null);
    setFormData(initialFormData);
    setEditModalOpen(true);
  };

  const handleEditClick = (owner: Owner) => {
    if (owner.source === 'crm2') {
      toast({
        title: 'Cannot edit',
        description: 'This owner is managed by HR Platform and cannot be edited here',
        variant: 'destructive',
      });
      return;
    }
    setEditingOwner(owner);
    const phones = owner.phones ? JSON.parse(owner.phones).join(', ') : '';
    setFormData({
      companyName: owner.companyName || '',
      firstName: owner.firstName || '',
      lastName: owner.lastName || '',
      email: owner.email || '',
      phones,
      address: owner.address || '',
      city: owner.city || '',
      state: owner.state || '',
      zip: owner.zip || '',
      taxpayerId: owner.taxpayerId || '',
    });
    setEditModalOpen(true);
  };

  const handleDeleteClick = (owner: Owner) => {
    if (owner.source === 'crm2') {
      toast({
        title: 'Cannot delete',
        description: 'This owner is managed by HR Platform and cannot be deleted here',
        variant: 'destructive',
      });
      return;
    }
    setOwnerToDelete(owner);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (ownerToDelete) {
      deleteMutation.mutate(ownerToDelete.id);
    }
  };

  const handleCancelDelete = () => {
    setDeleteModalOpen(false);
    setOwnerToDelete(null);
  };

  const handleSaveOwner = () => {
    if (!formData.companyName.trim()) {
      toast({
        title: 'Validation error',
        description: 'Company name is required',
        variant: 'destructive',
      });
      return;
    }
    if (!formData.firstName.trim()) {
      toast({
        title: 'Validation error',
        description: 'First name is required',
        variant: 'destructive',
      });
      return;
    }

    if (editingOwner) {
      updateMutation.mutate({ id: editingOwner.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const parsePhones = (phonesJson: string | null): string => {
    if (!phonesJson) return '—';
    try {
      const phones = JSON.parse(phonesJson);
      return Array.isArray(phones) && phones.length > 0 ? phones.join(', ') : '—';
    } catch {
      return '—';
    }
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <PersonRoundedIcon sx={{ fontSize: 32, color: 'primary.500' }} />
          <Typography level="h2" data-testid="page-title">
            Owners Management
          </Typography>
        </Stack>
        <Button
          data-testid="button-add-owner"
          startDecorator={<AddRoundedIcon />}
          onClick={handleAddClick}
        >
          Add Owner
        </Button>
      </Stack>

      <MainCard border boxShadow>
        <Stack spacing={2} sx={{ mb: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Input
              data-testid="input-search"
              placeholder="Search by company, name, email, or city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startDecorator={<SearchIcon />}
              sx={{ flex: 1 }}
              endDecorator={
                searchQuery && (
                  <IconButton
                    data-testid="button-clear-search"
                    size="sm"
                    variant="plain"
                    onClick={() => setSearchQuery('')}
                  >
                    <CloseRoundedIcon />
                  </IconButton>
                )
              }
            />
          </Stack>

          {hasActiveFilters && (
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography level="body-sm" data-testid="text-results-count">
                {filteredOwners.length} {filteredOwners.length === 1 ? 'result' : 'results'}
              </Typography>
              <Button
                data-testid="button-clear-filters"
                variant="plain"
                size="sm"
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
            </Stack>
          )}
        </Stack>

        {isLoading ? (
          <Box data-testid="loading-owners">
            <LoadingSpinner variant="skeleton" />
          </Box>
        ) : error ? (
          <Box sx={{ textAlign: 'center', py: 4 }} data-testid="error-owners">
            <Typography level="body-sm" sx={{ color: 'danger.500' }}>
              Failed to load owners. Please try again.
            </Typography>
          </Box>
        ) : allOwners.length === 0 && !hasActiveFilters ? (
          <Box sx={{ textAlign: 'center', py: 6 }} data-testid="empty-owners">
            <Typography level="body-md" sx={{ color: 'text.secondary', mb: 2 }}>
              No owners found
            </Typography>
            <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
              Add your first owner to get started
            </Typography>
          </Box>
        ) : filteredOwners.length === 0 && hasActiveFilters ? (
          <Box sx={{ textAlign: 'center', py: 6 }} data-testid="no-results">
            <Typography level="body-md" sx={{ color: 'text.secondary', mb: 2 }}>
              No owners match your search
            </Typography>
            <Button
              variant="plain"
              size="sm"
              onClick={handleClearFilters}
            >
              Clear Filters
            </Button>
          </Box>
        ) : (
          <>
            <Sheet
              variant="outlined"
              sx={{
                borderRadius: 'sm',
                overflow: 'auto',
              }}
            >
              <Table
                data-testid="table-owners"
                stickyHeader
                hoverRow
                sx={{
                  '& thead th': {
                    backgroundColor: 'background.surface',
                    fontWeight: 600,
                  },
                }}
              >
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>ID</th>
                    <th style={{ width: 200 }}>Company</th>
                    <th style={{ width: 160 }}>Name</th>
                    <th style={{ width: 200 }}>Email</th>
                    <th style={{ width: 150 }}>Phone</th>
                    <th style={{ width: 150 }}>City, State</th>
                    <th style={{ width: 80 }}>Source</th>
                    <th style={{ width: 80, textAlign: 'center' }}>Vehicles</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedOwners.map((owner) => (
                    <tr key={owner.id} data-testid={`row-owner-${owner.id}`}>
                      <td data-testid={`text-owner-id-${owner.id}`}>
                        {owner.id}
                      </td>
                      <td data-testid={`text-owner-company-${owner.id}`}>
                        <Typography level="body-sm" fontWeight="lg">
                          {owner.companyName || '—'}
                        </Typography>
                      </td>
                      <td data-testid={`text-owner-name-${owner.id}`}>
                        <Typography level="body-sm">
                          {owner.firstName} {owner.lastName || ''}
                        </Typography>
                      </td>
                      <td data-testid={`text-owner-email-${owner.id}`}>
                        <Typography level="body-sm">
                          {owner.email || '—'}
                        </Typography>
                      </td>
                      <td data-testid={`text-owner-phone-${owner.id}`}>
                        <Typography level="body-sm">
                          {parsePhones(owner.phones)}
                        </Typography>
                      </td>
                      <td data-testid={`text-owner-location-${owner.id}`}>
                        <Typography level="body-sm">
                          {owner.city && owner.state ? `${owner.city}, ${owner.state}` : owner.city || owner.state || '—'}
                        </Typography>
                      </td>
                      <td data-testid={`text-owner-source-${owner.id}`}>
                        {owner.source === 'crm2' ? (
                          <Tooltip title="Managed by HR Platform">
                            <Chip
                              size="sm"
                              variant="soft"
                              color="primary"
                              startDecorator={<BusinessRoundedIcon sx={{ fontSize: 14 }} />}
                            >
                              HR
                            </Chip>
                          </Tooltip>
                        ) : (
                          <Chip size="sm" variant="soft" color="neutral">
                            Manual
                          </Chip>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }} data-testid={`text-owner-vehicles-${owner.id}`}>
                        {(owner as any).vehicleCount > 0 ? (
                          <Chip
                            size="sm"
                            variant="soft"
                            color="success"
                          >
                            {(owner as any).vehicleCount}
                          </Chip>
                        ) : (
                          <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                            0
                          </Typography>
                        )}
                      </td>
                      <td>
                        <Stack direction="row" spacing={0.5} justifyContent="center">
                          <Tooltip title={owner.source === 'crm2' ? 'Managed by HR Platform' : 'Edit'}>
                            <span>
                              <IconButton
                                data-testid={`button-edit-owner-${owner.id}`}
                                size="sm"
                                variant="plain"
                                color="neutral"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditClick(owner);
                                }}
                                disabled={owner.source === 'crm2'}
                              >
                                <EditRoundedIcon />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title={owner.source === 'crm2' ? 'Managed by HR Platform' : 'Delete'}>
                            <span>
                              <IconButton
                                data-testid={`button-delete-owner-${owner.id}`}
                                size="sm"
                                variant="plain"
                                color="danger"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteClick(owner);
                                }}
                                disabled={owner.source === 'crm2'}
                              >
                                <DeleteRoundedIcon />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Sheet>

            {totalPages > 1 && (
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mt: 2 }}
              >
                <Typography level="body-sm" data-testid="text-pagination-info">
                  Page {page} of {totalPages} ({filteredOwners.length} total)
                </Typography>
                <Stack direction="row" spacing={1}>
                  <IconButton
                    data-testid="button-prev-page"
                    size="sm"
                    variant="outlined"
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                  >
                    <KeyboardArrowLeftRoundedIcon />
                  </IconButton>
                  <IconButton
                    data-testid="button-next-page"
                    size="sm"
                    variant="outlined"
                    disabled={page === totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  >
                    <KeyboardArrowRightRoundedIcon />
                  </IconButton>
                </Stack>
              </Stack>
            )}
          </>
        )}
      </MainCard>

      <Modal open={deleteModalOpen} onClose={handleCancelDelete}>
        <ModalDialog variant="outlined" role="alertdialog">
          <DialogTitle>
            <WarningRoundedIcon sx={{ color: 'warning.500' }} />
            Delete Owner
          </DialogTitle>
          <DialogContent>
            Are you sure you want to delete owner "{ownerToDelete?.companyName}"?
            This action cannot be undone.
          </DialogContent>
          <DialogActions>
            <Button
              variant="solid"
              color="danger"
              onClick={handleConfirmDelete}
              loading={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              Delete
            </Button>
            <Button
              variant="plain"
              color="neutral"
              onClick={handleCancelDelete}
              data-testid="button-cancel-delete"
            >
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      <Modal open={editModalOpen} onClose={() => setEditModalOpen(false)}>
        <ModalDialog sx={{ maxWidth: 600, overflow: 'auto' }}>
          <ModalClose />
          <DialogTitle>
            {editingOwner ? 'Edit Owner' : 'Add New Owner'}
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid xs={12}>
                <FormControl required>
                  <FormLabel>Company Name</FormLabel>
                  <Input
                    data-testid="input-company-name"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    placeholder="Enter company name"
                  />
                </FormControl>
              </Grid>
              <Grid xs={12} sm={6}>
                <FormControl required>
                  <FormLabel>First Name</FormLabel>
                  <Input
                    data-testid="input-first-name"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="Enter first name"
                  />
                </FormControl>
              </Grid>
              <Grid xs={12} sm={6}>
                <FormControl>
                  <FormLabel>Last Name</FormLabel>
                  <Input
                    data-testid="input-last-name"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Enter last name"
                  />
                </FormControl>
              </Grid>
              <Grid xs={12} sm={6}>
                <FormControl>
                  <FormLabel>Email</FormLabel>
                  <Input
                    data-testid="input-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com"
                  />
                </FormControl>
              </Grid>
              <Grid xs={12} sm={6}>
                <FormControl>
                  <FormLabel>Phone(s)</FormLabel>
                  <Input
                    data-testid="input-phones"
                    value={formData.phones}
                    onChange={(e) => setFormData({ ...formData, phones: e.target.value })}
                    placeholder="Comma-separated phones"
                  />
                </FormControl>
              </Grid>
              <Grid xs={12}>
                <FormControl>
                  <FormLabel>Address</FormLabel>
                  <Input
                    data-testid="input-address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Street address"
                  />
                </FormControl>
              </Grid>
              <Grid xs={12} sm={5}>
                <FormControl>
                  <FormLabel>City</FormLabel>
                  <Input
                    data-testid="input-city"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="City"
                  />
                </FormControl>
              </Grid>
              <Grid xs={6} sm={3}>
                <FormControl>
                  <FormLabel>State</FormLabel>
                  <Input
                    data-testid="input-state"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value.toUpperCase().slice(0, 2) })}
                    placeholder="ST"
                  />
                </FormControl>
              </Grid>
              <Grid xs={6} sm={4}>
                <FormControl>
                  <FormLabel>ZIP</FormLabel>
                  <Input
                    data-testid="input-zip"
                    value={formData.zip}
                    onChange={(e) => setFormData({ ...formData, zip: e.target.value })}
                    placeholder="12345"
                  />
                </FormControl>
              </Grid>
              <Grid xs={12}>
                <FormControl>
                  <FormLabel>Taxpayer ID (EIN)</FormLabel>
                  <Input
                    data-testid="input-taxpayer-id"
                    value={formData.taxpayerId}
                    onChange={(e) => setFormData({ ...formData, taxpayerId: e.target.value })}
                    placeholder="XX-XXXXXXX"
                  />
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button
              data-testid="button-save-owner"
              onClick={handleSaveOwner}
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {editingOwner ? 'Update' : 'Create'}
            </Button>
            <Button
              variant="plain"
              color="neutral"
              onClick={() => setEditModalOpen(false)}
              data-testid="button-cancel-edit"
            >
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </Box>
  );
}
