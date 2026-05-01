'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MessageBubble, type ChatMessage } from './MessageBubble';
import { LeadSidebar, type LeadInfo } from './LeadSidebar';
import { Send, Plus, Bot, Sparkles, ShoppingBag, MessageSquare, Clock, PanelRightOpen, PanelRightClose } from 'lucide-react';

const QUICK_SUGGESTIONS = [
  { icon: <ShoppingBag className="h-3.5 w-3.5" />, text: 'Show me popular products' },
  { icon: <Sparkles className="h-3.5 w-3.5" />, text: 'I need gift recommendations' },
  { icon: <Clock className="h-3.5 w-3.5" />, text: 'What are the best deals?' },
  { icon: <MessageSquare className="h-3.5 w-3.5" />, text: 'Help me set up my home office' },
];

export function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hi there! 👋 Welcome to RetailAI. I'm Alex, your personal shopping assistant.\n\nI can help you find the perfect products, answer questions, and give personalized recommendations. What brings you in today?",
      timestamp: new Date(),
    },
  ]);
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
    // Small delay to allow DOM update before scrolling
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
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: 'assistant',
            content: 'Sorry, I encountered an error. Please try again.',
            timestamp: new Date(),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: 'Connection issue. Please check your network and try again.',
          timestamp: new Date(),
        },
      ]);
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
        content: "Hi there! 👋 Welcome to RetailAI. I'm Alex, your personal shopping assistant.\n\nI can help you find the perfect products, answer questions, and give personalized recommendations. What brings you in today?",
        timestamp: new Date(),
      },
    ]);
    setLeadId(undefined);
    setLeadInfo(null);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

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
                <h2 className="text-sm font-semibold leading-tight">Alex - Sales Assistant</h2>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  Online
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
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
                <span className="hidden sm:inline">New Chat</span>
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
                <p className="text-xs text-muted-foreground mb-2">Quick suggestions:</p>
                <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar -mx-1 px-1">
                  {QUICK_SUGGESTIONS.map((suggestion, i) => (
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
                  placeholder="Type your message..."
                  disabled={isLoading}
                  className="flex-1 h-10"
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
        {/* Desktop sidebar */}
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
                  <span className="text-sm font-semibold">Lead Profile</span>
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
