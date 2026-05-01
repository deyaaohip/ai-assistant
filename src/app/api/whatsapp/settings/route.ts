import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Get WhatsApp settings
export async function GET() {
  try {
    let settings = await db.whatsAppSettings.findUnique({
      where: { id: 'default' },
    });

    // Create default if not exists
    if (!settings) {
      settings = await db.whatsAppSettings.create({
        data: { id: 'default' },
      });
    }

    // Mask the API token
    const maskedSettings = {
      ...settings,
      apiToken: settings.apiToken
        ? settings.apiToken.slice(0, 6) + '••••••••'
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

    const settings = await db.whatsAppSettings.upsert({
      where: { id: 'default' },
      update: {
        ...(phoneNumber !== undefined && { phoneNumber }),
        ...(businessId !== undefined && { businessId }),
        ...(apiToken !== undefined && { apiToken }),
        ...(template !== undefined && { template }),
        ...(autoReply !== undefined && { autoReply }),
        ...(active !== undefined && { active }),
      },
      create: {
        id: 'default',
        phoneNumber: phoneNumber || null,
        businessId: businessId || null,
        apiToken: apiToken || null,
        template: template || null,
        autoReply: autoReply !== undefined ? autoReply : true,
        active: active !== undefined ? active : false,
      },
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Update WhatsApp settings error:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
