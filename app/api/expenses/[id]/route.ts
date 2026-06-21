import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../../lib/db';
import Expense from '../../../../models/Expense';
import Category from '../../../../models/Category';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;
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

    const updatedExpense = await Expense.findByIdAndUpdate(
      id,
      {
        amount: numAmount,
        categoryId,
        subcategory: subcategory || '',
        date: date ? new Date(date) : new Date(),
        note: note || '',
        paymentMethod: paymentMethod || 'UPI',
      },
      { new: true, runValidators: true }
    ).populate('categoryId');

    if (!updatedExpense) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    return NextResponse.json(updatedExpense);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error updating expense';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;

    const deletedExpense = await Expense.findByIdAndDelete(id);
    if (!deletedExpense) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Expense deleted successfully' });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error deleting expense';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
