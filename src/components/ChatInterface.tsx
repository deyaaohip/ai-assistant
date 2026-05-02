'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MessageBubble, type ChatMessage } from './MessageBubble';
import { LeadSidebar, type LeadInfo } from './LeadSidebar';
import { Send, Plus, Bot, Sparkles, ShoppingBag, MessageSquare, Clock, PanelRightOpen, PanelRightClose, Languages } from 'lucide-react';

type Language = 'en' | 'ar' | 'both';

const WELCOME_MESSAGES: Record<Language, string> = {
  en: "Hi there! 👋 Welcome to RetailAI. I'm Alex, your personal shopping assistant.\n\nI can help you find the perfect products, answer questions, and give personalized recommendations. What brings you in today?",
  ar: "مرحباً! 👋 أهلاً بك في RetailAI. أنا أليكس، مساعد التسوق الخاص بك.\n\nيمكنني مساعدتك في إيجاد المنتجات المثالية، والإجابة على أسئلتك، وتقديم توصيات مخصصة. كيف يمكنني مساعدتك اليوم؟",
  both: "Hi there! 👋 مرحباً! Welcome to RetailAI / أهلاً بك في RetailAI\n\nI'm Alex, your bilingual shopping assistant. أنا أليكس، مساعد التسوق ثنائي اللغة.\n\nYou can speak to me in English أو بالعربية — I'll respond in your preferred language! كيف يمكنني مساعدتك اليوم?",
};

const QUICK_SUGGESTIONS: Record<Language, Array<{ icon: React.ReactNode; text: string }>> = {
  en: [
    { icon: <ShoppingBag className="h-3.5 w-3.5" />, text: 'Show me popular products' },
    { icon: <Sparkles className="h-3.5 w-3.5" />, text: 'I need gift recommendations' },
    { icon: <Clock className="h-3.5 w-3.5" />, text: 'What are the best deals?' },
    { icon: <MessageSquare className="h-3.5 w-3.5" />, text: 'Help me set up my home office' },
  ],
  ar: [
    { icon: <ShoppingBag className="h-3.5 w-3.5" />, text: 'أعرض لي المنتجات الشائعة' },
    { icon: <Sparkles className="h-3.5 w-3.5" />, text: 'أحتاج توصيات هدايا' },
    { icon: <Clock className="h-3.5 w-3.5" />, text: 'ما أفضل العروض؟' },
    { icon: <MessageSquare className="h-3.5 w-3.5" />, text: 'أريد تجهيز مكتبي' },
  ],
  both: [
    { icon: <ShoppingBag className="h-3.5 w-3.5" />, text: 'Show me popular products / أعرض المنتجات' },
    { icon: <Sparkles className="h-3.5 w-3.5" />, text: 'I need gift recommendations / توصيات هدايا' },
    { icon: <Clock className="h-3.5 w-3.5" />, text: 'Best deals / أفضل العروض' },
    { icon: <MessageSquare className="h-3.5 w-3.5" />, text: 'Help me set up my office / ساعدني بمكتبي' },
  ],
};

const PLACEHOLDERS: Record<Language, string> = {
  en: 'Type your message...',
  ar: 'اكتب رسالتك...',
  both: 'Type your message / اكتب رسالتك...',
};

const SUGGESTION_LABELS: Record<Language, string> = {
  en: 'Quick suggestions:',
  ar: 'اقتراحات سريعة:',
  both: 'Quick suggestions / اقتراحات سريعة:',
};

