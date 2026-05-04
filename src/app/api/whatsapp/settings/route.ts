import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

function mapSettings(row: Record<string, unknown>) {
  return {
    id: row.id,
    phoneNumber: row.phone_number,
    businessId: row.business_id,
    apiToken: row.api_token,
    webhookUrl: row.webhook_url,
    verified: row.verified,
    active: row.active,
    template: row.template,
    autoReply: row.auto_reply,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// GET - Get WhatsApp settings
export async function GET() {
  try {
    let settingsRow: Record<string, unknown> | null = null;

    const { data, error } = await supabase
      .from('whatsapp_settings')
      .select('*')
      .eq('id', 'default')
      .single();

    if (error && error.code === 'PGRST116') {
      // Not found - create default
      const { data: newSettings, error: createError } = await supabase
        .from('whatsapp_settings')
        .insert({ id: 'default' })
        .select()
        .single();
      if (createError) throw new Error(createError.message);
      settingsRow = newSettings;
    } else if (error) {
      throw new Error(error.message);
    } else {
      settingsRow = data;
    }

    const settings = mapSettings(settingsRow!);

    // Mask the API token
    const apiTokenStr = settings.apiToken as string | null | undefined;
    const maskedSettings = {
      ...settings,
      apiToken: apiTokenStr
        ? apiTokenStr.slice(0, 6) + '••••••••'
        : null,
    };

    return NextResponse.json({ settings: maskedSettings });
  } catch (error) {
    console.error('Get WhatsApp settings error:', error);
    return NextResponse.json(
      { error: 'Failed to get settings' },
      { status: 500 }
    );
  }
}

// PUT - Update WhatsApp settings
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { phoneNumber, businessId, apiToken, template, autoReply, active } = body;

    const updateData: Record<string, unknown> = {};
    if (phoneNumber !== undefined) updateData.phone_number = phoneNumber;
    if (businessId !== undefined) updateData.business_id = businessId;
    if (apiToken !== undefined) updateData.api_token = apiToken;
    if (template !== undefined) updateData.template = template;
    if (autoReply !== undefined) updateData.auto_reply = autoReply;
    if (active !== undefined) updateData.active = active;

    // Upsert: try update first, if no rows affected, insert
    const { count, error: updateError } = await supabase
      .from('whatsapp_settings')
      .update(updateData)
      .eq('id', 'default');

    if (updateError) throw new Error(updateError.message);

    if (!count || count === 0) {
      const { data, error: insertError } = await supabase
        .from('whatsapp_settings')
        .insert({
          id: 'default',
          phone_number: phoneNumber || null,
          business_id: businessId || null,
          api_token: apiToken || null,
          template: template || null,
          auto_reply: autoReply !== undefined ? autoReply : true,
          active: active !== undefined ? active : false,
        })
        .select()
        .single();
      if (insertError) throw new Error(insertError.message);
      return NextResponse.json({ settings: mapSettings(data) });
    }

    // Fetch the updated settings
    const { data, error: fetchError } = await supabase
      .from('whatsapp_settings')
      .select('*')
      .eq('id', 'default')
      .single();
    if (fetchError) throw new Error(fetchError.message);

    return NextResponse.json({ settings: mapSettings(data) });
  } catch (error) {
    console.error('Update WhatsApp settings error:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
