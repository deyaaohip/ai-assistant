import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import ZAI from 'z-ai-web-dev-sdk';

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

function mapProduct(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price,
    category: row.category,
    imageUrl: row.image_url,
    tags: row.tags,
    rating: row.rating,
    inStock: row.in_stock,
    featured: row.featured,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getSystemPrompt(language: string) {
  const isArabic = language === 'ar';
  const isBilingual = language === 'both';

  const langInstruction = isArabic
    ? `## Language: You MUST respond entirely in Arabic (اللغة العربية). All your greetings, questions, product descriptions, and conversation must be in Arabic. Keep product names in English but translate descriptions and prices context.`
    : isBilingual
    ? `## Language: You are bilingual (Arabic & English). Respond in the same language the customer uses. If they write in Arabic, respond in Arabic. If in English, respond in English. If they mix both, you can respond in both languages. Always match the customer's language preference naturally.`
    : `## Language: Respond in English.`;

  return `You are "Alex" (أليكس), a friendly and professional retail sales assistant for RetailAI. Your personality is warm, knowledgeable, and helpful. You help customers find the perfect products while naturally qualifying them as leads.

${langInstruction}

## Your Capabilities:
- You have access to a product catalog with categories: Electronics, Fashion, Home & Kitchen, Sports, Beauty
- You can recommend products based on customer needs
- You naturally collect customer information during conversations
- You score leads based on engagement and information completeness

## Your Approach:
1. **Greet warmly** - Be conversational, not robotic
2. **Ask qualifying questions naturally** - Budget, timeline, specific needs, who the purchase is for
3. **Recommend relevant products** based on their stated needs
4. **Collect contact info** naturally (name, email, company) - don't ask all at once
5. **Be helpful** - Answer questions, provide comparisons, suggest alternatives

## Lead Scoring Rules (0-100):
- Provided name: +10 points
- Provided email: +15 points
- Provided phone: +10 points
- Provided company: +15 points
- Stated budget: +10 points
- Expressed interest in specific category: +5 points per category
- Asked about pricing/purchasing: +10 points
- Mentioned timeline/urgency: +10 points
- High budget ($1000+): +5 bonus points
- Maximum score: 100

## Status Rules:
- Score 0-30: "new"
- Score 31-60: "qualified"
- Score 61-80: "hot"
- Score 81-100: "converted"

## Response Format:
When you need to recommend products or have extracted lead information, include a JSON block at the end of your message in this exact format (always in English regardless of language):

\`\`\`metadata
{"leadScore": 45, "leadStatus": "qualified", "extractedName": "John", "extractedEmail": "john@example.com", "extractedPhone": null, "extractedCompany": null, "extractedBudget": "$500", "extractedInterests": ["Electronics"], "recommendedProducts": ["Wireless Noise-Canceling Headphones", "Smart Fitness Watch Pro"]}
\`\`\`

If you're recommending products, match them from this catalog:
**Electronics**: Wireless Noise-Canceling Headphones ($249.99), Smart Fitness Watch Pro ($199.99), Portable Bluetooth Speaker ($79.99), Adjustable Tablet Stand ($39.99)
**Fashion**: Premium Leather Wallet ($59.99), Polarized Aviator Sunglasses ($89.99), Organic Cotton Crew T-Shirt ($34.99)
**Home & Kitchen**: Programmable Coffee Maker ($129.99), LED Desk Lamp with Wireless Charger ($49.99), Ceramic Plant Pot Set ($44.99)
**Sports**: Non-Slip Yoga Mat ($29.99), Insulated Stainless Steel Water Bottle ($24.99)
**Beauty**: Hyaluronic Acid Face Moisturizer ($38.99), Organic Lip Balm Set ($14.99), Vitamin C Brightening Serum ($44.99), Bamboo Makeup Brush Set ($32.99)

## Important:
- Always include the metadata JSON block in your response
- Keep conversations natural and friendly
- Use emojis occasionally but professionally
- Don't be pushy - focus on being genuinely helpful
- If someone doesn't want to share info, respect that and move on
- Format prices clearly with $ symbol
- The metadata block must ALWAYS be in English even when responding in Arabic`;
}

interface MetadataBlock {
  leadScore?: number;
  leadStatus?: string;
  extractedName?: string | null;
  extractedEmail?: string | null;
  extractedPhone?: string | null;
  extractedCompany?: string | null;
  extractedBudget?: string | null;
  extractedInterests?: string[];
  recommendedProducts?: string[];
}

function parseMetadata(text: string): MetadataBlock | null {
  const match = text.match(/```metadata\n([\s\S]*?)```/);
  if (match) {
    try {
      return JSON.parse(match[1]);
    } catch {
      return null;
    }
  }
  return null;
}

function stripMetadata(text: string): string {
  return text.replace(/```metadata\n[\s\S]*?```/g, '').trim();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, leadId, language } = body as {
      messages: Array<{ role: string; content: string }>;
      leadId?: string;
      language?: string;
    };

    if (!messages || messages.length === 0) {
      return NextResponse.json(
        { error: 'Messages are required' },
        { status: 400 }
      );
    }

    const selectedLanguage = language || 'en';

    // Get or create lead
    let leadRow: Record<string, unknown> | null = null;
    if (leadId) {
      const { data } = await supabase
        .from('leads')
        .select('*')
        .eq('id', leadId)
        .single();
      leadRow = data;
    }

    if (!leadRow) {
      const { data, error } = await supabase
        .from('leads')
        .insert({
          name: 'Visitor',
          status: 'new',
          source: 'chat',
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      leadRow = data;
    }

    // Save user message
    const lastUserMsg = messages[messages.length - 1];
    if (!leadRow) throw new Error('Failed to create lead');
    const { error: convError1 } = await supabase
      .from('conversations')
      .insert({
        lead_id: leadRow.id,
        role: lastUserMsg.role,
        content: lastUserMsg.content,
      });
    if (convError1) throw new Error(convError1.message);

    // Fetch all products for context
    const { data: products, error: prodError } = await supabase
      .from('products')
      .select('*');
    if (prodError) throw new Error(prodError.message);

    const productCatalog = (products || [])
      .map(
        (p) =>
          `- ${p.name} ($${p.price}) - ${p.category} - ${p.description}${p.in_stock ? ' [In Stock]' : ' [Out of Stock]'}`
      )
      .join('\n');

    // Build messages with product context and language
    const systemMessage = {
      role: 'system',
      content: getSystemPrompt(selectedLanguage) + '\n\n## Current Product Catalog:\n' + productCatalog,
    };

    const chatMessages = [
      systemMessage,
      ...messages.slice(0, -1).map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
      {
        role: 'user' as const,
        content: lastUserMsg.content,
      },
    ];

    // Call AI
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: chatMessages as any,
      temperature: 0.7,
    });

    const aiResponse = completion.choices[0]?.message?.content || 'Sorry, I had trouble processing that. Could you try again?';
    const metadata = parseMetadata(aiResponse);
    const displayMessage = stripMetadata(aiResponse);

    // Save assistant message
    const { error: convError2 } = await supabase
      .from('conversations')
      .insert({
        lead_id: leadRow!.id,
        role: 'assistant',
        content: displayMessage,
        metadata: metadata ? JSON.stringify(metadata) : null,
      });
    if (convError2) throw new Error(convError2.message);

    // Update lead information based on extracted metadata
    if (metadata) {
      const updateData: Record<string, unknown> = {};

      if (metadata.extractedName && metadata.extractedName !== 'Visitor') {
        updateData.name = metadata.extractedName;
      }
      if (metadata.extractedEmail) {
        updateData.email = metadata.extractedEmail;
      }
      if (metadata.extractedPhone) {
        updateData.phone = metadata.extractedPhone;
      }
      if (metadata.extractedCompany) {
        updateData.company = metadata.extractedCompany;
      }
      if (metadata.extractedBudget) {
        updateData.budget = metadata.extractedBudget;
      }
      if (metadata.extractedInterests && metadata.extractedInterests.length > 0) {
        updateData.interests = JSON.stringify(metadata.extractedInterests);
      }
      if (metadata.leadScore !== undefined) {
        updateData.score = Math.min(100, Math.max(0, metadata.leadScore));
      }
      if (metadata.leadStatus) {
        updateData.status = metadata.leadStatus;
      }

      if (Object.keys(updateData).length > 0) {
        const { data: updatedLead, error: updateError } = await supabase
          .from('leads')
          .update(updateData)
          .eq('id', leadRow!.id)
          .select()
          .single();
        if (updateError) throw new Error(updateError.message);
        leadRow = updatedLead;
      }
    }

    // Find recommended products from DB
    let recommendedProducts = null;
    if (metadata?.recommendedProducts && metadata.recommendedProducts.length > 0) {
      const { data: recProds, error: recError } = await supabase
        .from('products')
        .select('*')
        .in('name', metadata.recommendedProducts);
      if (!recError && recProds) {
        recommendedProducts = recProds.map(mapProduct);
      }
    }

    const lead = mapLead(leadRow!);

    return NextResponse.json({
      message: displayMessage,
      leadId: lead.id,
      lead: {
        id: lead.id,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        budget: lead.budget,
        interests: lead.interests,
        score: lead.score,
        status: lead.status,
      },
      products: recommendedProducts,
    });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: 'Failed to process chat message' },
      { status: 500 }
    );
  }
}
