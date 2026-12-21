import express, { Response } from 'express';
import mongoose from 'mongoose';
import {
  AuthenticatedRequest,
  requireAdmin,
  requireAuth,
} from '../middleware/auth';
import { Order, OrderStatus } from '../models/Order';
import { safollowApi } from '../services/safollow';

const router = express.Router();

export function mapSafollowRemoteStatus(remoteStatus: string): OrderStatus | null {
  const s = remoteStatus.trim().toLowerCase();
  if (!s) return null;
  if (s.includes('complete')) return 'Completed';
  if (s.includes('partial')) return 'Partial';
  if (s.includes('cancel') || s.includes('refund')) return 'Canceled';
  if (s.includes('progress') || s.includes('processing') || s.includes('pending')) {
    return 'In progress';
  }
  return null;
}

// Admin: Check SAFollow account balance
router.get(
  '/balance',
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const data = await safollowApi.getBalance();
      res.json({ success: true, ...data });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch SAFollow balance.';
      res.status(500).json({ success: false, message, error: message });
    }
  }
);

// Admin: List all SAFollow services
router.get(
  '/services',
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const services = await safollowApi.getServices();
      res.json({ success: true, services: Array.isArray(services) ? services : [] });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch SAFollow services.';
      res.status(500).json({ success: false, message, error: message });
    }
  }
);

// Admin: Send an order to SAFollow manually (never auto-sent from user checkout)
router.post(
  '/order',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { service, url, quantity, comments, localOrderId } = req.body ?? {};
      if (!service || !url || !quantity) {
        res.status(400).json({
          success: false,
          message: 'service, url, and quantity are required.',
        });
        return;
      }

      const data = await safollowApi.addOrder(service, String(url), Number(quantity), comments);

      let updatedOrder = null;
      if (localOrderId && data?.order) {
        const cleanId = String(localOrderId).trim();
        const query = mongoose.isValidObjectId(cleanId)
          ? { _id: cleanId }
          : { orderId: cleanId.toUpperCase() };
        updatedOrder = await Order.findOneAndUpdate(
          query,
          {
            $set: {
              provider: 'safollow',
              providerServiceId: String(service),
              providerOrderId: String(data.order),
              paymentVerified: true,
              status: 'In progress',
            },
          },
          { new: true }
        )
          .populate('userId', 'name email phone')
          .lean();
      }

      res.json({
        success: true,
        order: data.order,
        localOrder: updatedOrder,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to place SAFollow order.';
      res.status(500).json({ success: false, message, error: message });
    }
  }
);

// Admin / User: Check & sync order status from SAFollow (never exposes API keys)
router.get(
  '/status/:orderId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const providerOrderId = String(req.params.orderId ?? '').trim();
      const localOrderId = String(req.query.localOrderId ?? '').trim();

      const linkedOrder = localOrderId
        ? await Order.findOne(
            mongoose.isValidObjectId(localOrderId)
              ? { _id: localOrderId }
              : { orderId: localOrderId.toUpperCase() }
          )
        : await Order.findOne({ providerOrderId });

      if (
        linkedOrder &&
        req.user?.role !== 'admin' &&
        String(linkedOrder.userId) !== req.user?.userId
      ) {
        res.status(403).json({ success: false, message: 'Access denied.' });
        return;
      }

      const data = await safollowApi.getOrderStatus(providerOrderId);

      if (linkedOrder) {
        if (data.start_count !== undefined) {
          linkedOrder.startCount = String(data.start_count);
        }
        if (data.remains !== undefined) {
          linkedOrder.remains = String(data.remains);
        }
        if (data.charge !== undefined && Number(data.charge) > 0) {
          linkedOrder.providerCostUSD = Number(data.charge);
        }
        const mapped = mapSafollowRemoteStatus(String(data.status || ''));
        if (mapped) {
          linkedOrder.status = mapped;
        }
        await linkedOrder.save();
      }

      res.json({
        success: true,
        start_count: data.start_count,
        remains: data.remains,
        status: data.status,
        localOrder: linkedOrder ? linkedOrder.toObject() : null,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to fetch SAFollow order status.';
      res.status(500).json({ success: false, message, error: message });
    }
  }
);

// Admin / User: Request refill on SAFollow
router.post('/refill', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { orderId, localOrderId } = req.body ?? {};
    const cleanProviderOrderId = String(orderId ?? '').trim();
    if (!cleanProviderOrderId) {
      res.status(400).json({ success: false, message: 'SAFollow orderId is required.' });
      return;
    }

    const linkedOrder = localOrderId
      ? await Order.findOne(
          mongoose.isValidObjectId(localOrderId)
            ? { _id: localOrderId }
            : { orderId: String(localOrderId).toUpperCase() }
        ).lean()
      : await Order.findOne({ providerOrderId: cleanProviderOrderId }).lean();

    if (
      linkedOrder &&
      req.user?.role !== 'admin' &&
      String(linkedOrder.userId) !== req.user?.userId
    ) {
      res.status(403).json({ success: false, message: 'Access denied.' });
      return;
    }

    const data = await safollowApi.createRefill(cleanProviderOrderId);
    res.json({ success: true, ...data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to request SAFollow refill.';
    res.status(500).json({ success: false, message, error: message });
  }
});

export default router;
