import mongoose, { Document, Schema } from 'mongoose';

export type MessageSenderRole = 'user' | 'admin';

export interface IMessage extends Document {
  userId: mongoose.Types.ObjectId;
  orderId?: string;
  senderRole: MessageSenderRole;
  senderName: string;
  text: string;
  timestamp: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orderId: {
      type: String,
      trim: true,
      uppercase: true,
    },
    senderRole: {
      type: String,
      enum: ['user', 'admin'],
      required: true,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

export const Message = mongoose.model<IMessage>('Message', MessageSchema);
