'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2 } from 'lucide-react';

const CATEGORIES = ['Electronics', 'Fashion', 'Home & Kitchen', 'Sports', 'Beauty'];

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

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
  onSave: (product: Product) => void;
}

interface FormData {
  name: string;
  description: string;
  price: string;
  category: string;
  rating: string;
  inStock: boolean;
  featured: boolean;
  tags: string;
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  onSave,
}: ProductFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<FormData>({
    name: '',
    description: '',
    price: '',
    category: 'Electronics',
    rating: '4.5',
    inStock: true,
    featured: false,
    tags: '',
  });

  const isEditing = !!product;

  useEffect(() => {
    if (product) {
      let parsedTags = '';
      try {
        const t = JSON.parse(product.tags || '[]');
        parsedTags = Array.isArray(t) ? t.join(', ') : '';
      } catch {
        parsedTags = product.tags || '';
      }
      setForm({
        name: product.name,
        description: product.description,
        price: product.price.toString(),
        category: product.category,
        rating: product.rating.toString(),
        inStock: product.inStock,
        featured: product.featured,
        tags: parsedTags,
      });
    } else {
      setForm({
        name: '',
        description: '',
        price: '',
        category: 'Electronics',
        rating: '4.5',
        inStock: true,
        featured: false,
        tags: '',
      });
    }
    setError('');
  }, [product, open]);

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError('Product name is required');
      return;
    }
    if (!form.description.trim()) {
      setError('Description is required');
      return;
    }
    if (!form.price || parseFloat(form.price) <= 0) {
      setError('Enter a valid price');
      return;
    }
    if (!form.category) {
      setError('Category is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const tagsArray = form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: parseFloat(form.price),
        category: form.category,
        rating: parseFloat(form.rating) || 0,
        inStock: form.inStock,
        featured: form.featured,
        tags: tagsArray.length > 0 ? tagsArray : undefined,
      };

      const url = isEditing ? `/api/products/${product.id}` : '/api/products';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong');
        return;
      }

      onSave(data.product);
      onOpenChange(false);
    } catch (err) {
      setError('Failed to save product. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">
            {isEditing ? 'Edit Product' : 'Add New Product'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Product Name */}
          <div className="space-y-2">
            <Label htmlFor="prod-name">
              Product Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prod-name"
              placeholder="e.g. Wireless Bluetooth Headphones"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="prod-desc">
              Description <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="prod-desc"
              placeholder="Describe the product features and benefits..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
            />
          </div>

          {/* Price & Category */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="prod-price">
                Price ($) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="prod-price"
                type="number"
                step="0.01"
                min="0"
                placeholder="29.99"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>
                Category <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.category}
                onValueChange={(val) => setForm({ ...form, category: val })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Rating */}
          <div className="space-y-2">
            <Label htmlFor="prod-rating">Rating (0 - 5)</Label>
            <Input
              id="prod-rating"
              type="number"
              step="0.1"
              min="0"
              max="5"
              placeholder="4.5"
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: e.target.value })}
            />
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="prod-tags">
              Tags{' '}
              <span className="text-xs text-muted-foreground font-normal">
                (comma separated)
              </span>
            </Label>
            <Input
              id="prod-tags"
              placeholder="e.g. wireless, portable, premium"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>

          {/* Toggles */}
          <div className="flex flex-col sm:flex-row gap-4 pt-1">
            <div className="flex items-center justify-between rounded-lg border p-3 flex-1">
              <div>
                <p className="text-sm font-medium">In Stock</p>
                <p className="text-xs text-muted-foreground">Product is available</p>
              </div>
              <Switch
                checked={form.inStock}
                onCheckedChange={(checked) => setForm({ ...form, inStock: checked })}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3 flex-1">
              <div>
                <p className="text-sm font-medium">Featured</p>
                <p className="text-xs text-muted-foreground">Highlight product</p>
              </div>
              <Switch
                checked={form.featured}
                onCheckedChange={(checked) => setForm({ ...form, featured: checked })}
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="text-sm text-destructive bg-destructive/10 p-2 rounded-md">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Add Product'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
