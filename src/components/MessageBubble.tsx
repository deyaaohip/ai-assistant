'use client';

import { cn } from '@/lib/utils';
import { Bot, User } from 'lucide-react';
import { ProductCard } from './ProductCard';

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

interface MessageBubbleProps {
  message: ChatMessage;
  onProductRecommend?: (product: ChatMessage['products'][number]) => void;
}

export function MessageBubble({ message, onProductRecommend }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex gap-3 animate-fade-in-up', isUser ? 'flex-row-reverse' : 'flex-row')}>
      {/* Avatar */}
      <div
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
          isUser ? 'bg-secondary' : 'bg-primary text-primary-foreground'
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      {/* Message Content */}
      <div className={cn('max-w-[80%] space-y-2', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-sm leading-relaxed',
            isUser
              ? 'bg-primary text-primary-foreground rounded-br-md'
              : 'bg-card border shadow-sm rounded-bl-md'
          )}
        >
          <div className="whitespace-pre-wrap">{message.content}</div>
        </div>

        {/* Product recommendations */}
        {message.products && message.products.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-sm">
            {message.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                compact
              />
            ))}
          </div>
        )}

        {/* Timestamp */}
        {message.timestamp && (
          <p className="text-[10px] text-muted-foreground px-1">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </div>
    </div>
  );
}
