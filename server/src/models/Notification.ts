import mongoose, { Document, Schema } from 'mongoose';

export type NotificationType = 'promo' | 'rate' | 'order' | 'wallet' | 'system';
export type NotificationTargetRole = 'all' | 'user' | 'admin';

export interface INotification extends Document {
  targetUserId?: mongoose.Types.ObjectId | null;
  relatedUserId?: mongoose.Types.ObjectId | null;
  targetRole: NotificationTargetRole;
  title: string;
  message: string;
  type: NotificationType;
  readBy: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    targetUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    relatedUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    targetRole: {
      type: String,
      enum: ['all', 'user', 'admin'],
      default: 'all',
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    type: {
      type: String,
      enum: ['promo', 'rate', 'order', 'wallet', 'system'],
      default: 'system',
    },
    readBy: {
      type: [Schema.Types.ObjectId],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

export const Notification = mongoose.model<INotification>(
  'Notification',
  NotificationSchema
);
