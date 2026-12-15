import mongoose, { Document, Schema } from 'mongoose';

export type WalletTxType = 'deposit' | 'debit' | 'refund';
export type WalletTxStatus = 'Pending' | 'Approved' | 'Rejected';

export interface IWalletTransaction extends Document {
  txId: string;
  userId: mongoose.Types.ObjectId;
  type: WalletTxType;
  amountBDT: number;
  paymentMethod: string;
  senderNumber: string;
  trxId: string;
  status: WalletTxStatus;
  note: string;
  createdAt: Date;
}

const WalletTransactionSchema = new Schema<IWalletTransaction>(
  {
    txId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['deposit', 'debit', 'refund'],
      required: true,
    },
    amountBDT: {
      type: Number,
      required: true,
      min: 1,
    },
    paymentMethod: {
      type: String,
      required: true,
      trim: true,
    },
    senderNumber: {
      type: String,
      default: 'WALLET',
      trim: true,
    },
    trxId: {
      type: String,
      default: 'INTERNAL',
      trim: true,
      uppercase: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    note: {
      type: String,
      default: '',
      trim: true,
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

export const WalletTransaction = mongoose.model<IWalletTransaction>(
  'WalletTransaction',
  WalletTransactionSchema
);
