import { Request, Response, NextFunction } from 'express';

/**
 * License types for modular access control
 * - admin: Full system access (расширенный диспетчер)
 * - dispatcher: Load Board, Bids, Drivers, Vehicles, Dashboard (обычный диспетчер)
 * - tracker: Orders only - read and document management (обычный трекер)
 * - tracker_full: Orders with full edit permissions (расширенный трекер)
 * - accountant: Orders, Documents, Payments (бухгалтер)
 * - full: Legacy - equivalent to admin
 */
export type LicenseType = 'admin' | 'dispatcher' | 'tracker' | 'tracker_full' | 'accountant' | 'full';

/**
 * Check if user has required license
 */
export function requireLicense(requiredLicense: LicenseType | LicenseType[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!(req as any).isAuthenticated || !(req as any).isAuthenticated()) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const user = req.user as any;
    const userLicense = user.licenseType || 'dispatcher'; // Default to dispatcher for backward compatibility

    // 'admin' and 'full' licenses grant access to everything
    if (userLicense === 'admin' || userLicense === 'full') {
      return next();
    }

    // Check if user has required license
    const licenses = Array.isArray(requiredLicense) ? requiredLicense : [requiredLicense];
    
    if (licenses.includes(userLicense as LicenseType)) {
      return next();
    }

    return res.status(403).json({ 
      message: 'Access denied. Required license: ' + (Array.isArray(requiredLicense) ? requiredLicense.join(' or ') : requiredLicense),
      userLicense,
      requiredLicense,
    });
  };
}

/**
 * Get user's accessible modules based on license
 */
export function getUserModules(licenseType?: string): string[] {
  switch (licenseType) {
    case 'admin':
    case 'full':
      return ['offers', 'orders', 'carriers', 'dashboard', 'tracking', 'drivers', 'vehicles', 'bids', 'settings', 'payments'];
    case 'dispatcher':
      return ['offers', 'bids', 'drivers', 'vehicles', 'dashboard'];
    case 'tracker':
      return ['orders'];
    case 'tracker_full':
      return ['orders'];
    case 'accountant':
      return ['orders', 'payments', 'reports'];
    default:
      return ['offers', 'orders', 'carriers', 'dashboard']; // Default for backward compatibility
  }
}

/**
 * Check if user can view financial information (rates, margins, costs)
 */
export function canViewFinancials(licenseType?: string): boolean {
  return licenseType === 'admin' || 
         licenseType === 'full' || 
         licenseType === 'dispatcher' || 
         licenseType === 'accountant';
}

/**
 * Check if user can edit orders
 */
export function canEditOrders(licenseType?: string): boolean {
  return licenseType === 'admin' || 
         licenseType === 'full' || 
         licenseType === 'tracker_full';
}

/**
 * Check if user can approve/reject documents
 */
export function canManageDocuments(licenseType?: string): boolean {
  return licenseType === 'admin' || 
         licenseType === 'full' || 
         licenseType === 'dispatcher' ||
         licenseType === 'tracker' ||
         licenseType === 'tracker_full';
}

/**
 * Check if user can manage payments
 */
export function canManagePayments(licenseType?: string): boolean {
  return licenseType === 'admin' || 
         licenseType === 'full' || 
         licenseType === 'accountant';
}
