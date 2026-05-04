-- ============================================================
-- Retail AI Sales Assistant — Supabase PostgreSQL Migration
-- Run this in the Supabase SQL Editor
-- ============================================================

-- -----------------------------------------------------------
-- 1. Trigger helper: auto-update updated_at on every row change
-- -----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------
-- 2. Create tables
-- -----------------------------------------------------------

-- 2a. leads
CREATE TABLE IF NOT EXISTS public.leads (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name       TEXT NOT NULL,
  email      TEXT,
  phone      TEXT,
  company    TEXT,
  budget     TEXT,
  interests  TEXT,                    -- JSON stored as text
  score      INTEGER DEFAULT 0,
  status     TEXT DEFAULT 'new',
  source     TEXT DEFAULT 'chat',
  notes      TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2b. products
CREATE TABLE IF NOT EXISTS public.products (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  price       DOUBLE PRECISION NOT NULL,
  category    TEXT NOT NULL,
  image_url   TEXT,
  tags        TEXT,                   -- JSON stored as text
  rating      DOUBLE PRECISION DEFAULT 0,
  in_stock    BOOLEAN DEFAULT true,
  featured    BOOLEAN DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- 2c. conversations
CREATE TABLE IF NOT EXISTS public.conversations (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  lead_id    TEXT NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  role       TEXT NOT NULL,
  content    TEXT NOT NULL,
  metadata   TEXT,
  channel    TEXT DEFAULT 'chat',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_conversations_lead_id ON public.conversations(lead_id);

-- 2d. whatsapp_settings
CREATE TABLE IF NOT EXISTS public.whatsapp_settings (
  id           TEXT PRIMARY KEY DEFAULT 'default',
  phone_number TEXT,
  business_id  TEXT,
  api_token    TEXT,
  webhook_url  TEXT,
  verified     BOOLEAN DEFAULT false,
  active       BOOLEAN DEFAULT false,
  template     TEXT DEFAULT 'Hi {{1}}! Welcome to RetailAI. How can I help you today?',
  auto_reply   BOOLEAN DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT now(),
  updated_at   TIMESTAMPTZ DEFAULT now()
);

-- 2e. whatsapp_messages
CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  message_id TEXT,
  wa_phone   TEXT NOT NULL,
  wa_name    TEXT,
  direction  TEXT NOT NULL,
  content    TEXT NOT NULL,
  status     TEXT DEFAULT 'sent',
  lead_id    TEXT REFERENCES public.leads(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_lead_id ON public.whatsapp_messages(lead_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_wa_phone ON public.whatsapp_messages(wa_phone);

-- -----------------------------------------------------------
-- 3. Attach updated_at triggers
-- -----------------------------------------------------------
CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_whatsapp_settings_updated_at
  BEFORE UPDATE ON public.whatsapp_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- (conversations and whatsapp_messages have no updated_at — skip)

-- -----------------------------------------------------------
-- 4. Enable Row Level Security on every table
-- -----------------------------------------------------------
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------
-- 5. RLS policies — allow anon full access (backend API use)
-- -----------------------------------------------------------
-- leads
CREATE POLICY "anon_full_access_leads" ON public.leads
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

-- products
CREATE POLICY "anon_full_access_products" ON public.products
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

-- conversations
CREATE POLICY "anon_full_access_conversations" ON public.conversations
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

-- whatsapp_settings
CREATE POLICY "anon_full_access_whatsapp_settings" ON public.whatsapp_settings
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

-- whatsapp_messages
CREATE POLICY "anon_full_access_whatsapp_messages" ON public.whatsapp_messages
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

-- ============================================================
-- Done! All 5 tables created with RLS + anon policies.
-- ============================================================
