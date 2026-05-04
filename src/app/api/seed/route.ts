import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const PRODUCTS = [
  // Electronics
  {
    name: 'Wireless Noise-Canceling Headphones',
    description: 'Premium over-ear headphones with active noise cancellation, 30-hour battery life, and crystal-clear audio.',
    price: 249.99,
    category: 'Electronics',
    tags: JSON.stringify(['audio', 'wireless', 'premium']),
    rating: 4.7,
    in_stock: true,
    featured: true,
  },
  {
    name: 'Smart Fitness Watch Pro',
    description: 'Track your health with heart rate, SpO2, sleep tracking, GPS, and 7-day battery life.',
    price: 199.99,
    category: 'Electronics',
    tags: JSON.stringify(['wearable', 'fitness', 'smart']),
    rating: 4.5,
    in_stock: true,
    featured: true,
  },
  {
    name: 'Portable Bluetooth Speaker',
    description: 'Waterproof, 360° sound, 20-hour playtime. Perfect for outdoor adventures.',
    price: 79.99,
    category: 'Electronics',
    tags: JSON.stringify(['audio', 'portable', 'waterproof']),
    rating: 4.3,
    in_stock: true,
    featured: false,
  },
  {
    name: 'Adjustable Tablet Stand',
    description: 'Ergonomic aluminum stand compatible with all tablets and phones. Foldable design.',
    price: 39.99,
    category: 'Electronics',
    tags: JSON.stringify(['accessory', 'ergonomic', 'stand']),
    rating: 4.2,
    in_stock: true,
    featured: false,
  },
  // Fashion
  {
    name: 'Premium Leather Wallet',
    description: 'Handcrafted genuine leather bifold wallet with RFID blocking technology.',
    price: 59.99,
    category: 'Fashion',
    tags: JSON.stringify(['leather', 'accessory', 'premium']),
    rating: 4.6,
    in_stock: true,
    featured: true,
  },
  {
    name: 'Polarized Aviator Sunglasses',
    description: 'UV400 protection with lightweight titanium frame and anti-glare lenses.',
    price: 89.99,
    category: 'Fashion',
    tags: JSON.stringify(['eyewear', 'polarized', 'fashion']),
    rating: 4.4,
    in_stock: true,
    featured: false,
  },
  {
    name: 'Organic Cotton Crew T-Shirt',
    description: 'Ultra-soft 100% organic cotton tee. Sustainably sourced and ethically made.',
    price: 34.99,
    category: 'Fashion',
    tags: JSON.stringify(['clothing', 'organic', 'sustainable']),
    rating: 4.1,
    in_stock: true,
    featured: false,
  },
  // Home & Kitchen
  {
    name: ' programmable Coffee Maker',
    description: '12-cup programmable brewer with thermal carafe, auto-shutoff, and brew strength control.',
    price: 129.99,
    category: 'Home & Kitchen',
    tags: JSON.stringify(['kitchen', 'coffee', 'appliance']),
    rating: 4.5,
    in_stock: true,
    featured: true,
  },
  {
    name: 'LED Desk Lamp with Wireless Charger',
    description: 'Adjustable brightness and color temperature. Built-in 10W Qi wireless charging pad.',
    price: 49.99,
    category: 'Home & Kitchen',
    tags: JSON.stringify(['lighting', 'office', 'wireless']),
    rating: 4.3,
    in_stock: true,
    featured: false,
  },
  {
    name: 'Ceramic Plant Pot Set',
    description: 'Set of 3 minimalist ceramic pots with drainage holes and bamboo saucers.',
    price: 44.99,
    category: 'Home & Kitchen',
    tags: JSON.stringify(['home', 'garden', 'decor']),
    rating: 4.0,
    in_stock: true,
    featured: false,
  },
  // Sports
  {
    name: 'Non-Slip Yoga Mat',
    description: 'Extra thick 6mm eco-friendly TPE mat. Perfect for yoga, pilates, and stretching.',
    price: 29.99,
    category: 'Sports',
    tags: JSON.stringify(['yoga', 'fitness', 'eco-friendly']),
    rating: 4.4,
    in_stock: true,
    featured: true,
  },
  {
    name: 'Insulated Stainless Steel Water Bottle',
    description: '32oz double-wall vacuum insulated. Keeps drinks cold 24h or hot 12h. BPA-free.',
    price: 24.99,
    category: 'Sports',
    tags: JSON.stringify(['hydration', 'insulated', 'sports']),
    rating: 4.6,
    in_stock: true,
    featured: false,
  },
  // Beauty
  {
    name: 'Hyaluronic Acid Face Moisturizer',
    description: 'Lightweight, oil-free formula with hyaluronic acid and vitamin C for all skin types.',
    price: 38.99,
    category: 'Beauty',
    tags: JSON.stringify(['skincare', 'moisturizer', 'hyaluronic']),
    rating: 4.5,
    in_stock: true,
    featured: true,
  },
  {
    name: 'Organic Lip Balm Set',
    description: 'Set of 4 natural lip balms: Coconut, Berry, Vanilla, and unscented. Beeswax base.',
    price: 14.99,
    category: 'Beauty',
    tags: JSON.stringify(['beauty', 'organic', 'lip care']),
    rating: 4.2,
    in_stock: true,
    featured: false,
  },
  {
    name: 'Vitamin C Brightening Serum',
    description: 'Professional grade 20% vitamin C serum with hyaluronic acid and vitamin E.',
    price: 44.99,
    category: 'Beauty',
    tags: JSON.stringify(['skincare', 'serum', 'vitamin-c']),
    rating: 4.3,
    in_stock: true,
    featured: false,
  },
  {
    name: 'Bamboo Makeup Brush Set',
    description: '12-piece professional brush set with eco-friendly bamboo handles and vegan bristles.',
    price: 32.99,
    category: 'Beauty',
    tags: JSON.stringify(['beauty', 'tools', 'eco-friendly']),
    rating: 4.1,
    in_stock: false,
    featured: false,
  },
];

