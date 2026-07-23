"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Plus, Loader2, Edit, Trash2, Send, Save, Megaphone, Gift, Clock, RefreshCw, LucideIcon } from "lucide-react";
import { campaignsService, CampaignMessage } from "@/services/campaigns";
import { contactsService } from "@/services/contacts";
import { templatesService } from "@/services/templates";
import { logger } from "@/lib/utils/logger";
import { Campaign, Template, ContactImport } from "@/types";
import TemplatePreviewCard from "@/components/common/TemplatePreviewCard";

const CAMPAIGN_TYPE_ICONS: Record<string, LucideIcon> = {
  announcement: Megaphone,
  promotional: Gift,
  reminder: Clock,
  follow_up: RefreshCw,
};

interface CampaignEditModalProps {
  campaign: Campaign | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tenantId?: string;
}

export default function CampaignEditModal({ campaign, isOpen, onClose, onSuccess, tenantId }: CampaignEditModalProps) {
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<CampaignMessage[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [contactImports, setContactImports] = useState<ContactImport[]>([]);
  const [totalContacts, setTotalContacts] = useState(0);

  // Message form state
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

  // Delete dialog state
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; message: CampaignMessage | null; confirmPhrase: string; inputValue: string }>({
    isOpen: false,
    message: null,
    confirmPhrase: "",
    inputValue: "",
  });

  const fetchData = useCallback(async () => {
    if (!campaign) return;
    setLoading(true);
    try {
      const [messagesData, templatesData, contactImportsData, contactsData] = await Promise.all([
        campaignsService.getCampaignMessages(campaign.id, tenantId).catch(() => []),
        templatesService.getTemplatesForClient(tenantId || '').catch(() => ({ results: [] })),
        contactsService.getContactImports(1, tenantId).catch(() => ({ results: [] })),
        contactsService.getContacts(1, tenantId).catch(() => ({ count: 0 })),
      ]);
      const messagesList = Array.isArray(messagesData) ? messagesData : (messagesData as any)?.results || [];
      setMessages(messagesList);
      const templatesList = Array.isArray(templatesData) ? templatesData : (templatesData as any)?.results || [];
      setTemplates(templatesList);
      const importsList = Array.isArray(contactImportsData) ? contactImportsData : (contactImportsData as any)?.results || [];
      setContactImports(importsList);
      setTotalContacts((contactsData as any)?.count || 0);
    } catch (err) {
      logger.error("Failed to fetch campaign data", err);
    } finally {
      setLoading(false);
    }
  }, [campaign, tenantId]);

  useEffect(() => {
    if (isOpen && campaign) {
      fetchData();
    }
  }, [isOpen, campaign, fetchData]);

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
    if (!campaign) return;
    if (!messageForm.name.trim()) { setMessageError("Message name is required"); return; }
    if (!messageForm.scheduled_date || !messageForm.scheduled_time) { setMessageError("Schedule date and time are required"); return; }
    if (!messageForm.template_name && !messageForm.content) { setMessageError("Either template or custom content is required"); return; }
    if (!messageForm.target_all && !messageForm.contact_group_id) { setMessageError("Please select a contact group or enable 'Send to all contacts'"); return; }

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
        await campaignsService.updateCampaignMessage(campaign.id, editingMessage.id, messageData, tenantId);
      } else {
        await campaignsService.createCampaignMessage(campaign.id, messageData, tenantId);
      }

      await fetchData();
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
    if (!campaign || !deleteDialog.message || deleteDialog.inputValue !== deleteDialog.confirmPhrase) return;

    try {
      await campaignsService.deleteCampaignMessage(campaign.id, deleteDialog.message.id, tenantId);
      await fetchData();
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

  if (!isOpen || !campaign) return null;

  const TypeIcon = (campaign.campaign_type && CAMPAIGN_TYPE_ICONS[campaign.campaign_type]) || Megaphone;

  return (
    <>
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

          {/* Content */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Tabs Header */}
            <div className="px-6 py-3 border-b border-gray-200 flex items-center justify-between">
              <span className="text-sm font-medium text-[#0059CF]">Messages ({messages.length})</span>
              <button
                onClick={openAddMessage}
                className="px-4 py-2 bg-[#0059CF] text-white rounded-xl font-medium text-sm hover:bg-[#004ab3] transition"
              >
                Add Message
              </button>
            </div>

            {/* Messages List */}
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
                  <p className="text-gray-500 mb-4">No messages yet. Add your first message to get started.</p>
                  <button
                    onClick={openAddMessage}
                    className="text-[#0059CF] hover:text-[#004ab3] text-sm font-medium"
                  >
                    Add your first message →
                  </button>
                </div>
              ) : (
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
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
            <button
              onClick={() => { onSuccess(); onClose(); }}
              className="px-5 py-2.5 bg-[#0059CF] text-white font-medium rounded-xl hover:bg-[#004ab3] transition text-sm"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit Message Slide-over Panel */}
      {showMessageForm && (
        <div className="fixed inset-0 z-[60] flex">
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
                  <input
                    type="time"
                    value={messageForm.scheduled_time}
                    onChange={(e) => setMessageForm({ ...messageForm, scheduled_time: e.target.value })}
                    className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  />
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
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
    </>
  );
}
