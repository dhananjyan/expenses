import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IExpense extends Document {
  amount: number;
  categoryId: Types.ObjectId;
  subcategory?: string;
  date: Date;
  note?: string;
  paymentMethod?: string;
  user: string;
  createdAt: Date;
}

const ExpenseSchema: Schema = new Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    subcategory: {
      type: String,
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
    paymentMethod: {
      type: String,
      trim: true,
      default: 'UPI', // default payment method
    },
    user: {
      type: String,
      trim: true,
      required: [true, 'User attribution is required'],
      default: 'General',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Prevent recompilation in development hot-reloads
export default mongoose.models.Expense || mongoose.model<IExpense>('Expense', ExpenseSchema);
