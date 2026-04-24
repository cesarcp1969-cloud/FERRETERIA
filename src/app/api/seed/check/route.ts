import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const userCount = await db.user.count();
    
    if (userCount === 0) {
      return NextResponse.json({ seeded: false }, { status: 500 }); // Same status code to maintain compatibility with page.tsx logic
    }
    
    return NextResponse.json({ seeded: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Error checking database status' }, { status: 500 });
  }
}
