import mongoose, { Schema, Document } from 'mongoose';

export interface ICategory extends Document {
  name: string;
  color: string;
  monthlyBudget: number;
  subcategories: string[];
  createdAt: Date;
}

const CategorySchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
    },
    color: {
      type: String,
      required: [true, 'Color code is required'],
      default: '#6366f1', // default indigo
    },
    monthlyBudget: {
      type: Number,
      required: [true, 'Monthly budget is required'],
      min: [0, 'Budget must be at least 0'],
      default: 0,
    },
    subcategories: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Prevent recompilation in development hot-reloads
export default mongoose.models.Category || mongoose.model<ICategory>('Category', CategorySchema);
