import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../../lib/db';
import Income from '../../../../models/Income';
import { getCurrentSession } from '../../../../lib/auth';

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
    const { amount, source, date, note, isRecurring, recurrenceFrequency } = body;

    if (amount === undefined || amount === null) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 });
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be positive' }, { status: 400 });
    }

    if (!source) {
      return NextResponse.json({ error: 'Source is required' }, { status: 400 });
    }

    const updatedIncome = await Income.findByIdAndUpdate(
      id,
      {
        amount: numAmount,
        source,
        date: date ? new Date(date) : new Date(),
        note: note || '',
        isRecurring: !!isRecurring,
        recurrenceFrequency: isRecurring ? recurrenceFrequency : undefined,
      },
      { new: true, runValidators: true }
    );

    if (!updatedIncome) {
      return NextResponse.json({ error: 'Income not found' }, { status: 404 });
    }

    return NextResponse.json(updatedIncome);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error updating income';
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
    const deletedIncome = await Income.findByIdAndDelete(id);

    if (!deletedIncome) {
      return NextResponse.json({ error: 'Income not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Income deleted successfully' });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error deleting income';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
