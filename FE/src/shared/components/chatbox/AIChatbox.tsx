import { useEffect, useRef, useState } from 'react';
import { Bot, ChevronDown, Loader2, Send, Sparkles, X } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = `Bạn là trợ lý AI của cửa hàng LUXE — một cửa hàng thương mại điện tử cao cấp chuyên về thời trang, điện tử và phụ kiện. 

Nhiệm vụ của bạn:
- Tư vấn sản phẩm, giúp khách hàng chọn sản phẩm phù hợp
- Giải đáp câu hỏi về chính sách đổi trả, vận chuyển, bảo hành
- Hỗ trợ khách hàng trong quá trình mua sắm
- Gợi ý mã giảm giá (có thể dùng: LUXE10, LUXE20, WELCOME)
- Trả lời ngắn gọn, thân thiện, chuyên nghiệp bằng tiếng Việt

Chính sách cửa hàng:
- Giao hàng miễn phí toàn quốc
- Đổi trả trong 30 ngày
- Bảo hành sản phẩm 12 tháng
- Hỗ trợ khách hàng 24/7`;

const SUGGESTIONS = [
  'Sản phẩm nào đang hot nhất?',
  'Chính sách đổi trả như thế nào?',
  'Có mã giảm giá không?',
  'Thời gian giao hàng bao lâu?',
];

export const AIChatbox = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Xin chào! Tôi là trợ lý AI của LUXE 🛍️ Tôi có thể giúp bạn tư vấn sản phẩm, giải đáp thắc mắc và hỗ trợ mua sắm. Bạn cần hỗ trợ gì ạ?'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setHasUnread(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: newMessages.map((m) => ({ role: m.role, content: m.content }))
        })
      });

      const data = await response.json();
      const reply = data?.content?.[0]?.text as string | undefined;

      setMessages((prev) => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: reply ?? 'Xin lỗi, tôi gặp sự cố kỹ thuật. Vui lòng thử lại sau.'
      }]);
    } catch {
      setMessages((prev) => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Xin lỗi, đã xảy ra lỗi kết nối. Vui lòng thử lại!'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void sendMessage(); }
  };

  return (
    <>
      {/* Float button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 flex size-14 items-center justify-center rounded-full bg-primary text-white shadow-xl shadow-primary/30 transition-all duration-300 hover:scale-110 hover:shadow-2xl active:scale-95"
        aria-label="Mở chat AI"
      >
        {open ? <ChevronDown className="size-6" /> : <Bot className="size-6" />}
        {!open && hasUnread && (
          <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
            1
          </span>
        )}
      </button>

      {/* Chat window */}
      <div className={`fixed bottom-24 right-6 z-50 flex w-[360px] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-black/20 transition-all duration-300 ${
        open ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-4 scale-95 opacity-0'
      }`}>
        {/* Header */}
        <div className="flex items-center gap-3 bg-primary px-5 py-4">
          <div className="flex size-10 items-center justify-center rounded-full bg-white/20">
            <Sparkles className="size-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-white">LUXE AI Assistant</p>
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-400" />
              <p className="text-xs text-white/80">Đang trực tuyến</p>
            </div>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="rounded-full p-1.5 text-white/70 transition hover:bg-white/20 hover:text-white">
            <X className="size-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex h-[380px] flex-col gap-3 overflow-y-auto p-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="mr-2 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bot className="size-4" />
                </div>
              )}
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'rounded-br-sm bg-primary text-primary-foreground'
                  : 'rounded-bl-sm bg-muted text-foreground'
              }`}>
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start gap-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Bot className="size-4 text-primary" />
              </div>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-muted px-4 py-3">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-2 animate-bounce rounded-full bg-muted-foreground/40" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions — shown when only welcome message */}
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => void sendMessage(s)}
                className="rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="flex items-center gap-2 border-t border-border p-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Nhập câu hỏi của bạn..."
            disabled={loading}
            className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
          />
          <button type="button" onClick={() => void sendMessage()} disabled={loading || !input.trim()}
            className="flex size-10 items-center justify-center rounded-xl bg-primary text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 active:scale-95">
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </button>
        </div>
      </div>
    </>
  );
};