const SAMPLE_LEADS = [
  {
    name: 'Sarah Johnson',
    email: 'sarah@example.com',
    phone: '+1-555-0101',
    company: 'TechStart Inc.',
    budget: '$500-$1000',
    interests: JSON.stringify(['Electronics', 'Home & Kitchen']),
    score: 72,
    status: 'qualified',
    source: 'chat',
    notes: 'Interested in setting up home office',
  },
  {
    name: 'Mike Chen',
    email: 'mike.chen@corporate.com',
    phone: '+1-555-0202',
    company: 'Global Solutions Ltd.',
    budget: '$1000-$5000',
    interests: JSON.stringify(['Electronics', 'Fashion']),
    score: 88,
    status: 'hot',
    source: 'referral',
    notes: 'Bulk order inquiry for employee gifts',
  },
  {
    name: 'Emily Rodriguez',
    email: 'emily.r@gmail.com',
    phone: '+1-555-0303',
    company: null,
    budget: '$100-$500',
    interests: JSON.stringify(['Beauty', 'Sports']),
    score: 45,
    status: 'new',
    source: 'chat',
    notes: 'Browsing for personal use',
  },
  {
    name: 'David Kim',
    email: 'david.kim@startup.io',
    phone: null,
    company: 'InnovateTech',
    budget: '$2000-$10000',
    interests: JSON.stringify(['Electronics', 'Home & Kitchen', 'Sports']),
    score: 65,
    status: 'qualified',
    source: 'form',
    notes: 'Setting up new office space',
  },
  {
    name: 'Lisa Thompson',
    email: 'lisa.t@retailco.com',
    phone: '+1-555-0505',
    company: 'RetailCo',
    budget: '$5000+',
    interests: JSON.stringify(['Fashion', 'Beauty', 'Home & Kitchen']),
    score: 92,
    status: 'converted',
    source: 'referral',
    notes: 'Signed contract for corporate gifting program',
  },
];

export async function POST(request: NextRequest) {
  try {
    // Clear existing data - conversations first due to FK constraints
    const { error: convDeleteError } = await supabase
      .from('conversations')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (convDeleteError) throw new Error(convDeleteError.message);

    const { error: msgDeleteError } = await supabase
      .from('whatsapp_messages')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (msgDeleteError) throw new Error(msgDeleteError.message);

    const { error: leadDeleteError } = await supabase
      .from('leads')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (leadDeleteError) throw new Error(leadDeleteError.message);

    const { error: prodDeleteError } = await supabase
      .from('products')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (prodDeleteError) throw new Error(prodDeleteError.message);

    // Seed products
    const { error: prodInsertError } = await supabase
      .from('products')
      .insert(PRODUCTS);
    if (prodInsertError) throw new Error(prodInsertError.message);

    // Seed leads with sample conversations
    for (const lead of SAMPLE_LEADS) {
      const { data: createdLead, error: leadInsertError } = await supabase
        .from('leads')
        .insert(lead)
        .select()
        .single();
      if (leadInsertError) throw new Error(leadInsertError.message);

      const leadId = createdLead.id;
      const firstName = (createdLead.name as string).split(' ')[0];

      // Add some sample conversations for each lead
      const sampleConversations = [
        {
          lead_id: leadId,
          role: 'assistant',
          content: `Hi ${firstName}! 👋 Welcome to RetailAI. I'm Alex, your personal shopping assistant. How can I help you today?`,
          created_at: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          lead_id: leadId,
          role: 'user',
          content: 'I\'m looking for some recommendations.',
          created_at: new Date(Date.now() - 3500000).toISOString(),
        },
        {
          lead_id: leadId,
          role: 'assistant',
          content: `I'd love to help you find the perfect items! Could you tell me a bit about what you're looking for? What categories interest you, and do you have a budget range in mind?`,
          created_at: new Date(Date.now() - 3400000).toISOString(),
        },
      ];

      const { error: convInsertError } = await supabase
        .from('conversations')
        .insert(sampleConversations);
      if (convInsertError) throw new Error(convInsertError.message);
    }

    return NextResponse.json({
      success: true,
      message: `Seeded ${PRODUCTS.length} products and ${SAMPLE_LEADS.length} leads successfully.`,
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to seed database' },
      { status: 500 }
    );
  }
}
