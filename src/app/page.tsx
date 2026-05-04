'use client';

import { useState, useEffect, useCallback } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ChatInterface } from '@/components/ChatInterface';
import { Dashboard } from '@/components/Dashboard';
import { ProductCatalog } from '@/components/ProductCatalog';
import { WhatsAppChannel } from '@/components/WhatsAppChannel';
import { Bot, LayoutDashboard, ShoppingBag, Database, Smartphone, CheckCircle2, AlertTriangle, Loader2, Copy, ExternalLink } from 'lucide-react';

type ViewType = 'chat' | 'dashboard' | 'products' | 'whatsapp';

export default function Home() {
  const [activeView, setActiveView] = useState<ViewType>('chat');
  const [isSeeding, setIsSeeding] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [dbReady, setDbReady] = useState<boolean | null>(null);

  const checkDatabase = useCallback(async () => {
    try {
      const res = await fetch('/api/seed', { method: 'OPTIONS' }).catch(() => null);
      // Try to check if tables exist by querying products
      const testRes = await fetch('/api/products');
      if (testRes.ok) {
        setDbReady(true);
        return;
      }
    } catch {
      // Will check via seed
    }
    // Try seeding - if it works, db is ready
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      setDbReady(res.ok);
    } catch {
      setDbReady(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      checkDatabase();
    }
  }, [mounted, checkDatabase]);

  const seedDatabase = async () => {
    setIsSeeding(true);
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      if (res.ok) {
        setDbReady(true);
      } else {
        setDbReady(false);
      }
    } catch {
      setDbReady(false);
    } finally {
      setIsSeeding(false);
    }
  };

  const setupSql = `-- RetailAI Database Setup
-- Run this in Supabase Dashboard > SQL Editor

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS public.leads (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL, email TEXT, phone TEXT, company TEXT,
  budget TEXT, interests TEXT, score INTEGER DEFAULT 0,
  status TEXT DEFAULT 'new', source TEXT DEFAULT 'chat',
  notes TEXT, created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL, description TEXT NOT NULL,
  price DOUBLE PRECISION NOT NULL, category TEXT NOT NULL,
  image_url TEXT, tags TEXT, rating DOUBLE PRECISION DEFAULT 0,
  in_stock BOOLEAN DEFAULT true, featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conversations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  lead_id TEXT NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  role TEXT NOT NULL, content TEXT NOT NULL, metadata TEXT,
  channel TEXT DEFAULT 'chat', created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_conversations_lead_id ON public.conversations(lead_id);

CREATE TABLE IF NOT EXISTS public.whatsapp_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  phone_number TEXT, business_id TEXT, api_token TEXT,
  webhook_url TEXT, verified BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT false,
  template TEXT DEFAULT 'Hi {{1}}! Welcome to RetailAI.',
  auto_reply BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  message_id TEXT, wa_phone TEXT NOT NULL, wa_name TEXT,
  direction TEXT NOT NULL, content TEXT NOT NULL,
  status TEXT DEFAULT 'sent',
  lead_id TEXT REFERENCES public.leads(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wam_lead ON public.whatsapp_messages(lead_id);
CREATE INDEX IF NOT EXISTS idx_wam_phone ON public.whatsapp_messages(wa_phone);

CREATE TRIGGER trg_leads_uat BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_products_uat BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_wa_settings_uat BEFORE UPDATE ON public.whatsapp_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_leads" ON public.leads FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "anon_all_products" ON public.products FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "anon_all_conversations" ON public.conversations FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "anon_all_whatsapp_settings" ON public.whatsapp_settings FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "anon_all_whatsapp_messages" ON public.whatsapp_messages FOR ALL TO anon USING (true) WITH CHECK (true);`;

  const copySql = () => {
    navigator.clipboard.writeText(setupSql);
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

  // Database setup required
  if (dbReady === false && !isSeeding) {
    return (
      <div className="min-h-screen flex flex-col">
        <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center h-14">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                  <Bot className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h1 className="text-sm font-bold leading-none">RetailAI</h1>
                  <p className="text-[10px] text-muted-foreground leading-none mt-0.5">Sales Assistant</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full space-y-6">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto">
                <Database className="h-8 w-8 text-amber-600" />
              </div>
              <h2 className="text-xl font-bold">Database Setup Required</h2>
              <p className="text-muted-foreground text-sm">
                Run the SQL below in your Supabase SQL Editor to create the required tables.
              </p>
            </div>

            <div className="rounded-lg border bg-card">
              <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/50">
                <span className="text-xs font-medium">SQL Setup Script</span>
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={copySql}>
                  <Copy className="h-3 w-3" />
                  Copy SQL
                </Button>
              </div>
              <pre className="p-4 text-xs overflow-auto max-h-64 bg-slate-50 dark:bg-slate-900 rounded-b-lg leading-relaxed">
                <code>{setupSql}</code>
              </pre>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-2 text-sm">
                <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">1</span>
                <span>Go to <a href="https://supabase.com/dashboard/project/gvddfdqtkssgyipeqtgg/sql" target="_blank" className="text-primary underline underline-offset-2 inline-flex items-center gap-1">Supabase SQL Editor <ExternalLink className="h-3 w-3" /></a></span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">2</span>
                <span>Click <strong>"New query"</strong> then paste the SQL above</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">3</span>
                <span>Click <strong>"Run"</strong> and wait for success message</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">4</span>
                <span>Click the button below to verify and seed data</span>
              </div>
            </div>

            <div className="flex justify-center">
              <Button onClick={seedDatabase} className="gap-2">
                <CheckCircle2 className="h-4 w-4" />
                {isSeeding ? 'Checking...' : 'Done - Verify & Setup'}
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Loading state while checking/seeding
  if (dbReady === null || isSeeding) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm">Setting up database...</p>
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
            RetailAI Sales Assistant — Powered by AI + Supabase
          </p>
        </div>
      </footer>
    </div>
  );
}
