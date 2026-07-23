"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Plus, Loader2, Edit, Trash2, Calendar, Clock, MessageSquare,
  Users, CheckCircle, AlertCircle, Send, Megaphone, Gift, RefreshCw, X, Save,
  LucideIcon, ChevronLeft, ChevronRight, Upload, ImageIcon, Eye
} from "lucide-react";
import { campaignsService, CampaignMessage } from "@/services/campaigns";
import { mediaService, MediaAsset } from "@/services/media";
import { templatesService } from "@/services/templates";
import { contactsService } from "@/services/contacts";
import { Campaign, Template, ContactImport } from "@/types";
import { logger } from "@/lib/utils/logger";
import { useAuth } from "@/context/auth";
import TemplatePreviewModal from "@/components/common/TemplatePreviewModal";

const CAMPAIGN_TYPE_ICONS: Record<string, LucideIcon> = {
  announcement: Megaphone,
  promotional: Gift,
  reminder: Clock,
  follow_up: RefreshCw,
};

const REPORT_PAGE_SIZE = 20;

export default function CampaignDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as string;
  const { user } = useAuth();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [messages, setMessages] = useState<CampaignMessage[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [contactImports, setContactImports] = useState<ContactImport[]>([]);
  const [totalContacts, setTotalContacts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  // Add/Edit Message State
  const [showMessageForm, setShowMessageForm] = useState(false);
  const [editingMessage, setEditingMessage] = useState<CampaignMessage | null>(null);
  const [messageLoading, setMessageLoading] = useState(false);
  const [messageError, setMessageError] = useState("");
  // Structured template input state
  const [selectedTemplate, setSelectedTemplate] = useState<import("@/types").Template | null>(null);
  const [bodyParams, setBodyParams] = useState<string[]>([]);
  const [headerData, setHeaderData] = useState<{ type: string; url: string } | null>(null);
  const [cardsJson, setCardsJson] = useState<any[]>([]);
  // Media picker state
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<'header' | number>('header');
  const [mediaPickerFilter, setMediaPickerFilter] = useState<'image' | 'video'>('image');
  const [mediaPickerTab, setMediaPickerTab] = useState<'library' | 'upload'>('library');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Template full preview
  const [showTemplatePreview, setShowTemplatePreview] = useState(false);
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

  // Report State with pagination
  const [reportDialog, setReportDialog] = useState<{ isOpen: boolean; message: CampaignMessage | null; loading: boolean; error: string | null; recipients: any[]; currentPage: number; totalCount: number; hasNext: boolean; hasPrev: boolean }>({
    isOpen: false,
    message: null,
    loading: false,
    error: null,
    recipients: [],
    currentPage: 1,
    totalCount: 0,
    hasNext: false,
    hasPrev: false,
  });

  // Issue 3: Track current report request to prevent race conditions
  const currentReportMessageId = useRef<string | null>(null);

  const openReport = async (message: CampaignMessage, page = 1) => {
    const messageId = message.id;
    currentReportMessageId.current = messageId;

    setReportDialog(prev => ({ ...prev, isOpen: true, message, loading: true, error: null, ...(page === 1 ? { recipients: [], currentPage: 1, totalCount: 0, hasNext: false, hasPrev: false } : {}) }));
    try {
      const data = await campaignsService.getMessageRecipients(campaignId, message.id, page);
      if (currentReportMessageId.current === messageId) {
        setReportDialog(prev => ({
          ...prev,
          loading: false,
          recipients: data.results || [],
          currentPage: page,
          totalCount: data.count || 0,
          hasNext: !!data.next,
          hasPrev: !!data.previous,
        }));
      }
    } catch (err) {
      logger.error("Failed to load recipients", err);
      if (currentReportMessageId.current === messageId) {
        setReportDialog(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load delivery report. Please try again.',
        }));
      }
    }
  };

  const getRecipientStatusBadge = (recipient: any) => {
    const status = String(recipient.display_status || recipient.status || '').toLowerCase();

    if (status === 'sent' || status === 'delivered') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
          <CheckCircle size={12} />
          Sent
        </span>
      );
    }
    if (status === 'failed') {
      return (
        <div className="group relative">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-100 cursor-help">
            <AlertCircle size={12} />
            Failed
          </span>
          {/* Issue 1: Show generic error message instead of raw provider/internal details */}
          {(recipient.error_message || recipient.error_code) && (
            <div className="absolute bottom-full mb-2 right-0 w-64 p-3 bg-gray-900 text-white text-xs rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
              <p className="font-semibold mb-1">Delivery Failed</p>
              <p>The message could not be delivered. Contact support for details.</p>
              <div className="absolute top-full right-4 -mt-1 border-4 border-transparent border-t-gray-900"></div>
            </div>
          )}
        </div>
      );
    }
    if (status === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
          <X size={12} />
          Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
        <Clock size={12} />
        Pending
      </span>
    );
  };

  const fetchCampaign = useCallback(async () => {
    try {
      setLoading(true);
      const [campaignData, messagesData, templatesData, contactImportsData, contactsData] = await Promise.all([
        campaignsService.getCampaign(campaignId),
        campaignsService.getCampaignMessages(campaignId).catch(() => []),
        templatesService.getClientTemplates().catch(() => ({ results: [] })),
        contactsService.getContactImports().catch(() => ({ results: [] })),
        contactsService.getContacts(1).catch(() => ({ count: 0 })),
      ]);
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
  }, [campaignId]);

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
    setSelectedTemplate(null);
    setBodyParams([]);
    setHeaderData(null);
    setCardsJson([]);
    setEditingMessage(null);
    setShowMessageForm(false);
    setMessageError("");
  };

  const openAddMessage = () => {
    resetMessageForm();
    setShowMessageForm(true);
  };

  /** Parse Meta components array into useful flags for rendering dynamic fields */
  const parseTemplateComponents = (components: any[]) => {
    let headerFormat = '';
    let bodyVarCount = 0;
    let isCarousel = false;
    const cardsInfo: Array<{ headerFormat: string; bodyVarCount: number }> = [];
    for (const comp of components || []) {
      if (comp.type === 'HEADER') {
        headerFormat = (comp.format || '').toLowerCase();
      } else if (comp.type === 'BODY') {
        const matches = (comp.text || '').match(/\{\{\d+\}\}/g);
        bodyVarCount = matches ? Math.max(...matches.map((m: string) => parseInt(m.replace(/[{}]/g, '')))) : 0;
      } else if (comp.type === 'CAROUSEL') {
        isCarousel = true;
        for (const card of comp.cards || []) {
          let cardHeaderFormat = '';
          let cardBodyVarCount = 0;
          for (const cc of card.components || []) {
            if (cc.type === 'HEADER') cardHeaderFormat = (cc.format || '').toLowerCase();
            if (cc.type === 'BODY') {
              const m = (cc.text || '').match(/\{\{\d+\}\}/g);
              cardBodyVarCount = m ? Math.max(...m.map((x: string) => parseInt(x.replace(/[{}]/g, '')))) : 0;
            }
          }
          cardsInfo.push({ headerFormat: cardHeaderFormat, bodyVarCount: cardBodyVarCount });
        }
      }
    }
    return { headerFormat, bodyVarCount, isCarousel, cardsInfo };
  };

  /** Called when user picks a template from the dropdown */
  const handleTemplateChange = (templateName: string) => {
    setMessageForm(prev => ({ ...prev, template_name: templateName }));
    if (!templateName) {
      setSelectedTemplate(null);
      setBodyParams([]);
      setHeaderData(null);
      setCardsJson([]);
      return;
    }
    const tmpl = templates.find(t => t.template_name === templateName);
    if (!tmpl) return;
    setSelectedTemplate(tmpl);
    const { headerFormat, bodyVarCount, isCarousel, cardsInfo } = parseTemplateComponents(tmpl.components || []);
    setHeaderData(headerFormat === 'image' || headerFormat === 'video' ? { type: headerFormat, url: '' } : null);
    setBodyParams(Array(bodyVarCount).fill(''));
    setCardsJson(
      isCarousel
        ? cardsInfo.map(card => ({
            header: { type: card.headerFormat || 'image', url: '' },
            bodyParams: Array(card.bodyVarCount).fill(''),
            buttonParams: [],
          }))
        : []
    );
  };

  /** Open the media library picker modal */
  const openMediaPicker = async (target: 'header' | number, filter: 'image' | 'video') => {
    setMediaPickerTarget(target);
    setMediaPickerFilter(filter);
    setMediaPickerTab('library');
    setUploadFile(null);
    setUploadName('');
    setUploadError('');
    setShowMediaPicker(true);
    setMediaLoading(true);
    try {
      const data = await mediaService.getMedia(1);
      setMediaAssets((data.results || []).filter(a => a.asset_type === filter.toUpperCase()));
    } catch (e) {
      logger.error('Failed to load media assets', e);
      setMediaAssets([]);
    } finally {
      setMediaLoading(false);
    }
  };

  /** Upload a new media file via POST /api/media/ then select it */
  const handleUploadMedia = async () => {
    if (!uploadFile) return;
    setUploadLoading(true);
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('name', uploadName.trim() || uploadFile.name);
      formData.append('asset_type', mediaPickerFilter.toUpperCase());
      const uploaded = await mediaService.uploadMedia(formData);
      // Add to library list and auto-select
      setMediaAssets(prev => [uploaded, ...prev]);
      selectMedia(uploaded);
    } catch (e: any) {
      logger.error('Upload failed', e);
      setUploadError(e?.response?.data?.detail || e?.message || 'Upload failed. Please try again.');
    } finally {
      setUploadLoading(false);
    }
  };

  /** Called when user selects a media asset in the picker */
  const selectMedia = (asset: MediaAsset) => {
    if (mediaPickerTarget === 'header') {
      setHeaderData({ type: mediaPickerFilter, url: asset.file_url });
    } else if (typeof mediaPickerTarget === 'number') {
      setCardsJson(prev =>
        prev.map((c, i) =>
          i === mediaPickerTarget ? { ...c, header: { ...c.header, url: asset.file_url } } : c
        )
      );
    }
    setShowMediaPicker(false);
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

    // Restore template-specific state so the header/variable/preview UI renders
    // and the save payload includes correct metadata without requiring re-selection.
    const tmpl = templates.find(t => t.template_name === message.template_name) || null;
    setSelectedTemplate(tmpl);
    setBodyParams(message.template_params?.length ? [...message.template_params] : []);
    setHeaderData(message.header_data || null);
    setCardsJson(message.cards_json || []);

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

      const parsedComps = selectedTemplate ? parseTemplateComponents(selectedTemplate.components || []) : null;
      const messageData: any = {
        name: messageForm.name,
        template_name: messageForm.template_name || undefined,
        content: messageForm.content || undefined,
        scheduled_at: scheduledDateTime,
        target_all: messageForm.target_all,
        contact_group_id: messageForm.target_all ? undefined : messageForm.contact_group_id || undefined,
      };
      if (selectedTemplate && parsedComps) {
        messageData.template_type = parsedComps.isCarousel ? 'carousel' : 'standard';
        messageData.template_params = bodyParams.length > 0 ? bodyParams : undefined;
        messageData.header_data = headerData?.url ? headerData : undefined;
        messageData.cards_json = cardsJson.length > 0 ? cardsJson : undefined;
      }

      if (editingMessage) {
        await campaignsService.updateCampaignMessage(campaignId, editingMessage.id, messageData);
      } else {
        await campaignsService.createCampaignMessage(campaignId, messageData);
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
      await campaignsService.deleteCampaignMessage(campaignId, deleteDialog.message.id);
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
    if (status === 'cancelled') {
      return <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">Cancelled</span>;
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
          <Link href="/dashboard/campaigns" className="text-[#0059CF] hover:underline">
            Back to Campaigns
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
          <Link
            href="/dashboard/campaigns"
            className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition mb-3 text-sm"
          >
            <ArrowLeft size={16} />
            Back to Campaigns
          </Link>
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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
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
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Target</p>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0059CF]/10 text-[#0059CF] rounded-full text-xs font-medium">
                <Users size={12} />
                {campaign.target_all ? 'All Contacts' : 'Selected Groups'}
              </span>
              {campaign.target_tags && campaign.target_tags.length > 0 && campaign.target_tags.map(tag => (
                <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">{tag}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200">
          <div className="flex items-center justify-between border-b border-gray-200">
            <div className="flex">
              <div className="px-6 py-4 text-sm font-medium text-[#0059CF] border-b-2 border-[#0059CF]">
                Messages ({messages.length})
              </div>
            </div>
            {/* Add Message Button - only show for non-completed campaigns */}
            {((campaign as any)?.display_status || campaign?.status || '').toLowerCase() !== 'completed' && (
              <button
                onClick={openAddMessage}
                className="px-4 py-2 mr-4 bg-[#0059CF] text-white rounded-xl font-medium text-sm hover:bg-[#004ab3] transition"
              >
                Add Message
              </button>
            )}
          </div>
        </div>

        {/* Messages Content */}
        {
          <div>

            {/* Messages List */}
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
                            <button
                              onClick={() => openReport(message)}
                              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition"
                              title="Delivery Report"
                            >
                              <Users size={16} />
                            </button>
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
        }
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
                <div className="relative">
                  <select
                    value={messageForm.template_name}
                    onChange={(e) => handleTemplateChange(e.target.value)}
                    className={`w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all appearance-none ${selectedTemplate ? 'pr-16' : 'pr-10'}`}
                  >
                    <option value="">Select a template...</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.template_name}>{t.template_name}</option>
                    ))}
                  </select>
                  {/* Native dropdown chevron */}
                  <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </div>
                  {/* Eye preview button — only when a template is selected, sits left of the chevron */}
                  {selectedTemplate && (
                    <button
                      type="button"
                      title="Preview template"
                      onClick={() => setShowTemplatePreview(true)}
                      className="absolute inset-y-0 right-8 flex items-center px-1.5 text-gray-400 hover:text-[#0059CF] transition-colors"
                    >
                      <Eye size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* Dynamic template inputs — only shown when a template is selected */}
              {selectedTemplate && (() => {
                const { headerFormat, bodyVarCount, isCarousel } = parseTemplateComponents(selectedTemplate.components || []);
                return (
                  <div className="space-y-4">
                    {/* Standard header media */}
                    {!isCarousel && (headerFormat === 'image' || headerFormat === 'video') && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Header {headerFormat === 'image' ? 'Image' : 'Video'} *
                        </label>
                        <div className="flex items-center gap-3">
                          {headerData?.url ? (
                            <div className="flex items-center gap-2 flex-1 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700 truncate">
                              <CheckCircle size={14} />
                              <span className="truncate">{headerData.url.split('/').pop()}</span>
                            </div>
                          ) : (
                            <div className="flex-1 px-3 py-2 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-sm text-gray-400">
                              No media selected
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => openMediaPicker('header', headerFormat as 'image' | 'video')}
                            className="px-3 py-2 bg-[#0059CF] text-white text-sm font-medium rounded-xl hover:bg-[#004ab3] transition whitespace-nowrap"
                          >
                            Choose Media
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Standard body variables */}
                    {!isCarousel && bodyVarCount > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Template Variables</label>
                        <div className="space-y-2">
                          {Array.from({ length: bodyVarCount }).map((_, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <span className="text-xs text-gray-500 w-20 shrink-0">Variable {i + 1}</span>
                              <input
                                type="text"
                                value={bodyParams[i] || ''}
                                onChange={(e) => {
                                  const next = [...bodyParams];
                                  next[i] = e.target.value;
                                  setBodyParams(next);
                                }}
                                placeholder={`Value for {{${i + 1}}}`}
                                className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Carousel cards */}
                    {isCarousel && cardsJson.length > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">Carousel Cards</label>
                        <div className="space-y-4">
                          {cardsJson.map((card, cardIdx) => (
                            <div key={cardIdx} className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
                              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Card {cardIdx + 1}</p>
                              {(card.header.type === 'image' || card.header.type === 'video') && (
                                <div>
                                  <label className="block text-xs text-gray-500 mb-1.5">
                                    {card.header.type === 'image' ? 'Image' : 'Video'}
                                  </label>
                                  <div className="flex items-center gap-2">
                                    {card.header.url ? (
                                      <div className="flex items-center gap-2 flex-1 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 truncate">
                                        <CheckCircle size={12} />
                                        <span className="truncate">{card.header.url.split('/').pop()}</span>
                                      </div>
                                    ) : (
                                      <div className="flex-1 px-3 py-2 bg-white border border-dashed border-gray-300 rounded-xl text-xs text-gray-400">
                                        No media selected
                                      </div>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => openMediaPicker(cardIdx, card.header.type as 'image' | 'video')}
                                      className="px-3 py-1.5 bg-[#0059CF] text-white text-xs font-medium rounded-xl hover:bg-[#004ab3] transition whitespace-nowrap"
                                    >
                                      Choose
                                    </button>
                                  </div>
                                </div>
                              )}
                              {card.bodyParams.length > 0 && (
                                <div className="space-y-2">
                                  {card.bodyParams.map((_: string, varIdx: number) => (
                                    <div key={varIdx} className="flex items-center gap-2">
                                      <span className="text-xs text-gray-500 w-14 shrink-0">Var {varIdx + 1}</span>
                                      <input
                                        type="text"
                                        value={cardsJson[cardIdx]?.bodyParams[varIdx] || ''}
                                        onChange={(e) => {
                                          setCardsJson(prev =>
                                            prev.map((c, ci) =>
                                              ci === cardIdx
                                                ? { ...c, bodyParams: c.bodyParams.map((v: string, vi: number) => vi === varIdx ? e.target.value : v) }
                                                : c
                                            )
                                          );
                                        }}
                                        placeholder={`Value for {{${varIdx + 1}}}`}
                                        className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                      />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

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

              {/* Recipients Selection - Unified dropdown */}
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

      {/* Template Full Preview (WhatsApp-style slide-over) — reflects live form values */}
      {showTemplatePreview && selectedTemplate && (
        <TemplatePreviewModal
          template={selectedTemplate}
          onClose={() => setShowTemplatePreview(false)}
          user={user}
          liveHeaderUrl={headerData?.url || undefined}
          liveBodyParams={bodyParams.length > 0 ? bodyParams : undefined}
          liveCardsJson={cardsJson.length > 0 ? cardsJson : undefined}
        />
      )}

      {/* Media Picker Modal */}
      {showMediaPicker && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60" onClick={() => setShowMediaPicker(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[80vh]">

            {/* Header */}
            <div className="p-5 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900">Select {mediaPickerFilter === 'image' ? 'Image' : 'Video'}</h3>
                <p className="text-xs text-gray-500 mt-0.5">Use an existing file or upload a new one</p>
              </div>
              <button onClick={() => setShowMediaPicker(false)} className="p-2 hover:bg-gray-100 rounded-lg transition">
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setMediaPickerTab('library')}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition ${
                  mediaPickerTab === 'library'
                    ? 'border-[#0059CF] text-[#0059CF]'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <ImageIcon size={15} />
                Media Library
              </button>
              <button
                onClick={() => { setMediaPickerTab('upload'); setUploadFile(null); setUploadName(''); setUploadError(''); }}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition ${
                  mediaPickerTab === 'upload'
                    ? 'border-[#0059CF] text-[#0059CF]'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Upload size={15} />
                Upload New
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-5">

              {/* ---- LIBRARY TAB ---- */}
              {mediaPickerTab === 'library' && (
                mediaLoading ? (
                  <div className="flex items-center justify-center h-40">
                    <Loader2 size={24} className="animate-spin text-[#0059CF]" />
                  </div>
                ) : mediaAssets.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <ImageIcon size={22} className="text-gray-400" />
                    </div>
                    <p className="text-gray-600 text-sm font-medium">No {mediaPickerFilter}s in your library</p>
                    <p className="text-xs text-gray-400 mt-1 mb-4">Switch to the &quot;Upload New&quot; tab to add one</p>
                    <button
                      onClick={() => setMediaPickerTab('upload')}
                      className="px-4 py-2 bg-[#0059CF] text-white text-sm font-medium rounded-xl hover:bg-[#004ab3] transition"
                    >
                      Upload Now
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {mediaAssets.map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => selectMedia(asset)}
                        className="group flex flex-col items-center p-3 rounded-xl border border-gray-200 hover:border-[#0059CF] hover:bg-[#0059CF]/5 transition text-left"
                      >
                        <div className="w-full aspect-video bg-gray-100 rounded-lg overflow-hidden mb-2 flex items-center justify-center">
                          {asset.asset_type === 'IMAGE' ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={asset.file_url} alt={asset.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-gray-400">
                              <div className="text-2xl mb-1">🎬</div>
                              <span className="text-xs px-2 truncate max-w-full">{asset.file_name}</span>
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-gray-700 font-medium truncate w-full text-center group-hover:text-[#0059CF]">
                          {asset.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )
              )}

              {/* ---- UPLOAD TAB ---- */}
              {mediaPickerTab === 'upload' && (
                <div className="space-y-4">

                  {/* Hidden file input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={mediaPickerFilter === 'image' ? 'image/*' : 'video/*'}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setUploadFile(f);
                      if (f && !uploadName) setUploadName(f.name.replace(/\.[^.]+$/, ''));
                      setUploadError('');
                    }}
                  />

                  {/* Drop / click zone */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`w-full border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 transition ${
                      uploadFile
                        ? 'border-[#0059CF] bg-[#0059CF]/5'
                        : 'border-gray-300 hover:border-[#0059CF] hover:bg-gray-50'
                    }`}
                  >
                    {uploadFile ? (
                      <>
                        <CheckCircle size={28} className="text-[#0059CF]" />
                        <div className="text-center">
                          <p className="text-sm font-medium text-gray-900">{uploadFile.name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{(uploadFile.size / 1024 / 1024).toFixed(2)} MB — click to change</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <Upload size={28} className="text-gray-400" />
                        <div className="text-center">
                          <p className="text-sm font-medium text-gray-700">Click to select a {mediaPickerFilter}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{mediaPickerFilter === 'image' ? 'PNG, JPG, WEBP' : 'MP4, MOV, WEBM'}</p>
                        </div>
                      </>
                    )}
                  </button>

                  {/* Name input */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Display Name</label>
                    <input
                      type="text"
                      value={uploadName}
                      onChange={(e) => setUploadName(e.target.value)}
                      placeholder="e.g. Summer Sale Banner"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  {/* Error */}
                  {uploadError && (
                    <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100">
                      {uploadError}
                    </div>
                  )}

                  {/* Upload button */}
                  <button
                    type="button"
                    onClick={handleUploadMedia}
                    disabled={!uploadFile || uploadLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-[#0059CF] text-white text-sm font-medium rounded-xl hover:bg-[#004ab3] transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploadLoading ? (
                      <><Loader2 size={16} className="animate-spin" /> Uploading...</>
                    ) : (
                      <><Upload size={16} /> Upload &amp; Select</>
                    )}
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* Delivery Report Slide-over */}
      {reportDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setReportDialog({ ...reportDialog, isOpen: false })} />

          <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white shadow-xl flex flex-col">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Delivery Report</h2>
                <p className="text-sm text-gray-500 mt-1">{reportDialog.message?.name}</p>
              </div>
              <button
                onClick={() => setReportDialog({ ...reportDialog, isOpen: false })}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {reportDialog.loading ? (
                <div className="flex items-center justify-center h-64">
                  <Loader2 size={24} className="text-[#0059CF] animate-spin" />
                </div>
              ) : reportDialog.error ? (
                /* Issue 2: Show error state instead of treating failure as empty */
                <div className="p-12 text-center">
                  <AlertCircle size={32} className="mx-auto mb-4 text-red-400" />
                  <p className="text-red-600 font-medium">{reportDialog.error}</p>
                  <button
                    onClick={() => reportDialog.message && openReport(reportDialog.message)}
                    className="mt-4 text-[#0059CF] hover:underline text-sm"
                  >
                    Try again
                  </button>
                </div>
              ) : reportDialog.recipients.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                  <Users size={32} className="mx-auto mb-4 text-gray-300" />
                  <p>No recipients found for this message.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {reportDialog.recipients.map((recipient) => (
                    <div key={recipient.id} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 font-bold text-sm">
                          {recipient.contact_name ? recipient.contact_name.charAt(0).toUpperCase() : '#'}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{recipient.contact_name || 'Unknown Contact'}</p>
                          <p className="text-xs text-gray-500 font-mono">{recipient.contact_phone}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        {getRecipientStatusBadge(recipient)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  {reportDialog.totalCount > 0 ? (
                    <>Showing {((reportDialog.currentPage - 1) * REPORT_PAGE_SIZE) + 1}–{Math.min(reportDialog.currentPage * REPORT_PAGE_SIZE, reportDialog.totalCount)} of {reportDialog.totalCount} recipients</>
                  ) : (
                    <>Total {reportDialog.recipients.length} recipients</>
                  )}
                </p>
                {(reportDialog.hasNext || reportDialog.hasPrev) && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => reportDialog.message && openReport(reportDialog.message, reportDialog.currentPage - 1)}
                      disabled={!reportDialog.hasPrev || reportDialog.loading}
                      className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span className="text-xs text-gray-600 font-medium px-2">
                      Page {reportDialog.currentPage}
                    </span>
                    <button
                      onClick={() => reportDialog.message && openReport(reportDialog.message, reportDialog.currentPage + 1)}
                      disabled={!reportDialog.hasNext || reportDialog.loading}
                      className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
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
