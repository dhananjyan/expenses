import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IIncome extends Document {
  amount: number;
  source: string;
  date: Date;
  note?: string;
  isRecurring: boolean;
  recurrenceFrequency?: 'weekly' | 'monthly';
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const IncomeSchema: Schema = new Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    source: {
      type: String,
      required: [true, 'Source is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurrenceFrequency: {
      type: String,
      enum: ['weekly', 'monthly'],
      required: false,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export default mongoose.models.Income || mongoose.model<IIncome>('Income', IncomeSchema);
