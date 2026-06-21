import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ILoanRepayment extends Document {
  loanId: Types.ObjectId;
  amount: number;
  date: Date;
  note?: string;
  createdAt: Date;
}

const LoanRepaymentSchema: Schema = new Schema(
  {
    loanId: {
      type: Schema.Types.ObjectId,
      ref: 'Loan',
      required: [true, 'Loan reference is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Repayment amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    date: {
      type: Date,
      required: [true, 'Repayment date is required'],
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export default mongoose.models.LoanRepayment || mongoose.model<ILoanRepayment>('LoanRepayment', LoanRepaymentSchema);
