import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        status: 'ok',
        service: 'Interview preparation',
        timestamp: new Date().toISOString(),
    });
}
