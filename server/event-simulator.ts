import { db } from './db';
import { events, offers, vehicles, users } from '../shared/schema';
import { broadcastEvent } from './index';

let simulatorInterval: NodeJS.Timeout | null = null;

export function startEventSimulator() {
  if (simulatorInterval) {
    console.log('Event simulator already running');
    return;
  }

  console.log('Starting event simulator...');

  const generateRandomEvent = async () => {
    try {
      const sampleOffers = await db.select().from(offers).limit(10);
      const sampleVehicles = await db.select().from(vehicles).limit(10);
      const sampleUsers = await db.select().from(users).limit(5);

      if (sampleOffers.length === 0) {
        console.log('No offers found for event simulation');
        return;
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
          if (sampleVehicles.length === 0) {
            return;
          }
          const randomVehicle = sampleVehicles[Math.floor(Math.random() * sampleVehicles.length)];
          const alertTypes = ['Поломка двигателя', 'Низкий уровень топлива', 'Требуется техобслуживание'];
          const alertType = alertTypes[Math.floor(Math.random() * alertTypes.length)];
          
          entityType = 'vehicle';
          entityId = randomVehicle.id;
          eventData = {
            alertType,
            message: randomVehicle.location || 'Houston, TX',
            vehicleId: randomVehicle.id,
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

      // Default to organization #1 for simulator
      const [newEvent] = await db.insert(events).values({
        organizationId: 1,
        type: randomType,
        entityType,
        entityId,
        userId,
        data: eventData,
      }).returning();

      broadcastEvent(newEvent);
      console.log(`Generated event: ${randomType} (ID: ${newEvent.id})`);
    } catch (error) {
      console.error('Error generating event:', error);
    }
  };

  const getRandomInterval = () => {
    return Math.floor(30000 + Math.random() * 30000);
  };

  const scheduleNextEvent = () => {
    const nextInterval = getRandomInterval();
    simulatorInterval = setTimeout(async () => {
      await generateRandomEvent();
      scheduleNextEvent();
    }, nextInterval);
  };

  scheduleNextEvent();
  console.log('Event simulator started - generating events every 30-60 seconds');
}

export function stopEventSimulator() {
  if (simulatorInterval) {
    clearTimeout(simulatorInterval);
    simulatorInterval = null;
    console.log('Event simulator stopped');
  }
}
