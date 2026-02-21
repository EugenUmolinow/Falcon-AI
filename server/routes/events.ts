import { Router } from 'express';
import { db } from '../db';
import { events, offers, vehicles, users } from '../../shared/schema';
import { broadcastEvent } from '../websocket-utils';
import { sql } from 'drizzle-orm';

const router = Router();

router.post('/simulate', async (req, res) => {
  // Security: Only allow event simulation in development mode
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({ 
      message: 'Event simulation is only available in development mode' 
    });
  }

  try {
    const sampleOffers = await db.select().from(offers).limit(10);
    const sampleVehicles = await db.select().from(vehicles).limit(10);
    const sampleUsers = await db.select().from(users).limit(5);

    if (sampleOffers.length === 0) {
      return res.status(400).json({ message: 'No offers found in database for simulation' });
    }

    const eventTypes = ['new_offer', 'driver_assigned', 'vehicle_alert', 'user_bid', 'status_change'];
    const randomType = eventTypes[Math.floor(Math.random() * eventTypes.length)];

    let eventData: any = {};
    let entityType = '';
    let entityId: number | null = null;
    let userId: number | null = null;

    switch (randomType) {
      case 'new_offer': {
        const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
        entityType = 'offer';
        entityId = randomOffer.id;
        eventData = {
          pickup: randomOffer.pickupAddress?.slice(0, 20) || 'Unknown',
          delivery: randomOffer.deliveryAddress?.slice(0, 20) || 'Unknown',
          weight: Math.floor((randomOffer.cargoWeight || 15) / 1000),
          price: Math.floor(randomOffer.price || 3000),
        };
        break;
      }

      case 'driver_assigned': {
        const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
        const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
        entityType = 'offer';
        entityId = randomOffer.id;
        userId = randomUser?.id || null;
        eventData = {
          driverName: randomUser?.username || 'John Doe',
          offerId: randomOffer.id,
        };
        break;
      }

      case 'vehicle_alert': {
        const randomVehicle = sampleVehicles[Math.floor(Math.random() * sampleVehicles.length)];
        const alertTypes = ['Поломка двигателя', 'Низкий уровень топлива', 'Требуется техобслуживание'];
        const alertType = alertTypes[Math.floor(Math.random() * alertTypes.length)];
        
        entityType = 'vehicle';
        entityId = randomVehicle?.id || null;
        eventData = {
          alertType,
          message: randomVehicle?.location || 'Houston, TX',
          vehicleId: randomVehicle?.id || 0,
        };
        break;
      }

      case 'user_bid': {
        const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
        const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
        const bidPrice = Math.floor((randomOffer.price || 3000) * (0.85 + Math.random() * 0.15));
        
        entityType = 'bid';
        entityId = null;
        userId = randomUser?.id || null;
        eventData = {
          userName: randomUser?.username || 'Mike Johnson',
          price: bidPrice,
          offerId: randomOffer.id,
        };
        break;
      }

      case 'status_change': {
        const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
        const statuses = ['bidding', 'awarded', 'in_transit', 'delivered'];
        const newStatus = statuses[Math.floor(Math.random() * statuses.length)];
        
        entityType = 'offer';
        entityId = randomOffer.id;
        eventData = {
          newStatus,
          oldStatus: randomOffer.status,
        };
        break;
      }
    }

    // Get organizationId from user's session or default to 1
    const organizationId = (req.user as any)?.organizationId || 1;

    const [newEvent] = await db.insert(events).values({
      organizationId,
      type: randomType,
      entityType,
      entityId,
      userId,
      data: eventData,
    }).returning();

    broadcastEvent(newEvent);

    res.json({ success: true, event: newEvent });
  } catch (error) {
    console.error('Error simulating event:', error);
    res.status(500).json({ message: 'Failed to simulate event' });
  }
});

export default router;
