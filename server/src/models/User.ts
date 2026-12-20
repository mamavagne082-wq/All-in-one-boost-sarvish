import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'user' | 'reseller' | 'admin';

export interface ILoginHistoryEntry {
  loggedInAt: Date;
  ip: string;
  userAgent: string;
  method: string;
}

export interface IUser extends Document {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  isReseller: boolean;
  resellerDiscountPercent: number;
  isBanned: boolean;
  walletBalanceBDT: number;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  tokenVersion: number;
  transactionPinHash: string;
  dailySpendingLimitBDT: number;
  loginHistory: ILoginHistoryEntry[];
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      unique: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ['user', 'reseller', 'admin'],
      default: 'user',
    },
    isReseller: {
      type: Boolean,
      default: false,
    },
    resellerDiscountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 80,
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    walletBalanceBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    emailVerified: {
      type: Boolean,
      default: true,
    },
    twoFactorEnabled: {
      type: Boolean,
      default: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    transactionPinHash: {
      type: String,
      default: '',
    },
    dailySpendingLimitBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    loginHistory: [
      {
        _id: false,
        loggedInAt: { type: Date, default: Date.now },
        ip: { type: String, default: '' },
        userAgent: { type: String, default: '' },
        method: { type: String, default: 'Password' },
      },
    ],
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

export const User = mongoose.model<IUser>('User', UserSchema);
