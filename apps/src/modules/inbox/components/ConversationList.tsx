'use client';
/**
 * ConversationList – left panel showing the list of conversations with search.
 */

import { Loader2, MessageSquare, Search, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import ConversationItem from './ConversationItem';
import type { InboxConversation } from '../types';
import type { WSStatus } from '../hooks/useWebSocket';

interface Props {
  conversations: InboxConversation[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  onRefresh: () => void;
  onLoadMore: () => void;
  selectedId: string | null;
  onSelect: (conv: InboxConversation) => void;
  wsStatus: WSStatus;
}

const WS_STATUS_CONFIG: Record<WSStatus, { label: string; color: string; Icon: React.ElementType }> = {
  open: { label: 'Live', color: 'text-green-600', Icon: Wifi },
  connecting: { label: 'Connecting…', color: 'text-yellow-500', Icon: Wifi },
  closed: { label: 'Offline', color: 'text-gray-400', Icon: WifiOff },
  error: { label: 'Error', color: 'text-red-500', Icon: WifiOff },
};

export default function ConversationList({
  conversations,
  loading,
  error,
  hasMore,
  search,
  onSearchChange,
  onRefresh,
  onLoadMore,
  selectedId,
  onSelect,
  wsStatus,
}: Props) {
  const ws = WS_STATUS_CONFIG[wsStatus];

  return (
    <div className="w-[320px] flex-shrink-0 border-r border-gray-200 flex flex-col bg-white">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900 text-sm">Conversations</h2>
          <div className="flex items-center gap-2">
            {/* WS status indicator */}
            <div className={`flex items-center gap-1 text-[11px] font-medium ${ws.color}`}>
              <ws.Icon size={12} />
              <span>{ws.label}</span>
            </div>
            <button
              onClick={onRefresh}
              className="p-1 rounded text-gray-400 hover:text-[#0059CF] hover:bg-gray-100 transition"
              title="Refresh conversations"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name or phone…"
            className="w-full pl-9 pr-3 py-2 text-xs bg-gray-100 border border-transparent rounded-lg focus:bg-white focus:border-gray-300 focus:ring-2 focus:ring-[#0059CF]/20 outline-none transition"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {error && (
          <div className="m-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {error}
          </div>
        )}

        {loading && conversations.length === 0 ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="animate-spin text-[#0059CF]" size={24} />
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
              <MessageSquare size={22} className="text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-700 mb-1">No conversations{search ? ' found' : ' yet'}</p>
            <p className="text-xs text-gray-400">
              {search
                ? 'Try a different search term.'
                : 'Conversations will appear here when customers message you.'}
            </p>
          </div>
        ) : (
          <>
            {conversations.map((conv) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isActive={conv.id === selectedId}
                onClick={() => onSelect(conv)}
              />
            ))}

            {hasMore && (
              <button
                onClick={onLoadMore}
                disabled={loading}
                className="w-full py-3 text-xs font-medium text-[#0059CF] hover:bg-[#0059CF]/5 transition disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="animate-spin mx-auto" size={14} />
                ) : (
                  'Load more'
                )}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
