'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  ShoppingBag, Headphones, Watch, Speaker, Laptop, Wallet, Sun,
  Shirt, Coffee, Lamp, Flower2, Dumbbell, Droplets, Sparkles,
  Paintbrush, MoreVertical, Pencil, Trash2,
} from 'lucide-react';
import { Star } from 'lucide-react';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Electronics': <Headphones className="h-6 w-6" />,
  'Fashion': <Wallet className="h-6 w-6" />,
  'Home & Kitchen': <Coffee className="h-6 w-6" />,
  'Sports': <Dumbbell className="h-6 w-6" />,
  'Beauty': <Sparkles className="h-6 w-6" />,
};

const CATEGORY_COLORS: Record<string, string> = {
  'Electronics': 'bg-blue-50 text-blue-600',
  'Fashion': 'bg-amber-50 text-amber-600',
  'Home & Kitchen': 'bg-orange-50 text-orange-600',
  'Sports': 'bg-green-50 text-green-600',
  'Beauty': 'bg-pink-50 text-pink-600',
};

const PRODUCT_ICONS: Record<string, React.ReactNode> = {
  'Wireless Noise-Canceling Headphones': <Headphones className="h-8 w-8" />,
  'Smart Fitness Watch Pro': <Watch className="h-8 w-8" />,
  'Portable Bluetooth Speaker': <Speaker className="h-8 w-8" />,
  'Adjustable Tablet Stand': <Laptop className="h-8 w-8" />,
  'Premium Leather Wallet': <Wallet className="h-8 w-8" />,
  'Polarized Aviator Sunglasses': <Sun className="h-8 w-8" />,
  'Organic Cotton Crew T-Shirt': <Shirt className="h-8 w-8" />,
  ' programmable Coffee Maker': <Coffee className="h-8 w-8" />,
  'LED Desk Lamp with Wireless Charger': <Lamp className="h-8 w-8" />,
  'Ceramic Plant Pot Set': <Flower2 className="h-8 w-8" />,
  'Non-Slip Yoga Mat': <Dumbbell className="h-8 w-8" />,
  'Insulated Stainless Steel Water Bottle': <Droplets className="h-8 w-8" />,
  'Hyaluronic Acid Face Moisturizer': <Sparkles className="h-8 w-8" />,
  'Organic Lip Balm Set': <Sparkles className="h-8 w-8" />,
  'Vitamin C Brightening Serum': <Sparkles className="h-8 w-8" />,
  'Bamboo Makeup Brush Set': <Paintbrush className="h-8 w-8" />,
};

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  rating: number;
  inStock: boolean;
  featured: boolean;
  tags?: string | null;
}

interface ProductCardProps {
  product: Product;
  onRecommend?: (product: Product) => void;
  onEdit?: (product: Product) => void;
  onDelete?: (product: Product) => void;
  compact?: boolean;
}

export function ProductCard({
  product,
  onRecommend,
  onEdit,
  onDelete,
  compact = false,
}: ProductCardProps) {
  const icon = PRODUCT_ICONS[product.name] || <ShoppingBag className="h-8 w-8" />;
  const colorClass = CATEGORY_COLORS[product.category] || 'bg-gray-50 text-gray-600';

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.5;
    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />);
      } else if (i === fullStars && hasHalf) {
        stars.push(<Star key={i} className="h-3 w-3 fill-amber-400/50 text-amber-400" />);
      } else {
        stars.push(<Star key={i} className="h-3 w-3 text-gray-200" />);
      }
    }
    return stars;
  };

  if (compact) {
    return (
      <Card className="overflow-hidden border-0 shadow-sm hover:shadow-md transition-all duration-200">
        <CardContent className="p-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass}`}>
              {icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{product.name}</p>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-primary">${product.price.toFixed(2)}</span>
                <div className="flex items-center gap-0.5">
                  {renderStars(product.rating)}
                </div>
              </div>
            </div>
            {(onEdit || onDelete) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {onEdit && (
                    <DropdownMenuItem onClick={() => onEdit(product)}>
                      <Pencil className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                  )}
                  {onDelete && (
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => onDelete(product)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 group relative">
      <CardContent className="p-0">
        {/* Actions menu */}
        {(onEdit || onDelete) && (
          <div className="absolute top-2 left-2 z-10">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  size="icon"
                  className="h-7 w-7 bg-white/80 backdrop-blur-sm shadow-sm hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {onEdit && (
                  <DropdownMenuItem onClick={() => onEdit(product)}>
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit Product
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => onDelete(product)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Product
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        <div className={`relative h-40 flex items-center justify-center ${colorClass} bg-gradient-to-br`}>
          {product.featured && (
            <Badge className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs">
              Featured
            </Badge>
          )}
          {!product.inStock && (
            <Badge className="absolute top-2 right-2 bg-red-500 text-white text-xs">
              Out of Stock
            </Badge>
          )}
          <div className="text-current opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300">
            {icon}
          </div>
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold text-sm leading-tight">{product.name}</h3>
            <Badge variant="secondary" className="text-xs flex-shrink-0">{product.category}</Badge>
          </div>
          <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{product.description}</p>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-lg font-bold text-primary">${product.price.toFixed(2)}</span>
              <div className="flex items-center gap-1 mt-0.5">
                {renderStars(product.rating)}
                <span className="text-xs text-muted-foreground ml-1">{product.rating}</span>
              </div>
            </div>
            {onRecommend && (
              <Button
                size="sm"
                variant="outline"
                className="text-xs"
                onClick={() => onRecommend(product)}
              >
                Recommend
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
