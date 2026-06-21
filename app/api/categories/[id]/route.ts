import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../../lib/db';
import Category from '../../../../models/Category';
import Expense from '../../../../models/Expense';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const body = await request.json();
    const { name, color, monthlyBudget, subcategories } = body;

    if (!name || !color) {
      return NextResponse.json({ error: 'Name and color are required' }, { status: 400 });
    }

    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      { 
        name, 
        color, 
        monthlyBudget: monthlyBudget || 0,
        subcategories: subcategories || [] 
      },
      { new: true, runValidators: true }
    );

    if (!updatedCategory) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    return NextResponse.json(updatedCategory);
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: 'Category name already exists' }, { status: 400 });
    }
    const errMsg = error instanceof Error ? error.message : 'Error updating category';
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

    // Delete the category
    const deletedCategory = await Category.findByIdAndDelete(id);
    if (!deletedCategory) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    // Delete all expenses belonging to this category
    await Expense.deleteMany({ categoryId: id });

    return NextResponse.json({ success: true, message: 'Category and its expenses deleted' });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error deleting category';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
