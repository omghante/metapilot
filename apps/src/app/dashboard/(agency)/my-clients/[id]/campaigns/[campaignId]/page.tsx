"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Plus, Loader2, Edit, Trash2, Calendar, Clock, MessageSquare,
  Users, CheckCircle, AlertCircle, Send, Megaphone, Gift, RefreshCw, X, Save,
  LucideIcon, ChevronLeft, ChevronRight
} from "lucide-react";
import { campaignsService, CampaignMessage } from "@/services/campaigns";
import { templatesService } from "@/services/templates";
import { contactsService } from "@/services/contacts";
import { agencyClientsService } from "@/services/clients";
import { Campaign, Template, ContactImport, Tenant } from "@/types";
import { useBreadcrumb } from "@/context/breadcrumb";
import { logger } from "@/lib/utils/logger";
import TemplatePreviewCard from "@/components/common/TemplatePreviewCard";

const CAMPAIGN_TYPE_ICONS: Record<string, LucideIcon> = {
  announcement: Megaphone,
  promotional: Gift,
  reminder: Clock,
  follow_up: RefreshCw,
};

type DetailsTab = "messages" | "settings";

export default function AgencyCampaignDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.id as string;
  const campaignId = params.campaignId as string;
  const { setCustomSegments, clearCustomSegments } = useBreadcrumb();

  const [client, setClient] = useState<Tenant | null>(null);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [messages, setMessages] = useState<CampaignMessage[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [contactImports, setContactImports] = useState<ContactImport[]>([]);
  const [totalContacts, setTotalContacts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<DetailsTab>("messages");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const MESSAGES_PER_PAGE = 10;

  // Add/Edit Message State
  const [showMessageForm, setShowMessageForm] = useState(false);
  const [editingMessage, setEditingMessage] = useState<CampaignMessage | null>(null);
  const [messageLoading, setMessageLoading] = useState(false);
  const [messageError, setMessageError] = useState("");
  const [messageForm, setMessageForm] = useState({
    name: "",
    template_name: "",
    content: "",
    scheduled_date: "",
    scheduled_time: "",
    target_all: true,
    contact_group_id: "",
  });

  // Delete State
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; message: CampaignMessage | null; confirmPhrase: string; inputValue: string }>({
    isOpen: false,
    message: null,
    confirmPhrase: "",
    inputValue: "",
  });

  const fetchCampaign = useCallback(async () => {
    try {
      setLoading(true);
      const [clientData, campaignData, messagesData, templatesData, contactImportsData, contactsData] = await Promise.all([
        agencyClientsService.getClient(clientId).catch(() => null),
        campaignsService.getCampaign(campaignId),
        campaignsService.getCampaignMessages(campaignId, clientId).catch(() => []),
        templatesService.getTemplatesForClient(clientId).catch(() => ({ results: [] })),
        contactsService.getContactImports(1, clientId).catch(() => ({ results: [] })),
        contactsService.getContacts(1, clientId).catch(() => ({ count: 0 })),
      ]);
      const clientObj = clientData?.client || clientData;
      setClient(clientObj);
      setCampaign(campaignData);
      const messagesList = Array.isArray(messagesData)
        ? messagesData
        : (messagesData as any)?.results || [];
      setMessages(messagesList);
      const templatesList = Array.isArray(templatesData)
        ? templatesData
        : (templatesData as any)?.results || [];
      setTemplates(templatesList);
      const importsList = Array.isArray(contactImportsData)
        ? contactImportsData
        : (contactImportsData as any)?.results || [];
      setContactImports(importsList);
      setTotalContacts((contactsData as any)?.count || 0);
    } catch (err) {
      logger.error("Failed to fetch campaign", err);
      setError("Failed to load campaign");
    } finally {
      setLoading(false);
    }
  }, [campaignId, clientId]);

  // Set breadcrumb segments when client and campaign data is loaded
  useEffect(() => {
    if (client && campaign) {
      setCustomSegments([
        { name: client.name, href: `/dashboard/my-clients/${clientId}?tab=campaigns` },
        { name: campaign.name }
      ]);
    }
    return () => clearCustomSegments();
  }, [client, campaign, clientId, setCustomSegments, clearCustomSegments]);

  useEffect(() => {
    fetchCampaign();
  }, [fetchCampaign]);

  const resetMessageForm = () => {
    setMessageForm({
      name: "",
      template_name: "",
      content: "",
      scheduled_date: "",
      scheduled_time: "",
      target_all: true,
      contact_group_id: "",
    });
    setEditingMessage(null);
    setShowMessageForm(false);
    setMessageError("");
  };

  const openAddMessage = () => {
    resetMessageForm();
    setShowMessageForm(true);
  };

  const openEditMessage = (message: CampaignMessage) => {
    const scheduledDate = message.scheduled_at?.split('T')[0] || "";
    const scheduledTime = message.scheduled_at
      ? new Date(message.scheduled_at).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })
      : "";

    setMessageForm({
      name: message.name,
      template_name: message.template_name || "",
      content: message.content || "",
      scheduled_date: scheduledDate,
      scheduled_time: scheduledTime,
      target_all: message.target_all,
      contact_group_id: message.contact_group_id || "",
    });
    setEditingMessage(message);
    setShowMessageForm(true);
    setMessageError("");
  };

  const handleSaveMessage = async () => {
    if (!messageForm.name.trim()) {
      setMessageError("Message name is required");
      return;
    }
    if (!messageForm.scheduled_date || !messageForm.scheduled_time) {
      setMessageError("Schedule date and time are required");
      return;
    }
    if (!messageForm.template_name && !messageForm.content) {
      setMessageError("Either template or custom content is required");
      return;
    }
    if (!messageForm.target_all && !messageForm.contact_group_id) {
      setMessageError("Please select a contact group or enable 'Send to all contacts'");
      return;
    }

    setMessageLoading(true);
    setMessageError("");

    try {
      const scheduledDateTime = `${messageForm.scheduled_date}T${messageForm.scheduled_time}:00+05:30`;

      const messageData = {
        name: messageForm.name,
        template_name: messageForm.template_name || undefined,
        content: messageForm.content || undefined,
        scheduled_at: scheduledDateTime,
        target_all: messageForm.target_all,
        contact_group_id: messageForm.target_all ? undefined : messageForm.contact_group_id || undefined,
      };

      if (editingMessage) {
        await campaignsService.updateCampaignMessage(campaignId, editingMessage.id, messageData, clientId);
      } else {
        await campaignsService.createCampaignMessage(campaignId, messageData, clientId);
      }

      await fetchCampaign();
      resetMessageForm();
    } catch (err: any) {
      logger.error("Failed to save message", err);
      setMessageError(err.message || "Failed to save message");
    } finally {
      setMessageLoading(false);
    }
  };

  const openDeleteConfirm = (message: CampaignMessage) => {
    setDeleteDialog({
      isOpen: true,
      message,
      confirmPhrase: `Delete ${message.name}`,
      inputValue: "",
    });
  };

  const handleDeleteMessage = async () => {
    if (!deleteDialog.message || deleteDialog.inputValue !== deleteDialog.confirmPhrase) return;

    try {
      await campaignsService.deleteCampaignMessage(campaignId, deleteDialog.message.id, clientId);
      await fetchCampaign();
      setDeleteDialog({ isOpen: false, message: null, confirmPhrase: "", inputValue: "" });
    } catch (err) {
      logger.error("Failed to delete message", err);
    }
  };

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-[#0059CF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || "Campaign not found"}</p>
          <Link href={`/dashboard/my-clients/${clientId}`} className="text-[#0059CF] hover:underline">
            Back to Client
          </Link>
        </div>
      </div>
    );
  }

  const TypeIcon = (campaign.campaign_type && CAMPAIGN_TYPE_ICONS[campaign.campaign_type]) || Megaphone;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <button
            onClick={() => router.push(`/dashboard/my-clients/${clientId}?tab=campaigns`)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-[#0059CF] transition-colors mb-3"
          >
            <ArrowLeft size={14} />
            Back to {client?.name || 'Client'}
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0059CF] rounded-lg flex items-center justify-center text-white font-semibold text-sm uppercase">
              {campaign.name.substring(0, 2)}
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">{campaign.name}</h1>
              <p className="text-gray-500 text-sm">{campaign.description}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Campaign Info Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Type</p>
            <div className="flex items-center gap-2">
              <TypeIcon size={16} className="text-[#0059CF]" />
              <span className="font-medium text-gray-900 capitalize">{campaign.campaign_type?.replace('_', ' ')}</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Start Date</p>
            <span className="font-medium text-gray-900">
              {campaign.start_date ? new Date(campaign.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">End Date</p>
            <span className="font-medium text-gray-900">
              {campaign.end_date ? new Date(campaign.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Messages</p>
            <span className="font-medium text-gray-900">{messages.length}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex">
              <button
                onClick={() => setActiveTab("messages")}
                className={`px-6 py-4 text-sm font-medium transition-colors ${activeTab === "messages"
                  ? "text-[#0059CF] border-b-2 border-[#0059CF]"
                  : "text-gray-500 hover:text-gray-700"
                  }`}
              >
                Messages ({messages.length})
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className={`px-6 py-4 text-sm font-medium transition-colors ${activeTab === "settings"
                  ? "text-[#0059CF] border-b-2 border-[#0059CF]"
                  : "text-gray-500 hover:text-gray-700"
                  }`}
              >
                Settings
              </button>
            </div>
            {activeTab === "messages" && ((campaign as any)?.display_status || campaign?.status || '').toLowerCase() !== 'completed' && (
              <button
                onClick={openAddMessage}
                className="px-4 py-2 mr-4 bg-[#0059CF] text-white rounded-xl font-medium text-sm hover:bg-[#004ab3] transition"
              >
                Add Message
              </button>
            )}
          </div>
        </div>

        {/* Messages Tab */}
        {activeTab === "messages" && (
          <div>
            {messages.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageSquare size={24} className="text-gray-400" />
                </div>
                {((campaign as any)?.display_status || campaign?.status || '').toLowerCase() === 'completed' ? (
                  <p className="text-gray-500">No messages were sent in this campaign.</p>
                ) : (
                  <>
                    <p className="text-gray-500 mb-4">No messages yet. Add your first message to get started.</p>
                    <button
                      onClick={openAddMessage}
                      className="text-[#0059CF] hover:text-[#004ab3] text-sm font-medium"
                    >
                      Add your first message →
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                {(() => {
                  // Sort messages by scheduled_at date (most recent first)
                  const sortedMessages = [...messages].sort((a, b) =>
                    new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()
                  );
                  const totalPages = Math.ceil(sortedMessages.length / MESSAGES_PER_PAGE);
                  const startIndex = (currentPage - 1) * MESSAGES_PER_PAGE;
                  const endIndex = startIndex + MESSAGES_PER_PAGE;
                  const paginatedMessages = sortedMessages.slice(startIndex, endIndex);

                  return (
                    <>
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Message</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Template</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Scheduled</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {paginatedMessages.map((message) => {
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
                                <td className="px-6 py-4">
                                  <div className="flex items-center justify-end gap-1">
                                    {message.is_editable !== false && (
                                      <>
                                        <button
                                          onClick={() => openEditMessage(message)}
                                          className="p-2 text-[#0059CF] hover:bg-[#0059CF]/10 rounded-lg transition"
                                          title="Edit"
                                        >
                                          <Edit size={16} />
                                        </button>
                                        <button
                                          onClick={() => openDeleteConfirm(message)}
                                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                                          title="Delete"
                                        >
                                          <Trash2 size={16} />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      {/* Pagination Controls */}
                      {totalPages > 1 && (
                        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                          <p className="text-sm text-gray-500">
                            Showing {startIndex + 1} to {Math.min(endIndex, messages.length)} of {messages.length} messages
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                              disabled={currentPage === 1}
                              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <ChevronLeft size={18} />
                            </button>
                            <span className="text-sm text-gray-700 font-medium">
                              Page {currentPage} of {totalPages}
                            </span>
                            <button
                              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                              disabled={currentPage === totalPages}
                              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <ChevronRight size={18} />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="p-6">
            <p className="text-gray-500 text-sm">Campaign settings coming soon...</p>
          </div>
        )}
      </div>

      {/* Add/Edit Message Slide-over Panel */}
      {showMessageForm && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => !messageLoading && resetMessageForm()} />

          <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white shadow-xl flex flex-col">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingMessage ? 'Edit Message' : 'Add New Message'}
              </h2>
              <button
                onClick={() => !messageLoading && resetMessageForm()}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {messageError && (
                <div className="p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100">
                  {messageError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Message Name *</label>
                <input
                  type="text"
                  value={messageForm.name}
                  onChange={(e) => setMessageForm({ ...messageForm, name: e.target.value })}
                  placeholder="e.g., Day 1 Reminder"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Template</label>
                <select
                  value={messageForm.template_name}
                  onChange={(e) => setMessageForm({ ...messageForm, template_name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="">Select a template...</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.template_name}>{t.template_name}</option>
                  ))}
                </select>
                {messageForm.template_name && (() => {
                  const selectedTemplate = templates.find(t => t.template_name === messageForm.template_name);
                  return selectedTemplate ? <TemplatePreviewCard template={selectedTemplate} /> : null;
                })()}
              </div>

              {!messageForm.template_name && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Custom Content</label>
                  <textarea
                    value={messageForm.content}
                    onChange={(e) => setMessageForm({ ...messageForm, content: e.target.value })}
                    placeholder="Enter your message content..."
                    rows={4}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Schedule *</label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={messageForm.scheduled_date}
                    onChange={(e) => setMessageForm({ ...messageForm, scheduled_date: e.target.value })}
                    className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  />
                  {/* 12-hour AM/PM Time Picker */}
                  <div className="flex gap-2">
                    <select
                      value={(() => {
                        if (!messageForm.scheduled_time) return "";
                        const [h] = messageForm.scheduled_time.split(":");
                        const hour = parseInt(h, 10);
                        if (hour === 0) return "12";
                        if (hour > 12) return String(hour - 12);
                        return String(hour);
                      })()}
                      onChange={(e) => {
                        const selectedHour = parseInt(e.target.value, 10);
                        const currentTime = messageForm.scheduled_time || "12:00";
                        const [h, m] = currentTime.split(":");
                        const currentHour = parseInt(h, 10);
                        const isPM = currentHour >= 12;
                        let newHour: number;
                        if (selectedHour === 12) {
                          newHour = isPM ? 12 : 0;
                        } else {
                          newHour = isPM ? selectedHour + 12 : selectedHour;
                        }
                        setMessageForm({ ...messageForm, scheduled_time: `${String(newHour).padStart(2, "0")}:${m || "00"}` });
                      }}
                      className="flex-1 px-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-center"
                    >
                      <option value="">--</option>
                      {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                    <span className="flex items-center text-gray-400 font-medium">:</span>
                    <select
                      value={messageForm.scheduled_time ? messageForm.scheduled_time.split(":")[1] || "00" : ""}
                      onChange={(e) => {
                        const currentTime = messageForm.scheduled_time || "12:00";
                        const [h] = currentTime.split(":");
                        setMessageForm({ ...messageForm, scheduled_time: `${h}:${e.target.value}` });
                      }}
                      className="flex-1 px-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-center"
                    >
                      <option value="">--</option>
                      {["00", "15", "30", "45"].map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={(() => {
                        if (!messageForm.scheduled_time) return "AM";
                        const [h] = messageForm.scheduled_time.split(":");
                        return parseInt(h, 10) >= 12 ? "PM" : "AM";
                      })()}
                      onChange={(e) => {
                        const currentTime = messageForm.scheduled_time || "12:00";
                        const [h, m] = currentTime.split(":");
                        let hour = parseInt(h, 10);
                        const wasPM = hour >= 12;
                        const nowPM = e.target.value === "PM";
                        if (wasPM && !nowPM) {
                          hour = hour === 12 ? 0 : hour - 12;
                        } else if (!wasPM && nowPM) {
                          hour = hour === 0 ? 12 : hour + 12;
                        }
                        setMessageForm({ ...messageForm, scheduled_time: `${String(hour).padStart(2, "0")}:${m}` });
                      }}
                      className="w-20 px-2 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-center font-medium"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Recipients Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Send To *</label>
                <select
                  value={messageForm.target_all ? "all" : messageForm.contact_group_id}
                  onChange={(e) => {
                    if (e.target.value === "all") {
                      setMessageForm({ ...messageForm, target_all: true, contact_group_id: "" });
                    } else {
                      setMessageForm({ ...messageForm, target_all: false, contact_group_id: e.target.value });
                    }
                  }}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="all">All Contacts ({totalContacts})</option>
                  {contactImports.length > 0 && (
                    <optgroup label="Contact Groups">
                      {contactImports.map((ci) => (
                        <option key={ci.id} value={ci.id}>
                          {ci.name || `Import ${ci.id.slice(0, 8)}`} ({ci.imported_count || 0} contacts)
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                onClick={resetMessageForm}
                disabled={messageLoading}
                className="px-5 py-2.5 text-gray-600 font-medium rounded-xl hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMessage}
                disabled={messageLoading}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#0059CF] text-white font-medium rounded-xl hover:bg-[#004ab3] transition disabled:opacity-50"
              >
                {messageLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    {editingMessage ? 'Update Message' : 'Add Message'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteDialog.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Trash2 className="text-red-500" size={20} />
                Delete Message
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-600 text-sm">
                This action cannot be undone. The scheduled job for "{deleteDialog.message?.name}" will be cancelled.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-900">{deleteDialog.confirmPhrase}</span> to confirm:
                </label>
                <input
                  type="text"
                  value={deleteDialog.inputValue}
                  onChange={(e) => setDeleteDialog({ ...deleteDialog, inputValue: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="Type the phrase to confirm"
                  autoFocus
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setDeleteDialog({ isOpen: false, message: null, confirmPhrase: "", inputValue: "" })}
                className="px-5 py-2.5 text-gray-600 font-medium rounded-xl hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteMessage}
                disabled={deleteDialog.inputValue !== deleteDialog.confirmPhrase}
                className="px-5 py-2.5 font-medium rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 bg-red-500 text-white hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
