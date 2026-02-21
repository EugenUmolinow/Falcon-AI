import { useState, useEffect } from "react";
import {
  Modal,
  ModalDialog,
  DialogTitle,
  DialogContent,
  Stack,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Select,
  Option,
  Button,
  FormHelperText,
} from "@mui/joy";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { APIProvider } from '@vis.gl/react-google-maps';
import SimpleAddressInput from '@/components/common/SimpleAddressInput';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

interface Broker {
  id: number;
  name: string;
  email: string;
  phone?: string;
  company?: string;
}


interface CreateOfferModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateOfferModal({ open, onClose }: CreateOfferModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    pickupAddress: "",
    pickupCity: "",
    pickupState: "",
    pickupLat: null as number | null,
    pickupLng: null as number | null,
    deliveryAddress: "",
    deliveryCity: "",
    deliveryState: "",
    deliveryLat: null as number | null,
    deliveryLng: null as number | null,
    pickupDate: "",
    deliveryDate: "",
    brokerId: "",
    brokerName: "",
    brokerEmail: "",
    brokerPhone: "",
    brokerCompany: "",
    vehicleRequired: "",
    cargoWeight: "",
    cargoDimensions: "",
    palletCount: "",
    cargoDescription: "",
  });

  const { data: favoriteBrokers, isLoading: loadingBrokers } = useQuery<Broker[]>({
    queryKey: ["/api/favorite-brokers"],
    enabled: open,
  });

  const { data: brokersData } = useQuery<{ brokers: Broker[] }>({
    queryKey: ["/api/brokers"],
    enabled: open,
  });

  const allBrokers = brokersData?.brokers || [];

  const handleBrokerChange = (_: any, value: string | null) => {
    if (!value) {
      setFormData({
        ...formData,
        brokerId: "",
        brokerName: "",
        brokerEmail: "",
        brokerPhone: "",
        brokerCompany: "",
      });
      return;
    }

    if (value === "new") {
      setFormData({
        ...formData,
        brokerId: "",
        brokerName: "",
        brokerEmail: "",
        brokerPhone: "",
        brokerCompany: "",
      });
      return;
    }

    const broker = allBrokers.find((b) => b.id === Number(value));
    if (!broker) {
      return;
    }

    setFormData({
      ...formData,
      brokerId: String(broker.id),
      brokerName: broker.name ?? "",
      brokerEmail: broker.email ?? "",
      brokerPhone: broker.phone ?? "",
      brokerCompany: broker.company ?? "",
    });
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: "" });
    }
  };

  const handlePickupAddressSelect = (data: {
    address: string;
    city: string | null;
    state: string | null;
    lat: number | null;
    lng: number | null;
  }) => {
    setFormData({
      ...formData,
      pickupAddress: data.address,
      pickupCity: data.city || "",
      pickupState: data.state || "",
      pickupLat: data.lat,
      pickupLng: data.lng,
    });
    if (errors.pickupAddress) {
      setErrors({ ...errors, pickupAddress: "" });
    }
  };

  const handleDeliveryAddressSelect = (data: {
    address: string;
    city: string | null;
    state: string | null;
    lat: number | null;
    lng: number | null;
  }) => {
    setFormData({
      ...formData,
      deliveryAddress: data.address,
      deliveryCity: data.city || "",
      deliveryState: data.state || "",
      deliveryLat: data.lat,
      deliveryLng: data.lng,
    });
    if (errors.deliveryAddress) {
      setErrors({ ...errors, deliveryAddress: "" });
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.pickupAddress.trim()) {
      newErrors.pickupAddress = "Pickup address is required";
    } else if (formData.pickupLat === null || formData.pickupLng === null) {
      newErrors.pickupAddress = "Please select a valid address from the dropdown";
    }
    if (!formData.deliveryAddress.trim()) {
      newErrors.deliveryAddress = "Delivery address is required";
    } else if (formData.deliveryLat === null || formData.deliveryLng === null) {
      newErrors.deliveryAddress = "Please select a valid address from the dropdown";
    }
    if (!formData.pickupDate) {
      newErrors.pickupDate = "Pickup date is required";
    }
    if (!formData.deliveryDate) {
      newErrors.deliveryDate = "Delivery date is required";
    }
    if (!formData.vehicleRequired) {
      newErrors.vehicleRequired = "Vehicle type is required";
    }
    if (!formData.brokerId && !formData.brokerEmail.trim()) {
      newErrors.brokerEmail = "Either select a broker or provide broker email";
    }
    if (formData.brokerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.brokerEmail)) {
      newErrors.brokerEmail = "Invalid email format";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    console.log('[CreateOfferModal] Submit clicked');
    console.log('[CreateOfferModal] Form data:', formData);
    
    if (!validateForm()) {
      console.log('[CreateOfferModal] Validation failed, errors:', errors);
      return;
    }

    console.log('[CreateOfferModal] Validation passed, submitting...');
    setIsSubmitting(true);

    try {
      const payload: any = {
        pickupAddress: formData.pickupAddress,
        pickupCity: formData.pickupCity,
        pickupState: formData.pickupState,
        pickupLat: formData.pickupLat,
        pickupLng: formData.pickupLng,
        deliveryAddress: formData.deliveryAddress,
        deliveryCity: formData.deliveryCity,
        deliveryState: formData.deliveryState,
        deliveryLat: formData.deliveryLat,
        deliveryLng: formData.deliveryLng,
        pickupDate: formData.pickupDate,
        deliveryDate: formData.deliveryDate,
        vehicleRequired: formData.vehicleRequired,
      };

      if (formData.brokerId) {
        payload.brokerId = Number(formData.brokerId);
      } else {
        payload.brokerEmail = formData.brokerEmail;
        if (formData.brokerName) payload.brokerName = formData.brokerName;
        if (formData.brokerPhone) payload.brokerPhone = formData.brokerPhone;
        if (formData.brokerCompany) payload.brokerCompany = formData.brokerCompany;
      }

      if (formData.cargoWeight) payload.cargoWeight = Number(formData.cargoWeight);
      if (formData.cargoDimensions) payload.cargoDimensions = formData.cargoDimensions;
      if (formData.palletCount) payload.palletCount = Number(formData.palletCount);
      if (formData.cargoDescription) payload.cargoDescription = formData.cargoDescription;

      console.log('[CreateOfferModal] Sending payload:', payload);
      
      const response = await apiRequest("POST", "/api/offers", payload);
      
      console.log('[CreateOfferModal] Response received:', response);

      await queryClient.invalidateQueries({ queryKey: ["/api/offers"] });

      toast({
        title: "Success",
        description: "Offer created successfully",
      });

      onClose();
      setFormData({
        pickupAddress: "",
        pickupCity: "",
        pickupState: "",
        pickupLat: null,
        pickupLng: null,
        deliveryAddress: "",
        deliveryCity: "",
        deliveryState: "",
        deliveryLat: null,
        deliveryLng: null,
        pickupDate: "",
        deliveryDate: "",
        brokerId: "",
        brokerName: "",
        brokerEmail: "",
        brokerPhone: "",
        brokerCompany: "",
        vehicleRequired: "",
        cargoWeight: "",
        cargoDimensions: "",
        palletCount: "",
        cargoDescription: "",
      });
    } catch (error: any) {
      console.error('[CreateOfferModal] Error occurred:', error);
      console.error('[CreateOfferModal] Error message:', error.message);
      console.error('[CreateOfferModal] Error stack:', error.stack);
      toast({
        title: "Error",
        description: error.message || "Failed to create offer",
        variant: "destructive",
      });
    } finally {
      console.log('[CreateOfferModal] Finally block reached');
      setIsSubmitting(false);
    }
  };

  const vehicleTypes = [
    "CARGO VAN",
    "SPRINTER",
    "SMALL STRAIGHT",
    "LARGE STRAIGHT",
    "TRACTOR",
  ];

  const favoriteBrokersList = favoriteBrokers || [];

  return (
    <Modal open={open} onClose={onClose}>
      <ModalDialog sx={{ minWidth: 600, maxWidth: 800 }}>
        <DialogTitle>Create New Offer</DialogTitle>
        <DialogContent>
          <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
            <form
              onSubmit={(e) => {
                console.log('[CreateOfferModal] Form submit event triggered');
                e.preventDefault();
                handleSubmit();
              }}
            >
              <Stack spacing={2}>
                <Stack direction="row" spacing={2}>
                  <FormControl error={!!errors.pickupAddress} sx={{ flex: 1 }}>
                    <SimpleAddressInput
                      label="Pickup Address *"
                      value={formData.pickupAddress}
                      onAddressSelect={handlePickupAddressSelect}
                      placeholder="Start typing address..."
                      required
                    />
                    {errors.pickupAddress && (
                      <FormHelperText>{errors.pickupAddress}</FormHelperText>
                    )}
                  </FormControl>

                  <FormControl error={!!errors.deliveryAddress} sx={{ flex: 1 }}>
                    <SimpleAddressInput
                      label="Delivery Address *"
                      value={formData.deliveryAddress}
                      onAddressSelect={handleDeliveryAddressSelect}
                      placeholder="Start typing address..."
                      required
                    />
                    {errors.deliveryAddress && (
                      <FormHelperText>{errors.deliveryAddress}</FormHelperText>
                    )}
                  </FormControl>
                </Stack>

              <Stack direction="row" spacing={2}>
                <FormControl error={!!errors.pickupDate} sx={{ flex: 1 }}>
                  <FormLabel>Pickup Date *</FormLabel>
                  <Input
                    data-testid="input-pickup-date"
                    type="date"
                    value={formData.pickupDate}
                    onChange={(e) => handleInputChange("pickupDate", e.target.value)}
                  />
                  {errors.pickupDate && (
                    <FormHelperText>{errors.pickupDate}</FormHelperText>
                  )}
                </FormControl>

                <FormControl error={!!errors.deliveryDate} sx={{ flex: 1 }}>
                  <FormLabel>Delivery Date *</FormLabel>
                  <Input
                    data-testid="input-delivery-date"
                    type="date"
                    value={formData.deliveryDate}
                    onChange={(e) => handleInputChange("deliveryDate", e.target.value)}
                  />
                  {errors.deliveryDate && (
                    <FormHelperText>{errors.deliveryDate}</FormHelperText>
                  )}
                </FormControl>
              </Stack>

              <FormControl error={!!errors.brokerId}>
                <FormLabel>Broker *</FormLabel>
                <Select
                  data-testid="select-broker"
                  value={formData.brokerId || null}
                  onChange={handleBrokerChange}
                  placeholder="Select broker or create new"
                >
                  {loadingBrokers ? (
                    <Option value="">Loading...</Option>
                  ) : (
                    <>
                      {favoriteBrokersList.length > 0 && (
                        <>
                          <Option disabled value="">--- Favorite Brokers ---</Option>
                          {favoriteBrokersList.map((broker) => (
                            <Option key={broker.id} value={String(broker.id)}>
                              {broker.name} ({broker.email})
                            </Option>
                          ))}
                        </>
                      )}
                      {allBrokers && allBrokers.length > 0 && (
                        <>
                          <Option disabled value="">--- All Brokers ---</Option>
                          {allBrokers
                            .filter(
                              (b) => !favoriteBrokersList.some((fb) => fb.id === b.id)
                            )
                            .map((broker) => (
                              <Option key={broker.id} value={String(broker.id)}>
                                {broker.name} ({broker.email})
                              </Option>
                            ))}
                        </>
                      )}
                      <Option value="new">--- Create New Broker ---</Option>
                    </>
                  )}
                </Select>
                {errors.brokerId && <FormHelperText>{errors.brokerId}</FormHelperText>}
              </FormControl>

              {!formData.brokerId && (
                <>
                  <FormControl>
                    <FormLabel>Broker Name</FormLabel>
                    <Input
                      data-testid="input-broker-name"
                      value={formData.brokerName}
                      onChange={(e) => handleInputChange("brokerName", e.target.value)}
                      placeholder="Enter broker name"
                    />
                  </FormControl>

                  <Stack direction="row" spacing={2}>
                    <FormControl error={!!errors.brokerEmail} sx={{ flex: 1 }}>
                      <FormLabel>Broker Email *</FormLabel>
                      <Input
                        data-testid="input-broker-email"
                        type="email"
                        value={formData.brokerEmail}
                        onChange={(e) => handleInputChange("brokerEmail", e.target.value)}
                        placeholder="broker@company.com"
                      />
                      {errors.brokerEmail && (
                        <FormHelperText>{errors.brokerEmail}</FormHelperText>
                      )}
                    </FormControl>

                    <FormControl sx={{ flex: 1 }}>
                      <FormLabel>Broker Phone</FormLabel>
                      <Input
                        data-testid="input-broker-phone"
                        value={formData.brokerPhone}
                        onChange={(e) => handleInputChange("brokerPhone", e.target.value)}
                        placeholder="(555) 123-4567"
                      />
                    </FormControl>
                  </Stack>

                  <FormControl>
                    <FormLabel>Broker Company</FormLabel>
                    <Input
                      data-testid="input-broker-company"
                      value={formData.brokerCompany}
                      onChange={(e) => handleInputChange("brokerCompany", e.target.value)}
                      placeholder="Company name"
                    />
                  </FormControl>
                </>
              )}

              <FormControl error={!!errors.vehicleRequired}>
                <FormLabel>Vehicle Type *</FormLabel>
                <Select
                  data-testid="select-vehicle-type"
                  value={formData.vehicleRequired || null}
                  onChange={(_, value) => handleInputChange("vehicleRequired", value || "")}
                  placeholder="Select vehicle type"
                >
                  {vehicleTypes.map((type) => (
                    <Option key={type} value={type}>
                      {type}
                    </Option>
                  ))}
                </Select>
                {errors.vehicleRequired && (
                  <FormHelperText>{errors.vehicleRequired}</FormHelperText>
                )}
              </FormControl>

              <Stack direction="row" spacing={2}>
                <FormControl sx={{ flex: 1 }}>
                  <FormLabel>Weight (lbs)</FormLabel>
                  <Input
                    data-testid="input-cargo-weight"
                    type="number"
                    value={formData.cargoWeight}
                    onChange={(e) => handleInputChange("cargoWeight", e.target.value)}
                    placeholder="10000"
                  />
                </FormControl>

                <FormControl sx={{ flex: 1 }}>
                  <FormLabel>Dimensions</FormLabel>
                  <Input
                    data-testid="input-cargo-dimensions"
                    value={formData.cargoDimensions}
                    onChange={(e) => handleInputChange("cargoDimensions", e.target.value)}
                    placeholder="48x40x60"
                  />
                </FormControl>

                <FormControl sx={{ flex: 1 }}>
                  <FormLabel>Pallet Count</FormLabel>
                  <Input
                    data-testid="input-pallet-count"
                    type="number"
                    value={formData.palletCount}
                    onChange={(e) => handleInputChange("palletCount", e.target.value)}
                    placeholder="24"
                  />
                </FormControl>
              </Stack>

              <FormControl>
                <FormLabel>Cargo Description</FormLabel>
                <Textarea
                  data-testid="input-cargo-description"
                  value={formData.cargoDescription}
                  onChange={(e) => handleInputChange("cargoDescription", e.target.value)}
                  placeholder="Describe the cargo details..."
                  minRows={3}
                />
              </FormControl>

              <Stack direction="row" spacing={2} justifyContent="flex-end">
                <Button
                  data-testid="button-cancel"
                  variant="outlined"
                  onClick={onClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  data-testid="button-create-offer"
                  type="submit"
                  loading={isSubmitting}
                >
                  Create Offer
                </Button>
              </Stack>
            </Stack>
          </form>
          </APIProvider>
        </DialogContent>
      </ModalDialog>
    </Modal>
  );
}
