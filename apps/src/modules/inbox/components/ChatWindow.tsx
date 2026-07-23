'use client';
/**
 * ChatWindow – right panel: header + message thread + input footer.
 */

import { useEffect, useRef } from 'react';
import { Loader2, MessageSquare } from 'lucide-react';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import type { InboxConversation, InboxMessage } from '../types';

// ── Avatar helpers (shared with ConversationItem) ─────────────────────────────

function avatarColor(phone: string): string {
  const colors = [
    'bg-green-500', 'bg-blue-500', 'bg-purple-500', 'bg-orange-500',
    'bg-pink-500', 'bg-teal-500', 'bg-indigo-500', 'bg-red-500',
  ];
  let hash = 0;
  for (let i = 0; i < phone.length; i++) hash += phone.charCodeAt(i);
  return colors[hash % colors.length];
}

function initials(name: string, phone: string): string {
  if (name.trim()) {
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : parts[0].substring(0, 2).toUpperCase();
  }
  return phone.replace(/\D/g, '').slice(-2) || '??';
}

// ── Date separator ────────────────────────────────────────────────────────────

function formatDateLabel(iso: string): string {
  try {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return '';
  }
}

function groupMessagesByDate(messages: InboxMessage[]): Array<{ date: string; msgs: InboxMessage[] }> {
  const groups: Record<string, InboxMessage[]> = {};
  for (const msg of messages) {
    let dateKey = '';
    try {
      dateKey = new Date(msg.created_at).toDateString();
    } catch {
      dateKey = 'Unknown';
    }
    if (!groups[dateKey]) groups[dateKey] = [];
    groups[dateKey].push(msg);
  }
  return Object.entries(groups).map(([date, msgs]) => ({ date, msgs }));
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-10 bg-[#f7f8fa]">
      <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm mb-5 border border-gray-100">
        <MessageSquare size={36} className="text-[#0059CF] opacity-40" />
      </div>
      <h3 className="text-base font-semibold text-gray-800 mb-1">Select a conversation</h3>
      <p className="text-sm text-gray-400">
        Choose a conversation from the list on the left to start chatting.
      </p>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  conversation: InboxConversation | null;
  messages: InboxMessage[];
  loading: boolean;
  sending: boolean;
  sendError: string | null;
  onSend: (text: string) => Promise<boolean>;
}

export default function ChatWindow({
  conversation,
  messages,
  loading,
  sending,
  sendError,
  onSend,
}: Props) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!conversation) return <EmptyState />;

  const { customer_name, customer_phone } = conversation;
  const bg = avatarColor(customer_phone);
  const label = customer_name || customer_phone;
  const groups = groupMessagesByDate(messages);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f7f8fa]">
      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-5 py-3 bg-white border-b border-gray-100 shadow-sm z-10">
        <div
          className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white font-semibold text-sm ${bg}`}
        >
          {initials(customer_name, customer_phone)}
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-sm leading-tight">{label}</p>
          <p className="text-[11px] text-gray-500">{customer_phone}</p>
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="animate-spin text-[#0059CF]" size={26} />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-gray-400">No messages yet. Send the first one!</p>
          </div>
        ) : (
          groups.map(({ date, msgs }) => (
            <div key={date}>
              {/* Date separator */}
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-[11px] font-medium text-gray-400 px-2 py-0.5 bg-white border border-gray-200 rounded-full">
                  {formatDateLabel(msgs[0].created_at)}
                </span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              {msgs.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ── Input Footer ── */}
      <MessageInput
        sending={sending}
        sendError={sendError}
        onSend={onSend}
        disabled={loading}
      />
    </div>
  );
}
