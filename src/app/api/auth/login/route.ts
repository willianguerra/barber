import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      error:
        'Endpoint desativado. Use o provedor credentials do NextAuth em /api/auth.'
    },
    { status: 410 }
  );
}
