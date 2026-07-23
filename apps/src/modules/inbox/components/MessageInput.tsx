'use client';
/**
 * MessageInput – footer bar with text input and send button.
 */

import { useRef, useState, KeyboardEvent } from 'react';
import { Send, Loader2, AlertCircle } from 'lucide-react';

interface Props {
  sending: boolean;
  sendError: string | null;
  onSend: (text: string) => Promise<boolean>;
  disabled?: boolean;
}

export default function MessageInput({ sending, sendError, onSend, disabled }: Props) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canSend = !sending && !disabled && text.trim().length > 0;

  const handleSend = async () => {
    if (!canSend) return;
    const val = text;
    setText('');
    // Reset textarea height
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    await onSend(val);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-grow textarea
  const handleInput = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  return (
    <div className="border-t border-gray-100 bg-white px-4 py-3">
      {sendError && (
        <div className="flex items-center gap-1.5 text-xs text-red-600 mb-2">
          <AlertCircle size={12} />
          {sendError}
        </div>
      )}
      <div className="flex items-end gap-3">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          disabled={disabled || sending}
          placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
          className="flex-1 px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl resize-none outline-none focus:ring-2 focus:ring-[#0059CF]/25 focus:border-[#0059CF]/50 focus:bg-white transition disabled:opacity-50 leading-relaxed"
          style={{ minHeight: '42px', maxHeight: '120px' }}
        />
        <button
          onClick={handleSend}
          disabled={!canSend}
          className="flex-shrink-0 w-10 h-10 rounded-xl bg-[#0059CF] text-white flex items-center justify-center hover:bg-[#004ab3] transition disabled:opacity-40 disabled:cursor-not-allowed"
          title="Send message"
        >
          {sending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}
        </button>
      </div>
    </div>
  );
}
