import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

function mapLead(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    budget: row.budget,
    interests: row.interests,
    score: row.score,
    status: row.status,
    source: row.source,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapConversation(row: Record<string, unknown>) {
  return {
    id: row.id,
    leadId: row.lead_id,
    role: row.role,
    content: row.content,
    metadata: row.metadata,
    channel: row.channel,
    createdAt: row.created_at,
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Fetch lead
    const { data: leadRow, error: leadError } = await supabase
      .from('leads')
      .select('*')
      .eq('id', id)
      .single();

    if (leadError || !leadRow) {
      return NextResponse.json(
        { error: 'Lead not found' },
        { status: 404 }
      );
    }

    // Fetch conversations for this lead
    const { data: conversations, error: convError } = await supabase
      .from('conversations')
      .select('*')
      .eq('lead_id', id)
      .order('created_at', { ascending: true });

    if (convError) throw new Error(convError.message);

    const lead = {
      ...mapLead(leadRow),
      conversations: (conversations || []).map(mapConversation),
    };

    return NextResponse.json({ lead });
  } catch (error) {
    console.error('Lead detail error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch lead' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.company !== undefined) updateData.company = body.company;
    if (body.budget !== undefined) updateData.budget = body.budget;
    if (body.interests !== undefined) updateData.interests = body.interests;
    if (body.score !== undefined) updateData.score = body.score;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.notes !== undefined) updateData.notes = body.notes;

    const { data, error } = await supabase
      .from('leads')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: 'Failed to update lead' },
        { status: 404 }
      );
    }

    return NextResponse.json({ lead: mapLead(data) });
  } catch (error) {
    console.error('Lead update error:', error);
    return NextResponse.json(
      { error: 'Failed to update lead' },
      { status: 500 }
    );
  }
}
