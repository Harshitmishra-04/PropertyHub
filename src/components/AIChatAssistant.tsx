import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, Send, X, Loader2, Bot, Sparkles } from 'lucide-react';
import { aiService } from '@/services/aiService';
import { useProperties } from "@/contexts/PropertiesContext";

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const formatMessage = (content: string) => {
  
  const paragraphs = content.split(/\n\n+/).filter(p => p.trim());
  
  return paragraphs.map((paragraph, pIndex) => {
    const trimmed = paragraph.trim();
    
    const hasListMarkers = /^[\s]*[-*•]\s|^[\s]*\d+\.\s/m.test(trimmed);
    
    if (hasListMarkers) {

      const items = trimmed.split(/\n(?=[-*•\d])/).filter(item => item.trim());
      
      return (
        <ul key={pIndex} className="list-disc list-inside space-y-1.5 my-2 ml-2">
          {items.map((item, iIndex) => {
            
            const cleanItem = item.replace(/^[\s]*[-*•]\s|^[\s]*\d+\.\s/, '').trim();
            if (!cleanItem) return null;
            return (
              <li key={iIndex} className="text-sm leading-relaxed">
                {cleanItem}
              </li>
            );
          })}
        </ul>
      );
    }
    
    const lines = trimmed.split('\n').filter(line => line.trim());
    if (lines.length === 0) return null;
    
    return (
      <p key={pIndex} className="mb-2 last:mb-0 text-sm leading-relaxed">
        {lines.map((line, lIndex) => (
          <span key={lIndex}>
            {line.trim()}
            {lIndex < lines.length - 1 && <br className="mb-1" />}
          </span>
        ))}
      </p>
    );
  });
};

const AIChatAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Hi! I\'m your AI property assistant. I can help you find properties, answer questions, or provide recommendations. What are you looking for?',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { properties } = useProperties();

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await aiService.getSearchAssistance(userMessage, properties);
      setMessages((prev) => [...prev, { role: 'assistant', content: response }]);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      const message =
        /status 401/.test(msg)
          ? "Please login to use the AI assistant."
          : /status 503/.test(msg)
          ? "AI is not configured on the server yet. Add OPENROUTER_API_KEY on Render (not VITE_*) and redeploy."
          : /status 402/.test(msg)
          ? "OpenRouter credits are too low. Add credits at openrouter.ai/settings/credits, or set MAX_AI_OUTPUT_TOKENS lower on Render (e.g. 512) and redeploy."
          : /status 502/.test(msg)
          ? "The AI provider rejected the request (invalid key, model, or rate limit). Check Render logs for \"OpenRouter error\"."
          : /status 500/.test(msg)
          ? "Server error while calling AI. Check Render logs for POST /ai/chat."
          : /Failed to fetch|NetworkError|Load failed/i.test(msg)
          ? "Cannot reach the API (often CORS or wrong URL). On Vercel set VITE_API_URL to your Render API. On Render set CLIENT_ORIGIN to your exact site origin(s), comma-separated, e.g. https://your-app.vercel.app"
          : `Sorry, I encountered an error. Please try again in a moment.${msg ? ` (${msg})` : ""}`;
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: message,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        aria-label="Open AI Property Assistant"
        className="fixed bottom-5 right-5 z-50 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-[0_12px_30px_-8px_hsl(var(--primary)/0.55)] transition-transform hover:-translate-y-1 sm:bottom-6 sm:right-6"
        size="icon"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-3 right-3 z-50 flex max-h-[min(42rem,calc(100dvh-1.5rem))] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border-border/80 bg-card shadow-[0_24px_80px_-24px_hsl(220_25%_16%/0.32)] sm:bottom-6 sm:right-6 sm:w-[25rem]">
      <CardHeader className="flex shrink-0 flex-row items-center justify-between space-y-0 border-b border-border/70 bg-gradient-to-r from-accent/70 to-card px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Bot className="h-5 w-5" />
          </span>
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold">AI Property Assistant</CardTitle>
            <p className="flex items-center gap-1.5 text-xs font-normal text-muted-foreground"><Sparkles className="h-3 w-3 text-primary" /> Here to help you find a home</p>
          </div>
        </div>
        <Button aria-label="Close AI Property Assistant" variant="ghost" size="icon" className="rounded-full text-muted-foreground" onClick={() => setIsOpen(false)}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col gap-4 p-4">
        <ScrollArea className="min-h-[15rem] flex-1 pr-3">
          <div className="space-y-4 py-1">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-3 ${
                    message.role === 'user'
                      ? 'rounded-2xl rounded-br-md bg-primary text-primary-foreground shadow-sm'
                      : 'rounded-2xl rounded-bl-md border border-border/60 bg-muted/80 text-foreground'
                  }`}
                >
                  {message.role === 'assistant' ? (
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {formatMessage(message.content)}
                    </div>
                  ) : (
                    <p className="text-sm">{message.content}</p>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border/60 bg-muted/80 px-4 py-3 text-muted-foreground">
                  <span className="text-xs">Thinking</span>
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        <div className="flex gap-2 border-t border-border/60 pt-3">
          <Input
            placeholder="Ask me anything about properties..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            className="h-11 rounded-xl border-border/80 bg-background focus-visible:ring-primary/30"
          />
          <Button aria-label="Send message" onClick={handleSend} size="icon" className="h-11 w-11 shrink-0 rounded-xl" disabled={isLoading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AIChatAssistant;
