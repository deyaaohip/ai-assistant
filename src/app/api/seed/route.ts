import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const PRODUCTS = [
  // Electronics
  {
    name: 'Wireless Noise-Canceling Headphones',
    description: 'Premium over-ear headphones with active noise cancellation, 30-hour battery life, and crystal-clear audio.',
    price: 249.99,
    category: 'Electronics',
    tags: JSON.stringify(['audio', 'wireless', 'premium']),
    rating: 4.7,
    inStock: true,
    featured: true,
  },
  {
    name: 'Smart Fitness Watch Pro',
    description: 'Track your health with heart rate, SpO2, sleep tracking, GPS, and 7-day battery life.',
    price: 199.99,
    category: 'Electronics',
    tags: JSON.stringify(['wearable', 'fitness', 'smart']),
    rating: 4.5,
    inStock: true,
    featured: true,
  },
  {
    name: 'Portable Bluetooth Speaker',
    description: 'Waterproof, 360° sound, 20-hour playtime. Perfect for outdoor adventures.',
    price: 79.99,
    category: 'Electronics',
    tags: JSON.stringify(['audio', 'portable', 'waterproof']),
    rating: 4.3,
    inStock: true,
    featured: false,
  },
  {
    name: 'Adjustable Tablet Stand',
    description: 'Ergonomic aluminum stand compatible with all tablets and phones. Foldable design.',
    price: 39.99,
    category: 'Electronics',
    tags: JSON.stringify(['accessory', 'ergonomic', 'stand']),
    rating: 4.2,
    inStock: true,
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
    inStock: true,
    featured: true,
  },
  {
    name: 'Polarized Aviator Sunglasses',
    description: 'UV400 protection with lightweight titanium frame and anti-glare lenses.',
    price: 89.99,
    category: 'Fashion',
    tags: JSON.stringify(['eyewear', 'polarized', 'fashion']),
    rating: 4.4,
    inStock: true,
    featured: false,
  },
  {
    name: 'Organic Cotton Crew T-Shirt',
    description: 'Ultra-soft 100% organic cotton tee. Sustainably sourced and ethically made.',
    price: 34.99,
    category: 'Fashion',
    tags: JSON.stringify(['clothing', 'organic', 'sustainable']),
    rating: 4.1,
    inStock: true,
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
    inStock: true,
    featured: true,
  },
  {
    name: 'LED Desk Lamp with Wireless Charger',
    description: 'Adjustable brightness and color temperature. Built-in 10W Qi wireless charging pad.',
    price: 49.99,
    category: 'Home & Kitchen',
    tags: JSON.stringify(['lighting', 'office', 'wireless']),
    rating: 4.3,
    inStock: true,
    featured: false,
  },
  {
    name: 'Ceramic Plant Pot Set',
    description: 'Set of 3 minimalist ceramic pots with drainage holes and bamboo saucers.',
    price: 44.99,
    category: 'Home & Kitchen',
    tags: JSON.stringify(['home', 'garden', 'decor']),
    rating: 4.0,
    inStock: true,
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
    inStock: true,
    featured: true,
  },
  {
    name: 'Insulated Stainless Steel Water Bottle',
    description: '32oz double-wall vacuum insulated. Keeps drinks cold 24h or hot 12h. BPA-free.',
    price: 24.99,
    category: 'Sports',
    tags: JSON.stringify(['hydration', 'insulated', 'sports']),
    rating: 4.6,
    inStock: true,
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
    inStock: true,
    featured: true,
  },
  {
    name: 'Organic Lip Balm Set',
    description: 'Set of 4 natural lip balms: Coconut, Berry, Vanilla, and unscented. Beeswax base.',
    price: 14.99,
    category: 'Beauty',
    tags: JSON.stringify(['beauty', 'organic', 'lip care']),
    rating: 4.2,
    inStock: true,
    featured: false,
  },
  {
    name: 'Vitamin C Brightening Serum',
    description: 'Professional grade 20% vitamin C serum with hyaluronic acid and vitamin E.',
    price: 44.99,
    category: 'Beauty',
    tags: JSON.stringify(['skincare', 'serum', 'vitamin-c']),
    rating: 4.3,
    inStock: true,
    featured: false,
  },
  {
    name: 'Bamboo Makeup Brush Set',
    description: '12-piece professional brush set with eco-friendly bamboo handles and vegan bristles.',
    price: 32.99,
    category: 'Beauty',
    tags: JSON.stringify(['beauty', 'tools', 'eco-friendly']),
    rating: 4.1,
    inStock: false,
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
    // Clear existing data
    await db.conversation.deleteMany();
    await db.lead.deleteMany();
    await db.product.deleteMany();

    // Seed products
    for (const product of PRODUCTS) {
      await db.product.create({ data: product });
    }

    // Seed leads with sample conversations
    for (const lead of SAMPLE_LEADS) {
      const createdLead = await db.lead.create({ data: lead });

      // Add some sample conversations for each lead
      const sampleConversations = [
        {
          leadId: createdLead.id,
          role: 'assistant',
          content: `Hi ${createdLead.name.split(' ')[0]}! 👋 Welcome to RetailAI. I'm Alex, your personal shopping assistant. How can I help you today?`,
          createdAt: new Date(Date.now() - 3600000),
        },
        {
          leadId: createdLead.id,
          role: 'user',
          content: 'I\'m looking for some recommendations.',
          createdAt: new Date(Date.now() - 3500000),
        },
        {
          leadId: createdLead.id,
          role: 'assistant',
          content: `I'd love to help you find the perfect items! Could you tell me a bit about what you're looking for? What categories interest you, and do you have a budget range in mind?`,
          createdAt: new Date(Date.now() - 3400000),
        },
      ];

      for (const conv of sampleConversations) {
        await db.conversation.create({ data: conv });
      }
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
