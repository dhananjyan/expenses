import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import SavingsGoal from '@/models/SavingsGoal';
import SavingsTransaction from '@/models/SavingsTransaction';
import { getCurrentSession } from '@/lib/auth';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, targetAmount, targetDate } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    if (targetAmount === undefined || targetAmount === null) {
      return NextResponse.json({ error: 'Target amount is required' }, { status: 400 });
    }
    const targetAmt = parseFloat(targetAmount);
    if (isNaN(targetAmt) || targetAmt <= 0) {
      return NextResponse.json({ error: 'Target amount must be positive' }, { status: 400 });
    }

    const updatedGoal = await SavingsGoal.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        targetAmount: targetAmt,
        targetDate: targetDate ? new Date(targetDate) : undefined,
      },
      { new: true, runValidators: true }
    );

    if (!updatedGoal) {
      return NextResponse.json({ error: 'Savings goal not found' }, { status: 404 });
    }

    return NextResponse.json(updatedGoal);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error updating savings goal';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    
    // Also delete associated transactions when deleting a goal
    await SavingsTransaction.deleteMany({ goalId: id });
    
    const deletedGoal = await SavingsGoal.findByIdAndDelete(id);
    if (!deletedGoal) {
      return NextResponse.json({ error: 'Savings goal not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Savings goal deleted successfully' });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error deleting savings goal';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
