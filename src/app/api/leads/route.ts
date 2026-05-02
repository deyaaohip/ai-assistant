import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: Record<string, unknown> = {};
    if (status && status !== 'All') {
      where.status = status;
    }

    const [leads, total] = await Promise.all([
      db.lead.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { conversations: true } },
        },
      }),
      db.lead.count({ where }),
    ]);

    // Stats
    const stats = await db.lead.aggregate({
      _count: true,
      _avg: { score: true },
    });

    const statusCounts = await db.lead.groupBy({
      by: ['status'],
      _count: { status: true },
    });

    const statusMap: Record<string, number> = {};
    for (const sc of statusCounts) {
      statusMap[sc.status] = sc._count.status;
    }

    const scoreDistribution = await db.lead.groupBy({
      by: ['score'],
      _count: { score: true },
    });

    return NextResponse.json({
      leads,
      total,
      page,
      limit,
      stats: {
        total: stats._count,
        avgScore: Math.round(stats._avg.score || 0),
        byStatus: statusMap,
      },
      scoreDistribution,
    });
  } catch (error) {
    console.error('Leads fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leads' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const lead = await db.lead.create({
      data: {
        name: body.name || 'Anonymous',
        email: body.email,
        phone: body.phone,
        company: body.company,
        budget: body.budget,
        interests: body.interests,
        score: body.score || 0,
        status: body.status || 'new',
        source: body.source || 'chat',
        notes: body.notes,
      },
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    console.error('Lead create error:', error);
    return NextResponse.json(
      { error: 'Failed to create lead' },
      { status: 500 }
    );
  }
}
