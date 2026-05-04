import { NextResponse } from 'next/server';

export async function POST() {
  try {
    return NextResponse.json({
      message: 'Please run the SQL in Supabase Dashboard SQL Editor',
      instructions: [
        '1. Go to https://supabase.com/dashboard',
        '2. Select your project (gvddfdqtkssgyipeqtgg)',
        '3. Click "SQL Editor" in the left sidebar',
        '4. Click "New query"',
        '5. Copy the SQL from supabase-schema.sql file',
        '6. Paste and click "Run"',
        '7. Then restart the app - tables will be auto-seeded',
      ],
    });
  } catch (error) {
    console.error('Setup error:', error);
    return NextResponse.json({ error: 'Setup failed' }, { status: 500 });
  }
}
