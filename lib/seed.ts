import Category from '../models/Category';
import User from '../models/User';
import bcrypt from 'bcryptjs';

const DEFAULT_CATEGORIES = [
  { 
    name: 'Food', 
    color: '#22c55e', 
    monthlyBudget: 12000,
    subcategories: ['Groceries', 'Eating Out', 'Dairy/Milk', 'Snacks/Sweets']
  },
  { 
    name: 'Transport', 
    color: '#3b82f6', 
    monthlyBudget: 4000,
    subcategories: ['Petrol/Diesel', 'Auto/Cab', 'Bus/Train']
  },
  { 
    name: 'Bills', 
    color: '#ef4444', 
    monthlyBudget: 15000,
    subcategories: ['Electricity (EB)', 'Rent', 'Gas Cylinder', 'Internet/WiFi', 'Mobile Recharge']
  },
  { 
    name: 'Shopping', 
    color: '#ec4899', 
    monthlyBudget: 6000,
    subcategories: ['Clothing', 'Electronics', 'Home Utilities']
  },
  { 
    name: 'Entertainment', 
    color: '#eab308', 
    monthlyBudget: 3000,
    subcategories: ['Movies', 'Dining Out', 'OTT Subscriptions']
  },
  { 
    name: 'Health', 
    color: '#06b6d4', 
    monthlyBudget: 2500,
    subcategories: ['Medicines', 'Doctor Consults', 'Lab Reports']
  },
  { 
    name: 'Other', 
    color: '#6b7280', 
    monthlyBudget: 3000,
    subcategories: ['House Help', 'General']
  },
];

export async function seedCategories() {
  try {
    const count = await Category.countDocuments();
    if (count === 0) {
      console.log('No categories found. Seeding default Indian home budget categories with subcategories...');
      await Category.insertMany(DEFAULT_CATEGORIES);
      console.log('Categories and subcategories seeded successfully!');
    } else {
      console.log('Existing categories found. Checking if subcategory arrays need upgrades...');
      for (const defaultCat of DEFAULT_CATEGORIES) {
        const existing = await Category.findOne({ name: defaultCat.name });
        if (existing && (!existing.subcategories || existing.subcategories.length === 0)) {
          console.log(`Self-healing migration: Adding subcategories to category "${defaultCat.name}"`);
          existing.subcategories = defaultCat.subcategories;
          await existing.save();
        }
      }
      console.log('Database subcategory check complete.');
    }
  } catch (error) {
    console.error('Error seeding categories:', error);
  }
}

export async function seedAdminUser() {
  try {
    const count = await User.countDocuments();
    if (count === 0) {
      console.log('No users found. Seeding default Admin user...');
      const username = (process.env.ADMIN_USERNAME || 'admin').toLowerCase().trim();
      const password = process.env.ADMIN_PASSWORD || 'admin123';
      const passwordHash = await bcrypt.hash(password, 10);
      
      await User.create({
        username,
        passwordHash,
        displayName: 'Administrator',
        role: 'admin',
        permissions: {
          dashboard: { view: true },
          expenses: { view: true, edit: true },
          categories: { view: true, edit: true },
          income: { view: true, edit: true },
          savings: { view: true, edit: true },
          loans: { view: true, edit: true },
          users: { view: true, edit: true },
        },
        isActive: true,
      });
      console.log(`Default Admin user seeded successfully! Username: ${username}`);
    }
  } catch (error) {
    console.error('Error seeding admin user:', error);
  }
}
