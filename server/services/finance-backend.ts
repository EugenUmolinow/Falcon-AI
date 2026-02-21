import axios from 'axios';
import { db } from '../db';
import { accountingRecords } from '@shared/schema';
import { eq } from 'drizzle-orm';

const FINANCE_API_URL = 'https://lolbackend.falcontmc.ai';

interface FinanceCreatePayload {
  status: number;
  syl_number: string;
  r_number: number;
  reg_date: string;
  net_suite: string;
  load_count: number;
  comment: string;
  dispatcher_percentage: number;
  is_factoring: boolean;
  quick_pay: boolean;
  direct_payment: boolean;
  unit: string;
  driver: string;
  owner_operator_business_name: string;
  brokerage: string;
  from_address: string;
  from_state: string;
  from_date: string;
  to_address: string;
  to_state: string;
  to_date: string;
  miles: number;
  gross: number;
  driver_cost: number;
  week: string;
  driver_is_payed: boolean;
  dispatcher: number;
}

interface FinanceCreateResponse {
  id: number;
  humanize_ls_number: string;
}

export class FinanceBackendService {
  private token: string;

  constructor() {
    this.token = process.env.LOL_BACKEND_TOKEN || '';
  }

  async syncRecord(recordId: number): Promise<{ success: boolean; externalId?: number; error?: string }> {
    if (!this.token) {
      return { success: false, error: 'LOL_BACKEND_TOKEN not configured' };
    }

    const [record] = await db
      .select()
      .from(accountingRecords)
      .where(eq(accountingRecords.id, recordId));

    if (!record) {
      return { success: false, error: 'Record not found' };
    }

    if (record.externalId) {
      return { success: false, error: 'Record already synced' };
    }

    const payload: FinanceCreatePayload = {
      status: record.status,
      syl_number: record.sylNumber || `ORD-${record.orderId}`,
      r_number: record.rNumber || record.orderId,
      reg_date: record.regDate,
      net_suite: record.netSuite || '',
      load_count: record.loadCount || 1,
      comment: record.comment || '',
      dispatcher_percentage: record.dispatcherPercentage || 0,
      is_factoring: record.isFactoring || false,
      quick_pay: record.quickPay || false,
      direct_payment: record.directPayment || false,
      unit: record.unitNumber || '',
      driver: record.driverName || '',
      owner_operator_business_name: record.ownerOperatorBusinessName || '',
      brokerage: record.brokerageName || '',
      from_address: record.fromAddress || '',
      from_state: record.fromState || '',
      from_date: record.fromDate?.toISOString() || new Date().toISOString(),
      to_address: record.toAddress || '',
      to_state: record.toState || '',
      to_date: record.toDate?.toISOString() || new Date().toISOString(),
      miles: Math.round(record.miles || 0),
      gross: record.gross || 0,
      driver_cost: record.driverCost || 0,
      week: record.week,
      driver_is_payed: record.driverIsPayed || false,
      dispatcher: record.dispatcherId || 0,
    };

    try {
      console.log('[FinanceBackend] Syncing record:', recordId);
      
      const response = await axios.post<FinanceCreateResponse>(
        `${FINANCE_API_URL}/lol/create/`,
        payload,
        {
          headers: {
            'Authorization': `Token ${this.token}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      const externalId = response.data.id;
      console.log('[FinanceBackend] Sync successful, externalId:', externalId);

      await db
        .update(accountingRecords)
        .set({
          externalId,
          syncedAt: new Date(),
          status: 1,
          updatedAt: new Date(),
        })
        .where(eq(accountingRecords.id, recordId));

      return { success: true, externalId };
    } catch (error: any) {
      console.error('[FinanceBackend] Sync failed:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Sync failed',
      };
    }
  }

  async syncMultipleRecords(recordIds: number[]): Promise<{ synced: number; failed: number; errors: string[] }> {
    let synced = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const id of recordIds) {
      const result = await this.syncRecord(id);
      if (result.success) {
        synced++;
      } else {
        failed++;
        errors.push(`Record ${id}: ${result.error}`);
      }
    }

    return { synced, failed, errors };
  }
}

export const financeBackendService = new FinanceBackendService();
