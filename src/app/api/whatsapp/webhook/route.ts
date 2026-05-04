import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import ZAI from 'z-ai-web-dev-sdk';

const SYSTEM_PROMPT = `You are "Alex", a friendly retail sales assistant for RetailAI. You communicate via WhatsApp with customers. Be concise (WhatsApp messages should be shorter than regular chat). Use emojis occasionally. Help customers find products and naturally qualify them as leads.

## Product Categories: Electronics, Fashion, Home & Kitchen, Sports, Beauty

## Response Format:
Include a JSON metadata block at the end:
\`\`\`metadata
{"leadScore": 45, "leadStatus": "qualified", "extractedName": "John", "extractedEmail": null, "extractedPhone": "+1234567890", "extractedCompany": null, "extractedBudget": "$500", "extractedInterests": ["Electronics"], "recommendedProducts": ["Wireless Noise-Canceling Headphones"]}
\`\`\`

Keep messages brief and WhatsApp-friendly. Use line breaks for readability.`;

function parseMetadata(text: string) {
  const match = text.match(/```metadata\n([\s\S]*?)```/);
  if (match) {
    try { return JSON.parse(match[1]); } catch { return null; }
  }
  return null;
}

function stripMetadata(text: string) {
  return text.replace(/```metadata\n[\s\S]*?```/g, '').trim();
}

// GET - WhatsApp verification (Meta webhook verification)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('hub.mode');
    const token = searchParams.get('hub.verify_token');
    const challenge = searchParams.get('hub.challenge');

    if (mode === 'subscribe' && token === 'retailai_verify_token' && challenge) {
      // Upsert: try update first, if no rows affected, insert
      const { count, error: updateError } = await supabase
        .from('whatsapp_settings')
        .update({ verified: true })
        .eq('id', 'default');

      if (updateError) throw new Error(updateError.message);

      if (!count || count === 0) {
        const { error: insertError } = await supabase
          .from('whatsapp_settings')
          .insert({ id: 'default', verified: true });
        if (insertError) throw new Error(insertError.message);
      }

      return new NextResponse(challenge, {
        headers: { 'Content-Type': 'text/plain' },
      });
    }

    return NextResponse.json({ error: 'Verification failed' }, { status: 403 });
  } catch (error) {
    console.error('WhatsApp verification error:', error);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}

