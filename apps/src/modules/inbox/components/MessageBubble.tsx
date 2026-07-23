'use client';
/**
 * MessageBubble – renders a single chat message in the correct WhatsApp Web style.
 *
 * Inbound  → left-aligned, gray bubble
 * Outbound → right-aligned, blue bubble with delivery tick
 *
 * Supports: TEXT, IMAGE, DOCUMENT, AUDIO, VIDEO, TEMPLATE, and a generic fallback.
 */

import { format } from 'date-fns';
import { Check, CheckCheck, Clock, AlertCircle, File, Image as ImageIcon, Video, Mic } from 'lucide-react';
import type { InboxMessage, InboxMessageStatus } from '../types';

interface Props {
  message: InboxMessage;
}

// ── Status tick ───────────────────────────────────────────────────────────────

function StatusTick({ status }: { status: InboxMessageStatus }) {
  switch (status) {
    case 'PENDING':
      return <Clock size={11} className="opacity-70" />;
    case 'SENT':
      return <Check size={11} className="opacity-70" />;
    case 'DELIVERED':
      return <CheckCheck size={11} className="opacity-70" />;
    case 'READ':
      return <CheckCheck size={11} className="text-sky-300" />;
    case 'FAILED':
      return <AlertCircle size={11} className="text-red-300" />;
    default:
      return null;
  }
}

// ── Timestamp ─────────────────────────────────────────────────────────────────

function MessageTime({ iso }: { iso: string }) {
  try {
    return (
      <span className="text-[10px] opacity-70 select-none">
        {format(new Date(iso), 'HH:mm')}
      </span>
    );
  } catch {
    return null;
  }
}

// ── Content renderers ─────────────────────────────────────────────────────────

function TextContent({ msg }: { msg: InboxMessage }) {
  const json = msg.content_json as Record<string, unknown>;
  const rawText = json.text;

  const text =
    // Outbound message stored as { text: "Hello" }
    (typeof rawText === 'string' ? rawText : null) ??
    // Inbound message from Meta webhook: { text: { body: "Hello" }, type: "text", ... }
    (rawText !== null && typeof rawText === 'object'
      ? (rawText as { body?: string }).body ?? null
      : null) ??
    // Fallback: some payloads store body at top level
    (typeof json.body === 'string' ? json.body : null) ??
    '(empty message)';

  return <p className="text-sm whitespace-pre-wrap break-words">{text}</p>;
}

function ImageContent({ msg }: { msg: InboxMessage }) {
  const url = (msg.content_json as { link?: string; url?: string }).link ?? (msg.content_json as Record<string, string>).url;
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="image" className="max-w-[220px] rounded-lg" />
  ) : (
    <div className="flex items-center gap-2 text-sm opacity-80">
      <ImageIcon size={16} />
      <span>Image</span>
    </div>
  );
}

function VideoContent() {
  return (
    <div className="flex items-center gap-2 text-sm opacity-80">
      <Video size={16} />
      <span>Video</span>
    </div>
  );
}

function AudioContent() {
  return (
    <div className="flex items-center gap-2 text-sm opacity-80">
      <Mic size={16} />
      <span>Audio</span>
    </div>
  );
}

function DocumentContent({ msg }: { msg: InboxMessage }) {
  const filename =
    (msg.content_json as { filename?: string }).filename ?? 'Document';
  const url = (msg.content_json as { link?: string }).link;
  const inner = (
    <div className="flex items-center gap-2 text-sm opacity-90">
      <File size={16} />
      <span className="underline">{filename}</span>
    </div>
  );
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className="hover:opacity-80">
      {inner}
    </a>
  ) : (
    inner
  );
}

function TemplateContent({ msg }: { msg: InboxMessage }) {
  const name =
    (msg.content_json as { name?: string; template_name?: string }).name ??
    (msg.content_json as Record<string, string>).template_name ??
    'Template';
  return (
    <div className="text-sm opacity-80 italic">
      📄 Template: <strong>{name}</strong>
    </div>
  );
}

function GenericContent({ msg }: { msg: InboxMessage }) {
  return (
    <p className="text-sm opacity-70 italic">
      [{msg.type.toLowerCase()} message]
    </p>
  );
}

function MessageContent({ msg }: { msg: InboxMessage }) {
  switch (msg.type) {
    case 'TEXT': return <TextContent msg={msg} />;
    case 'IMAGE': return <ImageContent msg={msg} />;
    case 'VIDEO': return <VideoContent />;
    case 'AUDIO': return <AudioContent />;
    case 'DOCUMENT': return <DocumentContent msg={msg} />;
    case 'TEMPLATE': return <TemplateContent msg={msg} />;
    default: return <GenericContent msg={msg} />;
  }
}

// ── Bubble ────────────────────────────────────────────────────────────────────

export default function MessageBubble({ message }: Props) {
  const isOutbound = message.direction === 'OUTBOUND';

  return (
    <div className={`flex w-full ${isOutbound ? 'justify-end' : 'justify-start'} mb-1`}>
      <div
        className={`relative max-w-[70%] min-w-[60px] px-3 py-2 shadow-sm ${
          isOutbound
            ? 'bg-[#0059CF] text-white rounded-2xl rounded-br-sm'
            : 'bg-white text-gray-900 rounded-2xl rounded-bl-sm border border-gray-100'
        }`}
      >
        <MessageContent msg={message} />

        {/* Timestamp + status row */}
        <div className={`flex items-center justify-end gap-1 mt-1 ${isOutbound ? 'text-white' : 'text-gray-400'}`}>
          <MessageTime iso={message.created_at} />
          {isOutbound && <StatusTick status={message.status} />}
        </div>
      </div>
    </div>
  );
}
