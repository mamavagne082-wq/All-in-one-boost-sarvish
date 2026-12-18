import mongoose, { Document, Schema } from 'mongoose';

export type OtpPurpose = 'signup' | 'login' | 'password-reset';

export interface IOtpCode extends Document {
  email: string;
  purpose: OtpPurpose;
  codeHash: string;
  userId?: string;
  pendingUser?: {
    name: string;
    email: string;
    phone: string;
    passwordHash: string;
  };
  attempts: number;
  lastSentAt: Date;
  expiresAt: Date;
  createdAt: Date;
}

const OtpCodeSchema = new Schema<IOtpCode>(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['signup', 'login', 'password-reset'],
      required: true,
    },
    codeHash: {
      type: String,
      required: true,
    },
    userId: {
      type: String,
    },
    pendingUser: {
      type: {
        name: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String, required: true },
        passwordHash: { type: String, required: true },
      },
      required: false,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastSentAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const OtpCode =
  mongoose.models.OtpCode || mongoose.model<IOtpCode>('OtpCode', OtpCodeSchema);