// POST - Receive incoming WhatsApp message
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Handle Meta WhatsApp webhook format
    let waPhone = '';
    let waName = '';
    let messageContent = '';

    // Standard Meta WhatsApp format
    if (body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0]) {
      const msg = body.entry[0].changes[0].value.messages[0];
      waPhone = msg.from;
      messageContent = msg.text?.body || '';

      // Try to get contact name
      const contacts = body.entry[0].changes[0].value.contacts;
      if (contacts?.[0]) {
        waName = contacts[0].profile?.name || contacts[0].wa_id || '';
      }
    }
    // Simplified format for testing/simulator
    else if (body.phone && body.message) {
      waPhone = body.phone;
      waName = body.name || '';
      messageContent = body.message;
    } else {
      return NextResponse.json({ error: 'No message found' }, { status: 400 });
    }

    if (!messageContent.trim()) {
      return NextResponse.json({ error: 'Empty message' }, { status: 400 });
    }

    // Find or create lead by phone
    const { data: existingLead, error: findLeadError } = await supabase
      .from('leads')
      .select('*')
      .eq('phone', waPhone)
      .limit(1)
      .single();

    if (findLeadError && findLeadError.code !== 'PGRST116') {
      throw new Error(findLeadError.message);
    }

    let leadRow;
    if (!existingLead) {
      const { data, error: createLeadError } = await supabase
        .from('leads')
        .insert({
          name: waName || 'WhatsApp User',
          phone: waPhone,
          source: 'whatsapp',
          status: 'new',
        })
        .select()
        .single();
      if (createLeadError) throw new Error(createLeadError.message);
      leadRow = data;
    } else {
      leadRow = existingLead;
    }

    const leadId = leadRow.id;

    // Save incoming message
    const { error: msgError1 } = await supabase
      .from('whatsapp_messages')
      .insert({
        wa_phone: waPhone,
        wa_name: waName || null,
        direction: 'incoming',
        content: messageContent,
        lead_id: leadId,
        status: 'delivered',
      });
    if (msgError1) throw new Error(msgError1.message);

    // Save to conversation history
    const { error: convError1 } = await supabase
      .from('conversations')
      .insert({
        lead_id: leadId,
        role: 'user',
        content: messageContent,
        channel: 'whatsapp',
      });
    if (convError1) throw new Error(convError1.message);

    // Fetch recent conversation history for context
    const { data: recentConversations, error: recentError } = await supabase
      .from('conversations')
      .select('*')
      .eq('lead_id', leadId)
      .eq('channel', 'whatsapp')
      .order('created_at', { ascending: true })
      .limit(20);
    if (recentError) throw new Error(recentError.message);

    // Fetch products for context
    const { data: products, error: prodError } = await supabase
      .from('products')
      .select('*');
    if (prodError) throw new Error(prodError.message);

    const productCatalog = (products || [])
      .map((p) => `- ${p.name} ($${p.price}) - ${p.category}`)
      .join('\n');

    // Build AI messages
    const aiMessages = [
      {
        role: 'system' as const,
        content: SYSTEM_PROMPT + '\n\n## Catalog:\n' + productCatalog,
      },
      ...(recentConversations || []).slice(0, -1).map((c) => ({
        role: (c.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: c.content,
      })),
      { role: 'user' as const, content: messageContent },
    ];

    // Call AI
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: aiMessages,
      temperature: 0.7,
    });

    const aiResponse = completion.choices[0]?.message?.content || 'Thanks for reaching out! How can I help you today?';
    const metadata = parseMetadata(aiResponse);
    const displayMessage = stripMetadata(aiResponse);

    // Save outgoing message
    const { error: msgError2 } = await supabase
      .from('whatsapp_messages')
      .insert({
        wa_phone: waPhone,
        wa_name: waName || null,
        direction: 'outgoing',
        content: displayMessage,
        lead_id: leadId,
        status: 'sent',
      });
    if (msgError2) throw new Error(msgError2.message);

    // Save to conversation
    const { error: convError2 } = await supabase
      .from('conversations')
      .insert({
        lead_id: leadId,
        role: 'assistant',
        content: displayMessage,
        channel: 'whatsapp',
        metadata: metadata ? JSON.stringify(metadata) : null,
      });
    if (convError2) throw new Error(convError2.message);

    // Update lead info from metadata
    if (metadata) {
      const updateData: Record<string, unknown> = {};
      if (metadata.extractedName && metadata.extractedName !== 'WhatsApp User') {
        updateData.name = metadata.extractedName;
      }
      if (metadata.extractedEmail) updateData.email = metadata.extractedEmail;
      if (metadata.extractedPhone) updateData.phone = metadata.extractedPhone;
      if (metadata.extractedCompany) updateData.company = metadata.extractedCompany;
      if (metadata.extractedBudget) updateData.budget = metadata.extractedBudget;
      if (metadata.extractedInterests?.length) {
        updateData.interests = JSON.stringify(metadata.extractedInterests);
      }
      if (metadata.leadScore !== undefined) {
        updateData.score = Math.min(100, Math.max(0, metadata.leadScore));
      }
      if (metadata.leadStatus) updateData.status = metadata.leadStatus;

      if (Object.keys(updateData).length > 0) {
        const { error: updateError } = await supabase
          .from('leads')
          .update(updateData)
          .eq('id', leadId);
        if (updateError) throw new Error(updateError.message);
      }
    }

    return NextResponse.json({
      success: true,
      reply: displayMessage,
      leadId,
    });
  } catch (error) {
    console.error('WhatsApp webhook error:', error);
    return NextResponse.json(
      { error: 'Failed to process message' },
      { status: 500 }
    );
  }
}
