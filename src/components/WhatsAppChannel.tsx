'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  MessageCircle, Send, Settings, Smartphone, Check, CheckCheck,
  Copy, RefreshCw, Zap, Users, ArrowLeft, Loader2, ExternalLink,
  Shield, MessageSquare, Phone, Globe, Key,
} from 'lucide-react';

interface WhatsAppSettings {
  id: string;
  phoneNumber: string | null;
  businessId: string | null;
  apiToken: string | null;
  webhookUrl: string | null;
  verified: boolean;
  active: boolean;
  template: string;
  autoReply: boolean;
}

interface WAMessage {
  id: string;
  waPhone: string;
  waName: string | null;
  direction: string;
  content: string;
  status: string;
  createdAt: string;
}

interface WAContact {
  waPhone: string;
  waName: string | null;
}

export function WhatsAppChannel() {
  const [activeTab, setActiveTab] = useState('simulator');
  const [settings, setSettings] = useState<WhatsAppSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saved, setSaved] = useState(false);

  // Settings form state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [businessId, setBusinessId] = useState('');
  const [template, setTemplate] = useState('');
  const [autoReply, setAutoReply] = useState(true);
  const [active, setActive] = useState(false);

  // Simulator state
  const [simPhone, setSimPhone] = useState('+1 555 0123');
  const [simName, setSimName] = useState('John Customer');
  const [simInput, setSimInput] = useState('');
  const [simMessages, setSimMessages] = useState<WAMessage[]>([]);
  const [simLoading, setSimLoading] = useState(false);
  const [contacts, setContacts] = useState<WAContact[]>([]);
  const [selectedContact, setSelectedContact] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load settings
  const fetchSettings = useCallback(async () => {
    setSettingsLoading(true);
    try {
      const res = await fetch('/api/whatsapp/settings');
      const data = await res.json();
      if (data.settings) {
        setSettings(data.settings);
        setPhoneNumber(data.settings.phoneNumber || '');
        setBusinessId(data.settings.businessId || '');
        setApiToken('');
        setTemplate(data.settings.template || '');
        setAutoReply(data.settings.autoReply);
        setActive(data.settings.active);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  // Load messages
  const fetchMessages = useCallback(async (phone?: string) => {
    try {
      const params = new URLSearchParams();
      if (phone) params.set('phone', phone);
      const res = await fetch(`/api/whatsapp/messages?${params.toString()}`);
      const data = await res.json();
      if (data.messages) setSimMessages(data.messages);
      if (data.contacts) setContacts(data.contacts);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    fetchMessages(selectedContact || undefined);
  }, [selectedContact, fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [simMessages]);

  // Save settings
  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setSaved(false);
    try {
      const body: Record<string, unknown> = {
        phoneNumber,
        businessId,
        template,
        autoReply,
        active,
      };
      if (apiToken.trim()) body.apiToken = apiToken.trim();

      const res = await fetch('/api/whatsapp/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      setSettings(data.settings);
      setApiToken('');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      // error
    } finally {
      setSavingSettings(false);
    }
  };

  // Send simulator message
  const handleSendMessage = async () => {
    if (!simInput.trim() || simLoading) return;

    const message = simInput.trim();
    setSimInput('');
    setSimLoading(true);

    // Optimistically add user message
    const userMsg: WAMessage = {
      id: 'temp-' + Date.now(),
      waPhone: simPhone,
      waName: simName,
      direction: 'incoming',
      content: message,
      status: 'delivered',
      createdAt: new Date().toISOString(),
    };
    setSimMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch('/api/whatsapp/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: simPhone,
          name: simName,
          message,
        }),
      });
      const data = await res.json();

      if (data.reply) {
        const aiMsg: WAMessage = {
          id: 'ai-' + Date.now(),
          waPhone: simPhone,
          waName: simName,
          direction: 'outgoing',
          content: data.reply,
          status: 'sent',
          createdAt: new Date().toISOString(),
        };
        setSimMessages((prev) => [...prev, aiMsg]);
      }
    } catch {
      // error
    } finally {
      setSimLoading(false);
      // Refresh contacts list
      fetchMessages(selectedContact || undefined);
    }
  };

  const handleSelectContact = (phone: string) => {
    setSelectedContact(phone);
    const contact = contacts.find((c) => c.waPhone === phone);
    if (contact) {
      setSimPhone(contact.waPhone);
      setSimName(contact.waName || 'WhatsApp User');
    }
  };

  const handleNewChat = () => {
    setSelectedContact(null);
    setSimMessages([]);
    setSimPhone('+1 555 ' + Math.floor(1000 + Math.random() * 9000).toString());
    setSimName('');
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-4">
      {/* Header Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <MessageCircle className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <div className="flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${settings?.active ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                  <p className="text-sm font-semibold">
                    {settingsLoading ? 'Loading...' : settings?.active ? 'Active' : 'Inactive'}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Contacts</p>
                <p className="text-sm font-semibold">{contacts.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <MessageSquare className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Messages</p>
                <p className="text-sm font-semibold">{simMessages.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <Shield className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Webhook</p>
                <p className="text-sm font-semibold">
                  {settings?.verified ? 'Verified' : 'Pending'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full grid grid-cols-3">
          <TabsTrigger value="simulator" className="text-xs gap-1.5">
            <MessageCircle className="h-3.5 w-3.5" />
            Chat Simulator
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-xs gap-1.5">
            <Settings className="h-3.5 w-3.5" />
            Integration
          </TabsTrigger>
          <TabsTrigger value="help" className="text-xs gap-1.5">
            <ExternalLink className="h-3.5 w-3.5" />
            Setup Guide
          </TabsTrigger>
        </TabsList>

        {/* Chat Simulator */}
        <TabsContent value="simulator" className="mt-4">
          <Card className="border-0 shadow-sm overflow-hidden">
            <div className="flex h-[520px]">
              {/* Contact sidebar */}
              <div className="w-64 border-r flex-shrink-0 hidden sm:flex flex-col">
                <div className="p-3 border-b">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-muted-foreground">Conversations</p>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleNewChat}>
                      <MessageSquare className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Input
                    placeholder="Search..."
                    className="h-8 text-xs"
                  />
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-1">
                    <button
                      onClick={handleNewChat}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center gap-2.5 transition-colors ${
                        !selectedContact ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                        <MessageCircle className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">New Conversation</p>
                        <p className="text-muted-foreground truncate">Start a new chat</p>
                      </div>
                    </button>
                    {contacts.map((contact) => (
                      <button
                        key={contact.waPhone}
                        onClick={() => handleSelectContact(contact.waPhone)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center gap-2.5 transition-colors ${
                          selectedContact === contact.waPhone ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 text-sm font-bold">
                          {(contact.waName || contact.waPhone).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{contact.waName || contact.waPhone}</p>
                          <p className="text-muted-foreground truncate">{contact.waPhone}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Chat area */}
              <div className="flex-1 flex flex-col bg-[#e5ddd5] dark:bg-[#1a1a1a]">
                {/* Chat header */}
                <div className="bg-[#075e54] text-white px-4 py-2.5 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm font-bold">
                    {(simName || simPhone).charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{simName || 'WhatsApp User'}</p>
                    <p className="text-[10px] opacity-80">{simPhone}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px] border-white/30 text-white bg-transparent">
                    Simulator
                  </Badge>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-2 max-w-lg mx-auto">
                    {simMessages.length === 0 && (
                      <div className="text-center py-16">
                        <MessageCircle className="h-10 w-10 mx-auto mb-3 opacity-30" />
                        <p className="text-sm opacity-50">No messages yet</p>
                        <p className="text-xs opacity-40">Send a message to start the conversation</p>
                      </div>
                    )}
                    {simMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.direction === 'incoming' ? 'justify-start' : 'justify-end'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg px-3 py-2 text-sm shadow-sm ${
                            msg.direction === 'incoming'
                              ? 'bg-white dark:bg-[#2a2a2a]'
                              : 'bg-[#dcf8c6] dark:bg-[#005c4b]'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>
                          <div className={`flex items-center gap-1 justify-end mt-0.5 ${
                            msg.direction === 'incoming' ? 'text-gray-400' : 'text-green-600'
                          }`}>
                            <span className="text-[10px]">{formatTime(msg.createdAt)}</span>
                            {msg.direction === 'outgoing' && (
                              <CheckCheck className="h-3.5 w-3.5" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {simLoading && (
                      <div className="flex justify-end">
                        <div className="bg-[#dcf8c6] dark:bg-[#005c4b] rounded-lg px-4 py-3 shadow-sm">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Input area */}
                <div className="bg-[#f0f0f0] dark:bg-[#2a2a2a] p-3 flex items-end gap-2">
                  <div className="flex-1 relative">
                    <Input
                      placeholder="Type a message..."
                      value={simInput}
                      onChange={(e) => setSimInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                      className="bg-white dark:bg-[#3a3a3a] rounded-lg pr-12 border-0 shadow-sm text-sm"
                      disabled={simLoading}
                    />
                  </div>
                  <Button
                    size="icon"
                    className="bg-[#075e54] hover:bg-[#064e46] text-white rounded-full h-10 w-10 flex-shrink-0"
                    onClick={handleSendMessage}
                    disabled={simLoading || !simInput.trim()}
                  >
                    {simLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Integration Settings */}
        <TabsContent value="settings" className="mt-4 space-y-4">
          {/* Connection Toggle */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">WhatsApp Integration</p>
                    <p className="text-xs text-muted-foreground">
                      {settings?.active
                        ? 'Connected and receiving messages'
                        : 'Inactive — enable to start receiving WhatsApp messages'}
                    </p>
                  </div>
                </div>
                <Switch checked={active} onCheckedChange={setActive} />
              </div>
            </CardContent>
          </Card>

          {/* API Configuration */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Key className="h-4 w-4" />
                API Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="wa-phone" className="text-xs">
                  Business Phone Number
                </Label>
                <div className="relative">
                  <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="wa-phone"
                    placeholder="+1 234 567 8900"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="wa-bid" className="text-xs">
                  Business Account ID
                </Label>
                <Input
                  id="wa-bid"
                  placeholder="1234567890"
                  value={businessId}
                  onChange={(e) => setBusinessId(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="wa-token" className="text-xs">
                  API Access Token
                  {settings?.apiToken && (
                    <span className="text-muted-foreground ml-2">(saved — leave blank to keep)</span>
                  )}
                </Label>
                <Input
                  id="wa-token"
                  type="password"
                  placeholder="Enter your Meta API token"
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Webhook URL</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value="/api/whatsapp/webhook"
                    className="bg-muted text-xs font-mono"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 flex-shrink-0"
                    onClick={() => {
                      navigator.clipboard.writeText('/api/whatsapp/webhook');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Use this as your webhook callback URL in Meta Business settings
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Message Settings */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Message Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">Auto Reply</p>
                  <p className="text-xs text-muted-foreground">
                    Automatically respond to incoming WhatsApp messages
                  </p>
                </div>
                <Switch checked={autoReply} onCheckedChange={setAutoReply} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="wa-template" className="text-xs">
                  Welcome Template
                </Label>
                <Textarea
                  id="wa-template"
                  placeholder="Hi {{1}}! Welcome to RetailAI. How can I help you today?"
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  rows={2}
                />
                <p className="text-[10px] text-muted-foreground">
                  Use {'{{1}}'} for the customer name variable
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Save button */}
          <div className="flex items-center gap-3">
            <Button onClick={handleSaveSettings} disabled={savingSettings} className="gap-2">
              {savingSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : saved ? (
                <Check className="h-4 w-4" />
              ) : null}
              {saved ? 'Settings Saved!' : 'Save Settings'}
            </Button>
            <Button variant="outline" onClick={fetchSettings} className="gap-2">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>
        </TabsContent>

        {/* Setup Guide */}
        <TabsContent value="help" className="mt-4 space-y-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Globe className="h-4 w-4" />
                WhatsApp Business API Setup Guide
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Step 1 */}
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <p className="text-sm font-semibold">Create Meta Business Account</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Go to{' '}
                    <span className="font-mono bg-muted px-1 rounded text-xs">
                      business.facebook.com
                    </span>{' '}
                    and create a Business Account if you don&apos;t have one. Navigate to Business Settings &gt; WhatsApp &gt; WhatsApp Manager.
                  </p>
                </div>
              </div>

              <Separator />

              {/* Step 2 */}
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <p className="text-sm font-semibold">Get Your Phone Number & API Token</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    In WhatsApp Manager, add or select a phone number. Go to API Setup to generate a permanent access token. Copy both the phone number and token into the Integration settings tab.
                  </p>
                </div>
              </div>

              <Separator />

              {/* Step 3 */}
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  3
                </div>
                <div>
                  <p className="text-sm font-semibold">Configure Webhook</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    In your Meta App Dashboard, go to WhatsApp &gt; Configuration &gt; Webhook. Set the callback URL to your webhook endpoint and the verify token to{' '}
                    <span className="font-mono bg-muted px-1 rounded text-xs">
                      retailai_verify_token
                    </span>
                    . Subscribe to the &quot;messages&quot; event.
                  </p>
                </div>
              </div>

              <Separator />

              {/* Step 4 */}
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  4
                </div>
                <div>
                  <p className="text-sm font-semibold">Test & Activate</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Use the Chat Simulator to test the integration. Once everything works, toggle the &quot;WhatsApp Integration&quot; switch to Active. All incoming WhatsApp messages will be processed by your AI assistant and leads will be created automatically.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Webhook Verification Info */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Webhook Verification Token</p>
                  <p className="text-xs text-muted-foreground mt-1 mb-2">
                    Use this token when configuring your Meta webhook for verification:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="bg-muted px-3 py-1.5 rounded text-xs font-mono">
                      retailai_verify_token
                    </code>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => {
                        navigator.clipboard.writeText('retailai_verify_token');
                      }}
                    >
                      <Copy className="h-3 w-3 mr-1" />
                      Copy
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Features list */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-5">
              <p className="text-sm font-semibold mb-3">What happens when a client messages you:</p>
              <div className="grid gap-2">
                {[
                  'Client sends a message on WhatsApp',
                  'Message is received via webhook',
                  'AI processes the message and generates a response',
                  'Lead is automatically created/updated in your database',
                  'AI reply is sent back to the client via WhatsApp',
                  'Lead scoring and qualification happens in real-time',
                  'All conversations appear in your Dashboard',
                ].map((step, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <CheckCheck className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                    <span className="text-muted-foreground">{step}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
