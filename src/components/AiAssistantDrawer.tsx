import { useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import type { Product } from '../types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Props {
  products: Product[];
  userContext?: string;
}

const STARTERS = [
  'I want to build an ESP32 smart home project. List components & prices.',
  'How do I wire HC-SR04 to ESP32 safely with code?',
  'Compare ESP32 DevKit V1 vs Arduino Uno R3',
  'Recommend sensors for an indoor air quality monitor',
];

export function AiAssistantDrawer({ products, userContext }: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Welcome to the NEXORA TECH AI Electronics Assistant. Ask for project BOM lists, pinout wiring, Arduino/ESP32 code, component compatibility, or troubleshooting.',
    },
  ]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const nextMessages: Message[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          catalog: products.map((p) => ({
            id: p.id,
            name: p.name,
            modelNumber: p.modelNumber,
            category: p.category,
            price: p.price,
            discountPrice: p.discountPrice,
            operatingVoltage: p.operatingVoltage,
            stock: p.stock,
          })),
          userContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Assistant is temporarily unavailable.');
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: err instanceof Error ? err.message : 'Unable to reach AI assistant.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#060D1F] bg-[#06B6D4] rounded-full shadow-lg hover:bg-[#22D3EE] transition-colors whitespace-nowrap no-print"
          aria-label="Open AI electronics assistant"
        >
          <Bot className="w-4 h-4" aria-hidden="true" />
          <span>AI Engineer</span>
        </button>
      )}

      {open && (
        <div
          className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-md h-[540px] max-h-[82vh] bg-white border border-[#DCE4F0] rounded-2xl shadow-2xl flex flex-col overflow-hidden no-print"
          role="dialog"
          aria-label="NEXORA TECH AI Electronics Assistant"
        >
          <div className="flex items-center justify-between px-5 py-3.5 bg-[#060D1F] text-white">
            <div>
              <h2 className="font-display text-sm font-bold">AI Electronics Assistant</h2>
              <p className="text-[11px] text-[#94A3B8]">BOM lists, wiring, Arduino/ESP32 code &amp; troubleshooting</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#13213F]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'ml-auto bg-[#2563EB] text-white'
                    : 'bg-[#F1F5F9] text-[#071124] font-sans'
                }`}
              >
                {msg.content}
              </div>
            ))}
            {loading && (
              <div className="max-w-[65%] rounded-xl px-3.5 py-2.5 text-xs text-[#64748B] bg-[#F1F5F9]">
                Generating engineering guidance...
              </div>
            )}
            {messages.length === 1 && (
              <div className="pt-2 space-y-1.5">
                {STARTERS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="block w-full text-left px-3 py-2 text-xs text-[#334155] border border-[#DCE4F0] rounded-lg hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-[#DCE4F0] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for BOM, wiring, or ESP32 code..."
              className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
