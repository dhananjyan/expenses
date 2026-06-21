import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../../lib/db';
import Loan from '../../../../models/Loan';
import LoanRepayment from '../../../../models/LoanRepayment';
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
    const { friendName, amount, dateLent, dueDate, note } = body;

    if (!friendName || !friendName.trim()) {
      return NextResponse.json({ error: 'Friend name is required' }, { status: 400 });
    }
    if (amount === undefined || amount === null) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 });
    }
    const numAmt = parseFloat(amount);
    if (isNaN(numAmt) || numAmt <= 0) {
      return NextResponse.json({ error: 'Amount must be positive' }, { status: 400 });
    }

    const updatedLoan = await Loan.findByIdAndUpdate(
      id,
      {
        friendName: friendName.trim(),
        amount: numAmt,
        dateLent: dateLent ? new Date(dateLent) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : undefined,
        note: note || '',
      },
      { new: true, runValidators: true }
    );

    if (!updatedLoan) {
      return NextResponse.json({ error: 'Loan not found' }, { status: 404 });
    }

    return NextResponse.json(updatedLoan);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error updating loan';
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
    
    // Also delete associated repayments
    await LoanRepayment.deleteMany({ loanId: id });

    const deletedLoan = await Loan.findByIdAndDelete(id);
    if (!deletedLoan) {
      return NextResponse.json({ error: 'Loan not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Loan deleted successfully' });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error deleting loan';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
