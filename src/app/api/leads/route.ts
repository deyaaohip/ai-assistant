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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    // Build query
    let query = supabase
      .from('leads')
      .select('*', { count: 'exact' })
      .order('updated_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    if (status && status !== 'All') {
      query = query.eq('status', status);
    }

    const { data: leads, count: total, error: leadsError } = await query;
    if (leadsError) throw new Error(leadsError.message);

    // Get conversation counts per lead
    const { data: convCounts, error: convError } = await supabase
      .from('conversations')
      .select('lead_id');
    if (convError) throw new Error(convError.message);

    const convCountMap: Record<string, number> = {};
    for (const conv of convCounts || []) {
      convCountMap[conv.lead_id] = (convCountMap[conv.lead_id] || 0) + 1;
    }

    // Stats: total count and avg score
    const { count: statsTotal, error: countError } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true });
    if (countError) throw new Error(countError.message);

    const { data: allLeadsForAvg, error: avgError } = await supabase
      .from('leads')
      .select('score');
    if (avgError) throw new Error(avgError.message);

    const avgScore = allLeadsForAvg && allLeadsForAvg.length > 0
      ? Math.round(allLeadsForAvg.reduce((sum: number, l: { score: number }) => sum + l.score, 0) / allLeadsForAvg.length)
      : 0;

    // Status counts: group by status
    const { data: allLeadsForStatus, error: statusError } = await supabase
      .from('leads')
      .select('status');
    if (statusError) throw new Error(statusError.message);

    const statusMap: Record<string, number> = {};
    for (const l of allLeadsForStatus || []) {
      statusMap[l.status] = (statusMap[l.status] || 0) + 1;
    }

    // Score distribution
    const scoreDistribution: Array<{ score: number; _count: { score: number } }> = [];
    const scoreMap: Record<number, number> = {};
    for (const l of allLeadsForAvg || []) {
      scoreMap[l.score] = (scoreMap[l.score] || 0) + 1;
    }
    for (const [score, count] of Object.entries(scoreMap)) {
      scoreDistribution.push({
        score: Number(score),
        _count: { score: count },
      });
    }

    // Map leads with conversation counts
    const mappedLeads = (leads || []).map((row) => ({
      ...mapLead(row),
      _count: {
        conversations: convCountMap[row.id] || 0,
      },
    }));

    return NextResponse.json({
      leads: mappedLeads,
      total: total || 0,
      page,
      limit,
      stats: {
        total: statsTotal || 0,
        avgScore,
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
    const { data, error } = await supabase
      .from('leads')
      .insert({
        name: body.name || 'Anonymous',
        email: body.email || null,
        phone: body.phone || null,
        company: body.company || null,
        budget: body.budget || null,
        interests: body.interests || null,
        score: body.score || 0,
        status: body.status || 'new',
        source: body.source || 'chat',
        notes: body.notes || null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({ lead: mapLead(data) }, { status: 201 });
  } catch (error) {
    console.error('Lead create error:', error);
    return NextResponse.json(
      { error: 'Failed to create lead' },
      { status: 500 }
    );
  }
}
