import mongoose, { Document, Schema } from 'mongoose';

export interface IPromoCode extends Document {
  code: string;
  discountPercent: number;
  validUntil: Date;
  isActive: boolean;
  createdAt: Date;
}

const PromoCodeSchema = new Schema<IPromoCode>(
  {
    code: {
      type: String,
      required: [true, 'Promo code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Promo code must be at least 2 characters'],
      maxlength: [32, 'Promo code cannot exceed 32 characters'],
      index: true,
    },
    discountPercent: {
      type: Number,
      required: [true, 'Discount percent is required'],
      min: [1, 'Discount must be at least 1%'],
      max: [90, 'Discount cannot exceed 90%'],
    },
    validUntil: {
      type: Date,
      required: [true, 'Expiration date is required'],
    },
    isActive: {
      type: Boolean,
      default: true,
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

export const PromoCode = mongoose.model<IPromoCode>('PromoCode', PromoCodeSchema);
