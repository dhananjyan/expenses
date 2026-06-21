import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../lib/db';
import Expense from '../../../models/Expense';
import Category from '../../../models/Category'; // Ensure model is compiled
import { getCurrentUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    
    const { searchParams } = request.nextUrl;
    const categoryId = searchParams.get('categoryId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const userFilter = searchParams.get('user') || 'all';

    // Build filter query
    interface MongoQuery {
      categoryId?: string;
      user?: string;
      date?: {
        $gte?: Date;
        $lte?: Date;
      };
    }

    const query: MongoQuery = {};

    if (categoryId && categoryId !== 'all') {
      query.categoryId = categoryId;
    }

    if (userFilter && userFilter !== 'all') {
      query.user = userFilter;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        // Set end to the very end of the day (23:59:59.999) to include expenses logged on that day
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    // Fetch expenses with populated category details, sorted newest first
    const expenses = await Expense.find(query)
      .populate('categoryId')
      .sort({ date: -1, createdAt: -1 });

    return NextResponse.json(expenses);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error fetching expenses';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();
    const body = await request.json();
    
    const { amount, categoryId, subcategory, date, note, paymentMethod } = body;

    // Validation
    if (amount === undefined || amount === null) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 });
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be a positive number' }, { status: 400 });
    }

    if (!categoryId) {
      return NextResponse.json({ error: 'Category is required' }, { status: 400 });
    }

    // Verify category exists
    const categoryExists = await Category.findById(categoryId);
    if (!categoryExists) {
      return NextResponse.json({ error: 'Selected category does not exist' }, { status: 400 });
    }

    const username = await getCurrentUser() || 'General';

    const newExpense = await Expense.create({
      amount: numAmount,
      categoryId,
      subcategory: subcategory || '',
      date: date ? new Date(date) : new Date(),
      note: note || '',
      paymentMethod: paymentMethod || 'UPI',
      user: username,
    });

    // Populate category info before returning
    await newExpense.populate('categoryId');

    return NextResponse.json(newExpense, { status: 201 });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error creating expense';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
