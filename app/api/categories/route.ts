import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../lib/db';
import Category from '../../../models/Category';
import Expense from '../../../models/Expense';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectToDatabase();
    
    // Calculate start and end of current month in local/server time
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Fetch all categories
    const categories = await Category.find({}).sort({ name: 1 });

    // Get spending stats per category for the current month
    const spentStats = await Expense.aggregate([
      {
        $match: {
          date: { $gte: startOfMonth, $lte: endOfMonth }
        }
      },
      {
        $group: {
          _id: '$categoryId',
          totalSpent: { $sum: '$amount' }
        }
      }
    ]);

    // Map spent stats to categories
    const spentMap = new Map(
      spentStats.map((stat) => [stat._id.toString(), stat.totalSpent])
    );
    
    const categoriesWithSpent = categories.map((cat) => ({
      ...cat.toObject(),
      spent: spentMap.get(cat._id.toString()) || 0,
    }));

    return NextResponse.json(categoriesWithSpent);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error fetching categories';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();
    const body = await request.json();
    
    const { name, color, monthlyBudget, subcategories } = body;
    if (!name || !color) {
      return NextResponse.json({ error: 'Name and color are required' }, { status: 400 });
    }

    const newCategory = await Category.create({
      name,
      color,
      monthlyBudget: monthlyBudget || 0,
      subcategories: subcategories || [],
    });
    
    return NextResponse.json(newCategory, { status: 201 });
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: 'Category name already exists' }, { status: 400 });
    }
    const errMsg = error instanceof Error ? error.message : 'Error creating category';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
