export interface Offer {
  id: string;
  broker: string;
  route: string;
  cargo: string;
  cargoType: CargoType;
  status: OfferStatus;
  createdAt: string;
  price?: number;
  weight?: number;
}

export type OfferStatus = 'open' | 'bidding' | 'awarded' | 'rejected';
export type CargoType = 'general' | 'refrigerated' | 'hazmat' | 'oversized' | 'fragile';

export interface Bid {
  id: string;
  offerId: string;
  carrierName: string;
  proposedPrice: number;
  estimatedDelivery: string;
  notes?: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface OfferFilters {
  status?: OfferStatus;
  cargoType?: CargoType;
  dateFrom?: string;
  dateTo?: string;
  searchTerm?: string;
}
