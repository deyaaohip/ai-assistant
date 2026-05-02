'use client';

import { cn } from '@/lib/utils';
import { Bot, User } from 'lucide-react';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp?: Date;
  products?: Array<{
    id: string;
    name: string;
    description: string;
    price: number;
    category: string;
    rating: number;
    inStock: boolean;
    featured: boolean;
    tags?: string | null;
  }>;
}

const CATEGORY_COLORS: Record<string, string> = {
  'Electronics': 'bg-blue-50 text-blue-600 border-blue-100',
  'Fashion': 'bg-amber-50 text-amber-600 border-amber-100',
  'Home & Kitchen': 'bg-orange-50 text-orange-600 border-orange-100',
  'Sports': 'bg-green-50 text-green-600 border-green-100',
  'Beauty': 'bg-pink-50 text-pink-600 border-pink-100',
};

const CATEGORY_ICONS: Record<string, string> = {
  'Electronics': '🎧',
  'Fashion': '👜',
  'Home & Kitchen': '☕',
  'Sports': '🏋️',
  'Beauty': '✨',
};

// Detect if text is primarily Arabic
function isArabicText(text: string): boolean {
  const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const arabicMatches = text.match(new RegExp(arabicRegex.source, 'g')) || [];
  // If more than 30% of non-whitespace characters are Arabic, treat as Arabic
  const cleanText = text.replace(/\s/g, '');
  if (cleanText.length === 0) return false;
  const arabicChars = arabicMatches.join('').length;
  return arabicChars / cleanText.length > 0.3;
}

function MiniProductCard({ product }: { product: ChatMessage['products'][number] }) {
  const colorClass = CATEGORY_COLORS[product.category] || 'bg-gray-50 text-gray-600 border-gray-100';
  const emoji = CATEGORY_ICONS[product.category] || '🛍️';

  return (
    <div className={cn('rounded-lg border p-2.5 flex gap-2.5 items-center', colorClass)}>
      <div className="w-9 h-9 rounded-md bg-white/60 flex items-center justify-center text-lg flex-shrink-0">
        {emoji}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold truncate leading-tight">{product.name}</p>
        <p className="text-[10px] opacity-70 truncate">{product.category}</p>
        <p className="text-xs font-bold mt-0.5">${product.price.toFixed(2)}</p>
      </div>
      {!product.inStock && (
        <span className="text-[9px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-medium flex-shrink-0">
          Out
        </span>
      )}
    </div>
  );
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  const hasArabic = isArabicText(message.content);

  const timeStr = message.timestamp
    ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div
      className={cn(
        'flex gap-2.5 sm:gap-3 animate-fade-in-up',
        isUser ? 'flex-row-reverse' : 'flex-row',
        hasArabic && 'direction-rtl'
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          'w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5',
          isUser ? 'bg-secondary' : 'bg-primary text-primary-foreground'
        )}
      >
        {isUser ? <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
      </div>

      {/* Message Content */}
      <div className={cn('max-w-[85%] sm:max-w-[75%] space-y-1.5', isUser ? 'items-end' : 'items-start')}>
        {/* Bubble */}
        <div
          className={cn(
            'rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-sm leading-relaxed',
            isUser
              ? 'bg-primary text-primary-foreground rounded-br-md'
              : 'bg-card border shadow-sm rounded-bl-md'
          )}
          dir={hasArabic ? 'rtl' : 'ltr'}
          style={{ textAlign: hasArabic ? 'right' : 'left' }}
        >
          <div className="whitespace-pre-wrap break-words">{message.content}</div>
        </div>

        {/* Product recommendations */}
        {message.products && message.products.length > 0 && (
          <div className="space-y-2 w-full max-w-xs sm:max-w-sm" dir="ltr">
            {message.products.map((product) => (
              <MiniProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Timestamp */}
        {timeStr && (
          <p className="text-[10px] text-muted-foreground px-1">
            {timeStr}
          </p>
        )}
      </div>
    </div>
  );
}
