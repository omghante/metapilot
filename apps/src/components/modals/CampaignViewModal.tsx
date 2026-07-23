"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Loader2, Send, Megaphone, Gift, Clock, RefreshCw, LucideIcon } from "lucide-react";
import { campaignsService, CampaignMessage } from "@/services/campaigns";
import { Campaign } from "@/types";
import { logger } from "@/lib/utils/logger";

const CAMPAIGN_TYPE_ICONS: Record<string, LucideIcon> = {
  announcement: Megaphone,
  promotional: Gift,
  reminder: Clock,
  follow_up: RefreshCw,
};

interface CampaignViewModalProps {
  campaign: Campaign | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (campaign: Campaign) => void;
}

export default function CampaignViewModal({ campaign, isOpen, onClose, onEdit }: CampaignViewModalProps) {
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<CampaignMessage[]>([]);

  const fetchMessages = useCallback(async () => {
    if (!campaign) return;
    setLoading(true);
    try {
      const data = await campaignsService.getCampaignMessages(campaign.id);
      const messagesList = Array.isArray(data) ? data : (data as any)?.results || [];
      setMessages(messagesList);
    } catch (err) {
      logger.error("Failed to fetch campaign messages", err);
    } finally {
      setLoading(false);
    }
  }, [campaign]);

  useEffect(() => {
    if (isOpen && campaign) {
      fetchMessages();
    }
  }, [isOpen, campaign, fetchMessages]);

  if (!isOpen || !campaign) return null;

  const TypeIcon = (campaign.campaign_type && CAMPAIGN_TYPE_ICONS[campaign.campaign_type]) || Megaphone;

  const getStatusBadge = (message: CampaignMessage) => {
    const status = String(message.display_status || message.status || '').toLowerCase();
    if (status === 'delivered' || status === 'sent') {
      return <span className="px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">Sent</span>;
    }
    if (status === 'upcoming' || status === 'pending') {
      return <span className="px-3 py-1 text-xs font-medium bg-blue-50 text-blue-600 rounded-full">Scheduled</span>;
    }
    if (status === 'failed') {
      return <span className="px-3 py-1 text-xs font-medium bg-red-50 text-red-600 rounded-full">Failed</span>;
    }
    if (status === 'processing') {
      return <span className="px-3 py-1 text-xs font-medium bg-amber-50 text-amber-600 rounded-full">Processing</span>;
    }
    return <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">{status || 'Pending'}</span>;
  };

  const formatScheduledTime = (scheduledAt: string) => {
    const date = new Date(scheduledAt);
    return {
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0059CF] rounded-lg flex items-center justify-center text-white font-semibold text-sm uppercase">
              {campaign.name.substring(0, 2)}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{campaign.name}</h2>
              <p className="text-sm text-gray-500">{campaign.description}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* Campaign Info */}
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <div className="grid grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Type</p>
              <div className="flex items-center gap-2">
                <TypeIcon size={14} className="text-[#0059CF]" />
                <span className="font-medium text-gray-900 text-sm capitalize">{campaign.campaign_type?.replace('_', ' ')}</span>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Start Date</p>
              <span className="font-medium text-gray-900 text-sm">
                {campaign.start_date ? new Date(campaign.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">End Date</p>
              <span className="font-medium text-gray-900 text-sm">
                {campaign.end_date ? new Date(campaign.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Messages</p>
              <span className="font-medium text-gray-900 text-sm">{messages.length}</span>
            </div>
          </div>
        </div>

        {/* Content - Messages */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-[#0059CF]" size={24} />
            </div>
          ) : messages.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send size={24} className="text-gray-400" />
              </div>
              <p className="text-gray-500">No messages were sent in this campaign.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Message</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Template</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Scheduled</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {messages.map((message) => {
                  const scheduled = formatScheduledTime(message.scheduled_at);
                  return (
                    <tr key={message.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-[#0059CF]/10 rounded-lg flex items-center justify-center">
                            <Send size={14} className="text-[#0059CF]" />
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 text-sm">{message.name}</div>
                            <div className="text-xs text-gray-400">
                              {message.target_all ? 'All Contacts' : 'Selected'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {message.template_name || 'Custom'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {scheduled.date} at {scheduled.time}
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(message)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition text-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