export function ChatInterface() {
  const [language, setLanguage] = useState<Language>('both');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [leadId, setLeadId] = useState<string | undefined>();
  const [leadInfo, setLeadInfo] = useState<LeadInfo | null>(null);
  const [showSidebar, setShowSidebar] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, []);

  useEffect(() => {
    // Set initial welcome message
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: WELCOME_MESSAGES[language],
        timestamp: new Date(),
      },
    ]);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollToBottom();
    }, 50);
    return () => clearTimeout(timer);
  }, [messages, isLoading, scrollToBottom]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          leadId,
          language,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        const aiMessage: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: data.message,
          timestamp: new Date(),
          products: data.products || undefined,
        };

        setMessages((prev) => [...prev, aiMessage]);

        if (data.leadId) setLeadId(data.leadId);
        if (data.lead) setLeadInfo(data.lead);
      } else {
        const errorMsg = language === 'ar'
          ? 'عذراً، حدث خطأ. يرجى المحاولة مرة أخرى.'
          : 'Sorry, I encountered an error. Please try again.';
        setMessages((prev) => [...prev, {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: errorMsg,
          timestamp: new Date(),
        }]);
      }
    } catch {
      const errorMsg = language === 'ar'
        ? 'مشكلة في الاتصال. يرجى التحقق من الشبكة والمحاولة مرة أخرى.'
        : 'Connection issue. Please check your network and try again.';
      setMessages((prev) => [...prev, {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: errorMsg,
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleNewConversation = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: WELCOME_MESSAGES[language],
        timestamp: new Date(),
      },
    ]);
    setLeadId(undefined);
    setLeadInfo(null);
    setInput('');
    scrollToBottom();
  };

  const handleLanguageChange = (lang: string) => {
    const newLang = lang as Language;
    setLanguage(newLang);
    // Reset conversation with new language welcome
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: WELCOME_MESSAGES[newLang],
        timestamp: new Date(),
      },
    ]);
    setLeadId(undefined);
    setLeadInfo(null);
    setInput('');
    setTimeout(scrollToBottom, 100);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const suggestions = QUICK_SUGGESTIONS[language];
  const placeholder = PLACEHOLDERS[language];
  const suggestionLabel = SUGGESTION_LABELS[language];
  const isArabicOnly = language === 'ar';

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] lg:h-[calc(100vh-8rem)]">
      <div className="flex flex-1 min-h-0 gap-0 lg:gap-4">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Chat Header */}
          <div className="flex items-center justify-between px-1 py-2 lg:py-0 lg:mb-3 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                <Bot className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold leading-tight">
                  {isArabicOnly ? 'أليكس - مساعد المبيعات' : 'Alex - Sales Assistant'}
                </h2>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  {isArabicOnly ? 'متصل' : 'Online'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {/* Language Selector */}
              <div className="flex items-center gap-1">
                <Languages className="h-3.5 w-3.5 text-muted-foreground hidden sm:block" />
                <Select value={language} onValueChange={handleLanguageChange}>
                  <SelectTrigger className="h-8 w-auto min-w-[90px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">
                      <span>English</span>
                    </SelectItem>
                    <SelectItem value="ar">
                      <span>العربية</span>
                    </SelectItem>
                    <SelectItem value="both">
                      <span>EN + AR</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 lg:hidden"
                onClick={() => setShowSidebar(!showSidebar)}
              >
                {showSidebar ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNewConversation}
                className="text-xs h-8"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                <span className="hidden sm:inline">
                  {isArabicOnly ? 'محادثة جديدة' : 'New Chat'}
                </span>
              </Button>
            </div>
          </div>

          {/* Messages Container */}
          <Card className="flex-1 border-0 shadow-sm flex flex-col overflow-hidden min-h-0">
            {/* Scrollable Messages Area */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 custom-scrollbar"
            >
              <div className="space-y-4 max-w-3xl mx-auto">
                {messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}

                {/* Typing indicator */}
                {isLoading && (
                  <div className="flex gap-3 animate-fade-in-up">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="bg-card border shadow-sm rounded-2xl rounded-bl-md px-4 py-3">
                      <div className="flex gap-1.5 items-center h-5">
                        <div className="w-2 h-2 rounded-full bg-muted-foreground typing-dot" />
                        <div className="w-2 h-2 rounded-full bg-muted-foreground typing-dot" />
                        <div className="w-2 h-2 rounded-full bg-muted-foreground typing-dot" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Suggestions */}
            {messages.length <= 1 && !isLoading && (
              <div className="px-3 sm:px-4 pb-2 flex-shrink-0">
                <p className="text-xs text-muted-foreground mb-2">{suggestionLabel}</p>
                <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar -mx-1 px-1">
                  {suggestions.map((suggestion, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="text-xs h-8 whitespace-nowrap flex-shrink-0"
                      onClick={() => sendMessage(suggestion.text)}
                    >
                      {suggestion.icon}
                      <span className="ml-1.5">{suggestion.text}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Area */}
            <div className="p-3 sm:p-4 border-t flex-shrink-0 bg-card">
              <div className="flex gap-2 max-w-3xl mx-auto">
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={placeholder}
                  disabled={isLoading}
                  className="flex-1 h-10"
                  dir={isArabicOnly ? 'rtl' : 'ltr'}
                />
                <Button
                  onClick={() => sendMessage(input)}
                  disabled={isLoading || !input.trim()}
                  size="icon"
                  className="h-10 w-10 flex-shrink-0"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Lead Sidebar - Desktop: always visible, Mobile: slide-in overlay */}
        <div className="hidden lg:block w-72 flex-shrink-0 overflow-y-auto">
          <LeadSidebar lead={leadInfo} />
        </div>

        {/* Mobile sidebar overlay */}
        {showSidebar && (
          <>
            <div
              className="fixed inset-0 bg-black/30 z-40 lg:hidden"
              onClick={() => setShowSidebar(false)}
            />
            <div className="fixed right-0 top-14 bottom-0 w-80 max-w-[85vw] bg-background z-50 lg:hidden overflow-y-auto border-l shadow-xl">
              <div className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold">
                    {isArabicOnly ? 'ملف العميل' : 'Lead Profile'}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setShowSidebar(false)}
                  >
                    <PanelRightClose className="h-4 w-4" />
                  </Button>
                </div>
                <LeadSidebar lead={leadInfo} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
