import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

function mapMessage(row: Record<string, unknown>) {
  return {
    id: row.id,
    messageId: row.message_id,
    waPhone: row.wa_phone,
    waName: row.wa_name,
    direction: row.direction,
    content: row.content,
    status: row.status,
    leadId: row.lead_id,
    createdAt: row.created_at,
  };
}

function mapContact(row: { wa_phone: string; wa_name: string | null }) {
  return {
    waPhone: row.wa_phone,
    waName: row.wa_name,
  };
}

// GET - Get WhatsApp message history
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get('phone');
    const limit = parseInt(searchParams.get('limit') || '50');

    let query = supabase
      .from('whatsapp_messages')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(limit);

    if (phone) {
      query = query.eq('wa_phone', phone);
    }

    const { data: messages, error: msgError } = await query;
    if (msgError) throw new Error(msgError.message);

    // Get unique phone numbers for sidebar
    const { data: contacts, error: contactError } = await supabase
      .from('whatsapp_messages')
      .select('wa_phone, wa_name')
      .order('created_at', { ascending: false })
      .limit(500);
    if (contactError) throw new Error(contactError.message);

    // Deduplicate contacts by wa_phone, keeping most recent
    const seenPhones = new Set<string>();
    const uniqueContacts: Array<{ waPhone: string; waName: string | null }> = [];
    for (const c of contacts || []) {
      if (!seenPhones.has(c.wa_phone)) {
        seenPhones.add(c.wa_phone);
        uniqueContacts.push(mapContact(c));
      }
    }

    return NextResponse.json({
      messages: (messages || []).map(mapMessage),
      contacts: uniqueContacts,
    });
  } catch (error) {
    console.error('Get WhatsApp messages error:', error);
    return NextResponse.json(
      { error: 'Failed to get messages' },
      { status: 500 }
    );
  }
}

// POST - Get stats
export async function POST() {
  try {
    const { count: totalMessages, error: totalError } = await supabase
      .from('whatsapp_messages')
      .select('*', { count: 'exact', head: true });
    if (totalError) throw new Error(totalError.message);

    const { count: incoming, error: incomingError } = await supabase
      .from('whatsapp_messages')
      .select('*', { count: 'exact', head: true })
      .eq('direction', 'incoming');
    if (incomingError) throw new Error(incomingError.message);

    const { count: outgoing, error: outgoingError } = await supabase
      .from('whatsapp_messages')
      .select('*', { count: 'exact', head: true })
      .eq('direction', 'outgoing');
    if (outgoingError) throw new Error(outgoingError.message);

    // Get unique contacts
    const { data: allMessages, error: allError } = await supabase
      .from('whatsapp_messages')
      .select('wa_phone');
    if (allError) throw new Error(allError.message);

    const uniquePhones = new Set((allMessages || []).map((m) => m.wa_phone));

    return NextResponse.json({
      totalMessages: totalMessages || 0,
      incoming: incoming || 0,
      outgoing: outgoing || 0,
      uniqueContacts: uniquePhones.size,
    });
  } catch (error) {
    console.error('WhatsApp stats error:', error);
    return NextResponse.json(
      { error: 'Failed to get stats' },
      { status: 500 }
    );
  }
}
