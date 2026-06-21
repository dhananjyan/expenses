import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISavingsTransaction extends Document {
  goalId: Types.ObjectId;
  amount: number;
  type: 'deposit' | 'withdrawal';
  date: Date;
  note?: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const SavingsTransactionSchema: Schema = new Schema(
  {
    goalId: {
      type: Schema.Types.ObjectId,
      ref: 'SavingsGoal',
      required: [true, 'Savings goal reference is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    type: {
      type: String,
      enum: ['deposit', 'withdrawal'],
      required: [true, 'Transaction type is required'],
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

export default mongoose.models.SavingsTransaction || mongoose.model<ISavingsTransaction>('SavingsTransaction', SavingsTransactionSchema);
