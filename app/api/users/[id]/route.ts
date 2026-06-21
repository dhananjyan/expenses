import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../../lib/db';
import User from '../../../../models/User';
import bcrypt from 'bcryptjs';
import { getCurrentSession } from '../../../../lib/auth';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const session = await getCurrentSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    
    const body = await request.json();
    const { displayName, password, role, permissions, isActive } = body;

    // Prevent admin from deactivating themselves to avoid lockout
    if (session.userId === id) {
      if (isActive === false || role === 'member') {
        return NextResponse.json(
          { error: 'You cannot deactivate or downgrade your own admin account.' },
          { status: 400 }
        );
      }
    }

    const updateFields: any = {};
    if (displayName) updateFields.displayName = displayName.trim();
    if (role) updateFields.role = role;
    if (permissions) updateFields.permissions = permissions;
    if (isActive !== undefined) updateFields.isActive = !!isActive;

    if (password && password.trim()) {
      updateFields.passwordHash = await bcrypt.hash(password, 10);
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      updateFields,
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(updatedUser);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error updating user';
    return NextResponse.json({ error: errMsg }, { status: 400 });
  }
}
