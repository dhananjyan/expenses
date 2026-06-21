import mongoose, { Schema, Document } from 'mongoose';

export interface IPermissionDetail {
  view: boolean;
  edit?: boolean;
}

export interface IUserPermissions {
  dashboard: IPermissionDetail;
  expenses: IPermissionDetail;
  categories: IPermissionDetail;
  income: IPermissionDetail;
  savings: IPermissionDetail;
  loans: IPermissionDetail;
  users: IPermissionDetail;
}

export interface IUser extends Document {
  username: string;
  passwordHash: string;
  displayName: string;
  role: 'admin' | 'member';
  permissions: IUserPermissions;
  isActive: boolean;
  createdAt: Date;
}

const PermissionSchema = new Schema({
  view: { type: Boolean, default: false },
  edit: { type: Boolean, default: false },
}, { _id: false });

const DashboardPermissionSchema = new Schema({
  view: { type: Boolean, default: false },
}, { _id: false });

const UserSchema: Schema = new Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
    },
    displayName: {
      type: String,
      required: [true, 'Display Name is required'],
      trim: true,
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
      required: true,
    },
    permissions: {
      dashboard: { type: DashboardPermissionSchema, default: { view: true } },
      expenses: { type: PermissionSchema, default: { view: true, edit: true } },
      categories: { type: PermissionSchema, default: { view: true, edit: false } },
      income: { type: PermissionSchema, default: { view: true, edit: true } },
      savings: { type: PermissionSchema, default: { view: false, edit: false } },
      loans: { type: PermissionSchema, default: { view: true, edit: true } },
      users: { type: PermissionSchema, default: { view: false, edit: false } },
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
