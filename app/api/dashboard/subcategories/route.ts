import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../../lib/db';
import Expense from '../../../../models/Expense';
import mongoose from 'mongoose';

import { getCurrentSession } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = session.role === 'admin';
    const permissions = session.permissions;

    if (!isAdmin && (!permissions?.expenses?.view || !permissions?.categories?.view)) {
      return NextResponse.json({ error: 'Access Denied' }, { status: 403 });
    }

    const { searchParams } = request.nextUrl;
    const categoryId = searchParams.get('categoryId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const userFilter = searchParams.get('user') || 'all';

    if (!categoryId) {
      return NextResponse.json({ error: 'categoryId parameter is required' }, { status: 400 });
    }

    interface MongoMatch {
      categoryId: mongoose.Types.ObjectId;
      user?: string;
      date?: {
        $gte?: Date;
        $lte?: Date;
      };
    }

    const matchObj: MongoMatch = {
      categoryId: new mongoose.Types.ObjectId(categoryId),
    };

    if (userFilter && userFilter !== 'all') {
      matchObj.user = userFilter;
    }

    if (startDate || endDate) {
      matchObj.date = {};
      if (startDate) {
        matchObj.date.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchObj.date.$lte = end;
      }
    }

    const subcategoryStats = await Expense.aggregate([
      { 
        $match: matchObj 
      },
      {
        $group: {
          _id: {
            $cond: [
              { $or: [{ $eq: ['$subcategory', ''] }, { $not: ['$subcategory'] }] },
              'General / Uncategorized',
              '$subcategory',
            ],
          },
          amount: { $sum: '$amount' },
        },
      },
      { 
        $sort: { amount: -1 } 
      },
    ]);

    // Map output to clean keys for client consumption
    const formattedStats = subcategoryStats.map((stat) => ({
      name: stat._id,
      amount: stat.amount,
    }));

    return NextResponse.json(formattedStats);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error compiling subcategory drill-down stats';
    return NextResponse.json(
      { error: errMsg },
      { status: 500 }
    );
  }
}
