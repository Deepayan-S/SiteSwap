import { NextRequest, NextResponse } from 'next/server';
import { fetchPage } from '@/lib/cloner';

export const maxDuration = 300; // Allow up to 5 minutes for Pro users (Hobby capped at 60s)

export async function POST(req: NextRequest) {
    try {
        const { url } = await req.json();
        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        const data = await fetchPage(url);
        return NextResponse.json(data);
    } catch (error) {
        console.error('Clone API Error:', error);
        return NextResponse.json({ error: 'Failed to clone page' }, { status: 500 });
    }
}
