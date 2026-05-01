'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ChatInterface } from '@/components/ChatInterface';
import { Dashboard } from '@/components/Dashboard';
import { ProductCatalog } from '@/components/ProductCatalog';
import { WhatsAppChannel } from '@/components/WhatsAppChannel';
import { Bot, LayoutDashboard, ShoppingBag, Database, Smartphone } from 'lucide-react';

type ViewType = 'chat' | 'dashboard' | 'products' | 'whatsapp';

export default function Home() {
  const [activeView, setActiveView] = useState<ViewType>('chat');
  const [isSeeding, setIsSeeding] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    seedDatabase();
  }, []);

  const seedDatabase = async () => {
    setIsSeeding(true);
    try {
      await fetch('/api/seed', { method: 'POST' });
    } catch {
      // Silently fail - data may already exist
    } finally {
      setIsSeeding(false);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Bot className="h-5 w-5 animate-pulse" />
          Loading RetailAI...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                <Bot className="h-4.5 w-4.5" />
              </div>
              <div>
                <h1 className="text-sm font-bold leading-none">RetailAI</h1>
                <p className="text-[10px] text-muted-foreground leading-none mt-0.5">Sales Assistant</p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <Tabs value={activeView} onValueChange={(v) => setActiveView(v as ViewType)}>
              <TabsList className="bg-muted/50">
                <TabsTrigger value="chat" className="text-xs gap-1.5 px-3">
                  <Bot className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Chat</span>
                </TabsTrigger>
                <TabsTrigger value="whatsapp" className="text-xs gap-1.5 px-3">
                  <Smartphone className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">WhatsApp</span>
                </TabsTrigger>
                <TabsTrigger value="dashboard" className="text-xs gap-1.5 px-3">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Dashboard</span>
                </TabsTrigger>
                <TabsTrigger value="products" className="text-xs gap-1.5 px-3">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Products</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Seed Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={seedDatabase}
              disabled={isSeeding}
              className="text-xs"
            >
              <Database className="h-3.5 w-3.5 mr-1" />
              {isSeeding ? 'Seeding...' : 'Reset Data'}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-4">
        {activeView === 'chat' && <ChatInterface />}
        {activeView === 'whatsapp' && <WhatsAppChannel />}
        {activeView === 'dashboard' && <Dashboard />}
        {activeView === 'products' && <ProductCatalog />}
      </main>

      {/* Footer */}
      <footer className="border-t py-3 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <p className="text-[10px] text-center text-muted-foreground">
            RetailAI Sales Assistant — Powered by AI • Lead Qualification & Product Recommendations
          </p>
        </div>
      </footer>
    </div>
  );
}
