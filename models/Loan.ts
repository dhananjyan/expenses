import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ILoan extends Document {
  friendName: string;
  amount: number;
  dateLent: Date;
  dueDate?: Date;
  status: 'outstanding' | 'partially_repaid' | 'fully_repaid';
  note?: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const LoanSchema: Schema = new Schema(
  {
    friendName: {
      type: String,
      required: [true, 'Friend name is required'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    dateLent: {
      type: Date,
      required: [true, 'Date lent is required'],
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: false,
    },
    status: {
      type: String,
      enum: ['outstanding', 'partially_repaid', 'fully_repaid'],
      default: 'outstanding',
      required: true,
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

export default mongoose.models.Loan || mongoose.model<ILoan>('Loan', LoanSchema);
