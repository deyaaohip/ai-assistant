import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Get WhatsApp message history
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get('phone');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: Record<string, unknown> = {};
    if (phone) {
      where.waPhone = phone;
    }

    const messages = await db.whatsAppMessage.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    // Get unique phone numbers for sidebar
    const uniquePhones = await db.whatsAppMessage.findMany({
      distinct: ['waPhone'],
      select: {
        waPhone: true,
        waName: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ messages, contacts: uniquePhones });
  } catch (error) {
    console.error('Get WhatsApp messages error:', error);
    return NextResponse.json(
      { error: 'Failed to get messages' },
      { status: 500 }
    );
  }
}

// GET stats
export async function POST() {
  try {
    const totalMessages = await db.whatsAppMessage.count();
    const incoming = await db.whatsAppMessage.count({ where: { direction: 'incoming' } });
    const outgoing = await db.whatsAppMessage.count({ where: { direction: 'outgoing' } });
    const uniqueContacts = await db.whatsAppMessage.groupBy({
      by: ['waPhone'],
    });

    return NextResponse.json({
      totalMessages,
      incoming,
      outgoing,
      uniqueContacts: uniqueContacts.length,
    });
  } catch (error) {
    console.error('WhatsApp stats error:', error);
    return NextResponse.json(
      { error: 'Failed to get stats' },
      { status: 500 }
    );
  }
}
