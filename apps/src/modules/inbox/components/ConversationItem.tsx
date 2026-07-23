'use client';
/**
 * ConversationItem – single row in the conversations list panel.
 */

import { formatDistanceToNow } from 'date-fns';
import type { InboxConversation } from '../types';

interface Props {
  conversation: InboxConversation;
  isActive: boolean;
  onClick: () => void;
}

/** Generate a deterministic background color from a phone string */
function avatarColor(phone: string): string {
  const colors = [
    'bg-green-500',
    'bg-blue-500',
    'bg-purple-500',
    'bg-orange-500',
    'bg-pink-500',
    'bg-teal-500',
    'bg-indigo-500',
    'bg-red-500',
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

function relativeTime(iso: string | null): string {
  if (!iso) return '';
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: false });
  } catch {
    return '';
  }
}

export default function ConversationItem({ conversation: conv, isActive, onClick }: Props) {
  const { customer_name, customer_phone, last_message, last_message_time, unread_count } = conv;
  const bgColor = avatarColor(customer_phone);
  const label = customer_name || customer_phone;

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors border-b border-gray-50 focus:outline-none ${
        isActive ? 'bg-[#0059CF]/8 border-l-2 border-l-[#0059CF]' : 'hover:bg-gray-50 border-l-2 border-l-transparent'
      }`}
    >
      {/* Avatar */}
      <div
        className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white font-semibold text-sm ${bgColor}`}
      >
        {initials(customer_name, customer_phone)}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-gray-900 truncate">{label}</span>
          <span className="text-[11px] text-gray-400 flex-shrink-0 whitespace-nowrap">
            {relativeTime(last_message_time)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className="text-xs text-gray-500 truncate">{last_message || customer_phone}</p>
          {unread_count > 0 && (
            <span className="flex-shrink-0 min-w-[18px] h-[18px] px-1 bg-[#0059CF] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {unread_count > 99 ? '99+' : unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
