import mongoose, { Schema, Document } from 'mongoose';

export interface ISavingsGoal extends Document {
  name: string;
  targetAmount: number;
  targetDate?: Date;
  currentAmount: number;
  createdAt: Date;
}

const SavingsGoalSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Savings goal name is required'],
      trim: true,
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [0.01, 'Target amount must be greater than 0'],
    },
    targetDate: {
      type: Date,
      required: false,
    },
    currentAmount: {
      type: Number,
      default: 0,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export default mongoose.models.SavingsGoal || mongoose.model<ISavingsGoal>('SavingsGoal', SavingsGoalSchema);
