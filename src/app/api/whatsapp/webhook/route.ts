import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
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
      // Mark webhook as verified
      await db.whatsAppSettings.upsert({
        where: { id: 'default' },
        update: { verified: true },
        create: { id: 'default', verified: true },
      });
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
    let lead = await db.lead.findFirst({
      where: { phone: waPhone },
    });

    if (!lead) {
      lead = await db.lead.create({
        data: {
          name: waName || 'WhatsApp User',
          phone: waPhone,
          source: 'whatsapp',
          status: 'new',
        },
      });
    }

    // Save incoming message
    await db.whatsAppMessage.create({
      data: {
        waPhone,
        waName: waName || null,
        direction: 'incoming',
        content: messageContent,
        leadId: lead.id,
        status: 'delivered',
      },
    });

    // Save to conversation history
    await db.conversation.create({
      data: {
        leadId: lead.id,
        role: 'user',
        content: messageContent,
        channel: 'whatsapp',
      },
    });

    // Fetch recent conversation history for context
    const recentConversations = await db.conversation.findMany({
      where: { leadId: lead.id, channel: 'whatsapp' },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });

    // Fetch products for context
    const products = await db.product.findMany();
    const productCatalog = products
      .map((p) => `- ${p.name} ($${p.price}) - ${p.category}`)
      .join('\n');

    // Build AI messages
    const aiMessages = [
      {
        role: 'system' as const,
        content: SYSTEM_PROMPT + '\n\n## Catalog:\n' + productCatalog,
      },
      ...recentConversations.slice(0, -1).map((c) => ({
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
    await db.whatsAppMessage.create({
      data: {
        waPhone,
        waName: waName || null,
        direction: 'outgoing',
        content: displayMessage,
        leadId: lead.id,
        status: 'sent',
      },
    });

    // Save to conversation
    await db.conversation.create({
      data: {
        leadId: lead.id,
        role: 'assistant',
        content: displayMessage,
        channel: 'whatsapp',
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });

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
        await db.lead.update({ where: { id: lead.id }, data: updateData });
      }
    }

    return NextResponse.json({
      success: true,
      reply: displayMessage,
      leadId: lead.id,
    });
  } catch (error) {
    console.error('WhatsApp webhook error:', error);
    return NextResponse.json(
      { error: 'Failed to process message' },
      { status: 500 }
    );
  }
}
