import { storage } from "../storage";
import { broadcastEvent } from "../websocket-utils";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";
import type { InsertNotification, Bid, Order, BrokerMessage } from "@shared/schema";

// Helper function to create and broadcast notification
async function createAndBroadcastNotification(notification: InsertNotification) {
  const created = await storage.createNotification(notification);
  
  // Broadcast to WebSocket clients
  broadcastEvent({
    type: 'new_notification',
    organizationId: notification.organizationId,
    userId: notification.userId,
    entityType: 'notification',
    entityId: created.id,
    data: created,
  } as any);
  
  return created;
}

// Notify when broker sends a message (incoming email)
export async function notifyBrokerMessage(
  brokerMessage: BrokerMessage,
  targetUserId: number
) {
  if (brokerMessage.direction !== 'incoming') {
    return; // Only notify for incoming messages
  }

  const notification: InsertNotification = {
    organizationId: brokerMessage.organizationId,
    userId: targetUserId,
    type: 'broker_message',
    title: 'New message from broker',
    message: `${brokerMessage.fromEmail} sent a message`,
    brokerMessageId: brokerMessage.id,
    bidId: brokerMessage.bidId || undefined,
    orderId: brokerMessage.orderId || undefined,
    offerId: brokerMessage.offerId || undefined,
    actionUrl: brokerMessage.orderId 
      ? `/orders/${brokerMessage.orderId}`
      : brokerMessage.bidId
      ? `/bids/${brokerMessage.bidId}`
      : undefined,
  };

  await createAndBroadcastNotification(notification);
}

// Notify when bid status changes
export async function notifyBidStatusChange(
  bid: Bid,
  oldStatus: string,
  newStatus: string
) {
  // Notify the user who created the bid
  if (!bid.userId) return;

  let title = 'Bid status updated';
  let message = `Bid #${bid.id} status changed from ${oldStatus} to ${newStatus}`;

  // Customize message based on status
  if (newStatus === 'confirmed') {
    title = 'Bid confirmed!';
    message = `Your bid #${bid.id} has been confirmed by the broker`;
  } else if (newStatus === 'rejected') {
    title = 'Bid rejected';
    message = `Your bid #${bid.id} was rejected by the broker`;
  } else if (newStatus === 'driver_confirmed' && bid.driverId) {
    title = 'Driver confirmed bid';
    message = `Driver confirmed bid #${bid.id}`;
  } else if (newStatus === 'driver_rejected' && bid.driverId) {
    title = 'Driver rejected bid';
    message = `Driver rejected bid #${bid.id}`;
  }

  const notification: InsertNotification = {
    organizationId: bid.organizationId,
    userId: bid.userId,
    type: 'bid_status',
    title,
    message,
    bidId: bid.id,
    offerId: bid.offerId || undefined,
    actionUrl: `/bids/${bid.id}`,
  };

  await createAndBroadcastNotification(notification);
}

// Notify when bid is assigned to driver
export async function notifyDriverBidAssigned(bid: Bid) {
  if (!bid.driverId) return;

  // Get driver to find userId
  const driver = await storage.getDriver(bid.driverId, bid.organizationId);
  if (!driver || !driver.userId) return;

  const notification: InsertNotification = {
    organizationId: bid.organizationId,
    userId: driver.userId,
    type: 'bid_status',
    title: 'New bid assigned',
    message: `You have been assigned to bid #${bid.id}`,
    bidId: bid.id,
    offerId: bid.offerId || undefined,
    actionUrl: `/api/v1/driver/bids`, // Mobile driver API endpoint
  };

  await createAndBroadcastNotification(notification);
}

