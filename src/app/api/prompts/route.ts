import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { GameType } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawGameType = searchParams.get('gameType');
    
    const gameType = (rawGameType === 'NEVER_HAVE_I_EVER') 
      ? GameType.NEVER_HAVE_I_EVER 
      : (rawGameType === 'CHARADES')
      ? GameType.CHARADES
      : GameType.TRUTH_OR_DARE;

    const prompts = await prisma.prompt.findMany({
      where: {
        gameType,
      },
    });

    return NextResponse.json(prompts);
  } catch (error) {
    console.error('Error fetching prompts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch prompts from database' },
      { status: 500 }
    );
  }
}
export const dynamic = 'force-dynamic';
