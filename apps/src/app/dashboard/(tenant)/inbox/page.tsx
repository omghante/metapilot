"use client";
/**
 * /dashboard/inbox – WhatsApp Web–like chat inbox.
 *
 * Extension layer: uses only new /chat-inbox/ backend endpoints.
 * Does NOT modify any existing messaging, template, or campaign functionality.
 */

import { ConversationList, ChatWindow, useInbox } from "@/modules/inbox";

export default function InboxPage() {
  const {
    conversations,
    convsLoading,
    convsError,
    convsHasMore,
    search,
    handleSearchChange,
    fetchConversations,
    loadMoreConversations,
    selectedConv,
    selectConversation,
    messages,
    msgsLoading,
    sending,
    sendError,
    sendMessage,
    wsStatus,
  } = useInbox();

  return (
    <div className="flex flex-col h-full -m-6">
      {/* Page header */}
      <div className="flex-shrink-0 px-6 pt-6 pb-4 bg-white border-b border-gray-100">
        <h1 className="text-xl font-bold text-gray-900">Inbox</h1>
        <p className="text-sm text-gray-500 mt-0.5">Real-time WhatsApp conversations</p>
      </div>

      {/* Two-panel chat layout */}
      <div
        className="flex flex-1 min-h-0 overflow-hidden"
        style={{ height: "calc(100vh - 130px)" }}
      >
        {/* Left panel – conversation list */}
        <ConversationList
          conversations={conversations}
          loading={convsLoading}
          error={convsError}
          hasMore={convsHasMore}
          search={search}
          onSearchChange={handleSearchChange}
          onRefresh={() => fetchConversations(search, 1)}
          onLoadMore={loadMoreConversations}
          selectedId={selectedConv?.id ?? null}
          onSelect={selectConversation}
          wsStatus={wsStatus}
        />

        {/* Right panel – message thread */}
        <ChatWindow
          conversation={selectedConv}
          messages={messages}
          loading={msgsLoading}
          sending={sending}
          sendError={sendError}
          onSend={sendMessage}
        />
      </div>
    </div>
  );
}