// Notify when order status changes
export async function notifyOrderStatusChange(
  order: Order,
  oldStatus: string,
  newStatus: string
) {
  const notifications: InsertNotification[] = [];

  // Notify the dispatcher who created the order
  if (order.userId) {
    notifications.push({
      organizationId: order.organizationId,
      userId: order.userId,
      type: 'order_status',
      title: 'Order status updated',
      message: `Order #${order.id} status changed to ${newStatus}`,
      orderId: order.id,
      actionUrl: `/orders/${order.id}`,
    });
  }

  // Notify the assigned driver
  if (order.driverId && newStatus !== oldStatus) {
    const driver = await storage.getDriver(order.driverId, order.organizationId);
    if (driver && driver.userId && driver.userId !== order.userId) {
      let title = 'Order status updated';
      let message = `Order #${order.id} status changed to ${newStatus}`;

      if (newStatus === 'in_transit') {
        title = 'Order started';
        message = `You have started delivery for order #${order.id}`;
      } else if (newStatus === 'completed') {
        title = 'Order completed';
        message = `Order #${order.id} has been completed`;
      } else if (newStatus === 'cancelled') {
        title = 'Order cancelled';
        message = `Order #${order.id} has been cancelled`;
      }

      notifications.push({
        organizationId: order.organizationId,
        userId: driver.userId,
        type: 'order_status',
        title,
        message,
        orderId: order.id,
        actionUrl: `/api/v1/driver/orders/${order.id}`, // Mobile driver API
      });
    }
  }

  // Create all notifications
  await Promise.all(notifications.map(createAndBroadcastNotification));
}

// Notify when order is assigned to driver
export async function notifyDriverOrderAssigned(order: Order) {
  if (!order.driverId) return;

  const driver = await storage.getDriver(order.driverId, order.organizationId);
  if (!driver || !driver.userId) return;

  const notification: InsertNotification = {
    organizationId: order.organizationId,
    userId: driver.userId,
    type: 'order_status',
    title: 'New order assigned',
    message: `You have been assigned to order #${order.id}`,
    orderId: order.id,
    actionUrl: `/api/v1/driver/orders/${order.id}`, // Mobile driver API
  };

  await createAndBroadcastNotification(notification);
}

// Get all dispatcher users for an organization (roles: dispatcher, full, admin)
async function getOrganizationDispatchers(organizationId: number): Promise<number[]> {
  const dispatcherRoles = ['dispatcher', 'full', 'admin'];
  
  const dispatchers = await db.select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.organizationId, organizationId),
        inArray(users.role, dispatcherRoles)
      )
    );
  
  return dispatchers.map(d => d.id);
}

// Notify ALL dispatchers in organization when broker replies to auto-bid
// Each dispatcher gets their own notification for individual read tracking
export async function notifyOrganizationDispatchersBrokerMessage(
  brokerMessage: BrokerMessage,
  bidId: number
) {
  if (brokerMessage.direction !== 'incoming') {
    return; // Only notify for incoming messages
  }

  const dispatcherIds = await getOrganizationDispatchers(brokerMessage.organizationId);
  
  if (dispatcherIds.length === 0) {
    console.log(`[Notification] No dispatchers found for org ${brokerMessage.organizationId}`);
    return;
  }

  console.log(`[Notification] Notifying ${dispatcherIds.length} dispatcher(s) for auto-bid #${bidId} broker reply`);

  // Create notification for each dispatcher
  const notifications: InsertNotification[] = dispatcherIds.map(userId => ({
    organizationId: brokerMessage.organizationId,
    userId,
    type: 'broker_message',
    category: 'broker_reply', // For future filtering
    title: 'Broker replied to auto-bid',
    message: `${brokerMessage.fromEmail} replied to bid #${bidId}`,
    brokerMessageId: brokerMessage.id,
    bidId: bidId,
    orderId: brokerMessage.orderId || undefined,
    offerId: brokerMessage.offerId || undefined,
    actionUrl: `/bids/${bidId}`,
  }));

  // Create all notifications in parallel
  await Promise.all(notifications.map(createAndBroadcastNotification));
  
  console.log(`[Notification] ✓ Created ${notifications.length} notification(s) for auto-bid #${bidId}`);
}
