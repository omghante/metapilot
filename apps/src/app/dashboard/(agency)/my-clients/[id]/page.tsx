"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Send, Users, Image, Loader2, TrendingUp, FileImage, FileVideo, FileText, File, Trash2, FileSpreadsheet, CheckCircle, XCircle, Clock, AlertCircle, LayoutTemplate,Settings, Key, Gauge } from "lucide-react";
import { agencyClientsService } from "@/services/clients";
import { campaignsService } from "@/services/campaigns";
import { contactsService } from "@/services/contacts";
import { mediaService, MediaAsset } from "@/services/media";
import { templatesService } from "@/services/templates";

import { Tenant, Campaign, Contact, ContactImport, Template } from "@/types";
import { useAuth } from "@/context/auth";
import { useBreadcrumb } from "@/context/breadcrumb";
import { CampaignFormModal, ContactFormModal, MediaUploadModal } from "@/components/modals";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { logger } from "@/lib/utils/logger";

type TabType = "overview" | "campaigns" | "contacts" | "media" | "templates" | "settings";

// Type guard for tab validation
const isValidTab = (tab: string | null): tab is TabType => {
  const validTabs: TabType[] = ["overview", "campaigns", "contacts", "media", "templates", "settings"];
  return tab !== null && validTabs.includes(tab as TabType);
};

export default function ClientDetailPage() {
  const { isAgencyAdmin } = useAuth();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const clientId = params.id as string;
  const rawTab = searchParams.get('tab');
  const validatedTab = isValidTab(rawTab) ? rawTab : "overview";
  const { setCustomSegments, clearCustomSegments } = useBreadcrumb();

  const [client, setClient] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>(validatedTab);

  // Data states
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsCount, setContactsCount] = useState(0);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [contactImports, setContactImports] = useState<ContactImport[]>([]);
  const [contactImportsLoading, setContactImportsLoading] = useState(false);
  const [importsExpanded, setImportsExpanded] = useState(true);
  const [deletingImportId, setDeletingImportId] = useState<string | null>(null);
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);

  // Templates state
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [templatesError, setTemplatesError] = useState<string | null>(null);



  // Data loading flags to prevent redundant fetches
  const [hasLoadedCampaigns, setHasLoadedCampaigns] = useState(false);
  const [hasLoadedContacts, setHasLoadedContacts] = useState(false);
  const [hasLoadedMedia, setHasLoadedMedia] = useState(false);
  const [hasLoadedTemplates, setHasLoadedTemplates] = useState(false);
  

  // Modal states
  const [campaignFormOpen, setCampaignFormOpen] = useState(false);
  const [contactFormOpen, setContactFormOpen] = useState(false);
  const [mediaUploadOpen, setMediaUploadOpen] = useState(false);

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    type: 'media' | 'import' | null;
    id: string | null;
    title: string;
    message: string;
  }>({ isOpen: false, type: null, id: null, title: '', message: '' });

  useEffect(() => { if (!isAgencyAdmin) router.push("/dashboard"); }, [isAgencyAdmin, router]);

  const fetchClient = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    try {
      const response = await agencyClientsService.getClient(clientId);
      setClient(response.client || response);
    } catch (error) {
      logger.error("Failed to fetch client", error);
      router.push("/dashboard/my-clients");
    } finally { setLoading(false); }
  }, [clientId, router]);

  const fetchCampaigns = useCallback(async () => {
    if (!clientId || hasLoadedCampaigns) return;
    setCampaignsLoading(true);
    try {
      const data = await campaignsService.getCampaigns(1, clientId);
      setCampaigns(Array.isArray(data) ? data : (data.results || data || []));
      setHasLoadedCampaigns(true);
    } catch (error) { logger.error("Failed to fetch campaigns", error); }
    finally { setCampaignsLoading(false); }
  }, [clientId, hasLoadedCampaigns]);

  const fetchContacts = useCallback(async () => {
    if (!clientId || hasLoadedContacts) return;
    setContactsLoading(true);
    try {
      const data = await contactsService.getContacts(1, clientId);
      setContacts(Array.isArray(data) ? data : (data.results || []));
      // Store total count from paginated response
      setContactsCount(typeof data?.count === 'number' ? data.count : (Array.isArray(data) ? data.length : (data.results?.length || 0)));
      setHasLoadedContacts(true);
    } catch (error) { logger.error("Failed to fetch contacts", error); }
    finally { setContactsLoading(false); }
  }, [clientId, hasLoadedContacts]);

  const fetchMedia = useCallback(async () => {
    if (!clientId || hasLoadedMedia) return;
    setMediaLoading(true);
    try {
      const data = await mediaService.getMedia(1, clientId);
      setMedia(Array.isArray(data) ? data : (data.results || []));
      setHasLoadedMedia(true);
    } catch (error) { logger.error("Failed to fetch media", error); }
    finally { setMediaLoading(false); }
  }, [clientId, hasLoadedMedia]);

  const fetchContactImports = useCallback(async () => {
    if (!clientId) return;
    setContactImportsLoading(true);
    try {
      const data = await contactsService.getContactImports(1, clientId);
      setContactImports(data.results || []);
    } catch (error) { logger.error("Failed to fetch contact imports", error); }
    finally { setContactImportsLoading(false); }
  }, [clientId]);

  const fetchTemplates = useCallback(async () => {
    if (!clientId || hasLoadedTemplates) return;
    setTemplatesLoading(true);
    setTemplatesError(null);
    try {
      const data = await templatesService.getTemplatesForClient(clientId);
      setTemplates(Array.isArray(data) ? data : (data.results || []));
      setHasLoadedTemplates(true);
    } catch (error) {
      logger.error("Failed to fetch templates", error);
      setTemplatesError("Failed to load templates. Please try again.");
    }
    finally { setTemplatesLoading(false); }
  }, [clientId, hasLoadedTemplates]);



  // Show confirm dialog for deleting import
  const promptDeleteImport = (importId: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'import',
      id: importId,
      title: 'Delete Import',
      message: 'Are you sure you want to delete this import record? This action cannot be undone.'
    });
  };

  // Show confirm dialog for deleting media
  const promptDeleteMedia = (mediaId: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'media',
      id: mediaId,
      title: 'Delete Media',
      message: 'Are you sure you want to delete this media asset? This action cannot be undone.'
    });
  };

  // Handle confirm dialog action
  const handleConfirmDelete = async () => {
    const { type, id } = confirmDialog;
    if (!id) return;

    if (type === 'import') {
      setDeletingImportId(id);
      setConfirmDialog(prev => ({ ...prev, isOpen: false }));
      try {
        await contactsService.deleteContactImport(id);
        setContactImports(prev => prev.filter(i => i.id !== id));
      } catch (error) {
        logger.error("Failed to delete import", error);
      } finally {
        setDeletingImportId(null);
      }
    } else if (type === 'media') {
      setDeletingMediaId(id);
      setConfirmDialog(prev => ({ ...prev, isOpen: false }));
      try {
        await mediaService.deleteMedia(id);
        setMedia(prev => prev.filter(m => m.id !== id));
      } catch (error) {
        logger.error("Failed to delete media", error);
      } finally {
        setDeletingMediaId(null);
      }
    }
  };

  const getImportStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; icon: any }> = {
      COMPLETED: { bg: 'bg-green-50', text: 'text-green-600', icon: CheckCircle },
      PROCESSING: { bg: 'bg-[#0059CF]/10', text: 'text-[#0059CF]', icon: Clock },
      PENDING: { bg: 'bg-yellow-50', text: 'text-yellow-600', icon: Clock },
      FAILED: { bg: 'bg-red-50', text: 'text-red-600', icon: XCircle },
    };
    const style = styles[status] || { bg: 'bg-gray-50', text: 'text-gray-600', icon: AlertCircle };
    const Icon = style.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full ${style.bg} ${style.text}`}>
        <Icon size={12} />{status}
      </span>
    );
  };

  useEffect(() => { fetchClient(); }, [fetchClient]);

  // Set breadcrumb with client name instead of UUID
  useEffect(() => {
    if (client) {
      setCustomSegments([{ name: client.name }]);
    }
    return () => clearCustomSegments();
  }, [client, setCustomSegments, clearCustomSegments]);

  useEffect(() => {
    // Smart data fetching based on tab - only fetch if not already loaded
    if (activeTab === "campaigns" && !hasLoadedCampaigns) fetchCampaigns();
    if (activeTab === "contacts" && !hasLoadedContacts) { fetchContacts(); fetchContactImports(); }
    if (activeTab === "media" && !hasLoadedMedia) fetchMedia();
    if (activeTab === "templates" && !hasLoadedTemplates) fetchTemplates();
    if (activeTab === "overview") {
      // Use Promise.allSettled for better resilience - all fetches will complete even if some fail
      Promise.allSettled([
        !hasLoadedCampaigns ? fetchCampaigns() : Promise.resolve(),
        !hasLoadedContacts ? fetchContacts() : Promise.resolve(),
        !hasLoadedMedia ? fetchMedia() : Promise.resolve(),
        !hasLoadedTemplates ? fetchTemplates() : Promise.resolve()
      ]);
    }
  }, [activeTab, hasLoadedCampaigns, hasLoadedContacts, hasLoadedMedia, hasLoadedTemplates, fetchCampaigns, fetchContacts, fetchContactImports, fetchMedia, fetchTemplates]);





  const getMediaIcon = (type: string) => type === 'IMAGE' ? <FileImage size={18} className="text-[#0059CF]" /> : type === 'VIDEO' ? <FileVideo size={18} className="text-purple-600" /> : type === 'DOCUMENT' ? <FileText size={18} className="text-orange-600" /> : <File size={18} className="text-gray-600" />;

  if (!isAgencyAdmin) return null;
  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-[#0059CF]" size={32} /></div>;
  if (!client) return <div className="text-center py-20"><p className="text-gray-500">Client not found</p></div>;

  const tabs = [
    { id: "overview" as TabType, name: "Overview", icon: TrendingUp },
    { id: "campaigns" as TabType, name: "Campaigns", icon: Send, count: campaigns.length },
    { id: "contacts" as TabType, name: "Contacts", icon: Users, count: contactsCount },
    { id: "media" as TabType, name: "Media", icon: Image, count: media.length },
    { id: "templates" as TabType, name: "Templates", icon: LayoutTemplate, count: templates.length },
    { id: "settings" as TabType, name: "Settings", icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => router.push("/dashboard/my-clients")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-[#0059CF] transition-colors mb-3"
        >
          <ArrowLeft size={14} />
          Back to My Clients
        </button>
        <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">{client?.name || 'Loading...'}</h1>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex">{tabs.map((t) => (
            <button key={t.id} onClick={() => setActiveTab(t.id)} className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition ${activeTab === t.id ? "border-[#0059CF] text-[#0059CF] bg-[#0059CF]/10/50" : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"}`}><t.icon size={18} />{t.name}{t.count !== undefined && t.count > 0 && <span className="ml-1 px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">{t.count}</span>}</button>
          ))}</nav>
        </div>

        <div className="p-6">
          {/* Overview */}
          {activeTab === "overview" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div onClick={() => setActiveTab("campaigns")} className="bg-gradient-to-br from-[#0059CF]/5 to-[#0059CF]/15 rounded-xl p-4 cursor-pointer hover:shadow-md transition border border-[#0059CF]/10"><div className="flex items-center gap-3 mb-2"><div className="w-9 h-9 bg-[#0059CF] rounded-lg flex items-center justify-center"><Send size={18} className="text-white" /></div><span className="text-sm font-medium text-[#0059CF]">Campaigns</span></div><p className="text-2xl font-bold text-[#0F172A]">{campaigns.length}</p></div>
                <div onClick={() => setActiveTab("contacts")} className="bg-gradient-to-br from-[#0059CF]/5 to-[#0059CF]/15 rounded-xl p-4 cursor-pointer hover:shadow-md transition border border-[#0059CF]/10"><div className="flex items-center gap-3 mb-2"><div className="w-9 h-9 bg-[#0059CF] rounded-lg flex items-center justify-center"><Users size={18} className="text-white" /></div><span className="text-sm font-medium text-[#0059CF]">Contacts</span></div><p className="text-2xl font-bold text-[#0F172A]">{contactsCount}</p></div>
                <div onClick={() => setActiveTab("media")} className="bg-gradient-to-br from-[#0059CF]/5 to-[#0059CF]/15 rounded-xl p-4 cursor-pointer hover:shadow-md transition border border-[#0059CF]/10"><div className="flex items-center gap-3 mb-2"><div className="w-9 h-9 bg-[#0059CF] rounded-lg flex items-center justify-center"><Image size={18} className="text-white" /></div><span className="text-sm font-medium text-[#0059CF]">Media</span></div><p className="text-2xl font-bold text-[#0F172A]">{media.length}</p></div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">Client Details</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div><p className="text-xs text-gray-500">Domain</p><p className="font-medium text-gray-900 text-sm">{client.domain || 'Not set'}</p></div>
                  <div><p className="text-xs text-gray-500">API Rate Limit</p><p className="font-medium text-gray-900 text-sm">{client.api_rate_limit || 100}/min</p></div>
                  <div><p className="text-xs text-gray-500">Message Limit</p><p className="font-medium text-gray-900 text-sm">{client.monthly_message_limit?.toLocaleString() || '10,000'}/mo</p></div>
                  <div><p className="text-xs text-gray-500">Created</p><p className="font-medium text-gray-900 text-sm">{new Date(client.created_at).toLocaleDateString()}</p></div>
                </div>
              </div>
            </div>
          )}

          {/* Campaigns */}
          {activeTab === "campaigns" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{campaigns.length} campaign{campaigns.length !== 1 ? 's' : ''}</p>
                <button onClick={() => setCampaignFormOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition">Create Campaign</button>
              </div>
              {campaignsLoading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#0059CF]" size={24} /></div> :
                campaigns.length === 0 ? (
                  <div className="text-center py-20 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="w-14 h-14 bg-[#0059CF]/15 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <Send size={24} className="text-[#0059CF]" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">No campaigns yet</h3>
                    <p className="text-sm text-gray-500 mb-4">Create your first campaign to get started</p>
                    <button onClick={() => setCampaignFormOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition">Create Campaign</button>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Campaign</th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Type</th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Start Date</th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">End Date</th>
                          <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {campaigns.map((c) => {
                          const displayStatus = String((c as any).display_status || c.status || '').toLowerCase();
                          const formatDate = (dateStr?: string) => dateStr ? new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';
                          return (
                            <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 bg-[#0059CF] rounded-lg flex items-center justify-center text-white font-semibold text-xs uppercase">
                                    {c.name.substring(0, 2)}
                                  </div>
                                  <div>
                                    <div className="font-medium text-gray-900 text-sm">{c.name}</div>
                                    {c.description && <div className="text-xs text-gray-400 truncate max-w-xs">{c.description}</div>}
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-sm text-gray-600 capitalize">{c.campaign_type?.replace('_', ' ') || 'General'}</span>
                              </td>
                              <td className="px-6 py-4">
                                {displayStatus === 'ongoing' || displayStatus === 'active' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">
                                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>Ongoing
                                  </span>
                                ) : displayStatus === 'completed' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-purple-50 text-purple-600 rounded-full">
                                    <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span>Completed
                                  </span>
                                ) : displayStatus === 'scheduled' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-blue-50 text-blue-600 rounded-full">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>Scheduled
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
                                    <span className="w-1.5 h-1.5 bg-gray-500 rounded-full"></span>{displayStatus || 'Draft'}
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-500">{formatDate(c.start_date)}</td>
                              <td className="px-6 py-4 text-sm text-gray-500">{formatDate(c.end_date)}</td>
                              <td className="px-6 py-4">
                                <div className="flex items-center justify-end gap-1">
                                  {displayStatus === 'completed' ? (
                                    <button
                                      onClick={() => router.push(`/dashboard/my-clients/${clientId}/campaigns/${c.id}`)}
                                      className="px-3 py-1.5 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition font-medium"
                                    >
                                      View
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => router.push(`/dashboard/my-clients/${clientId}/campaigns/${c.id}`)}
                                      className="px-3 py-1.5 text-sm text-[#0059CF] bg-[#0059CF]/10 hover:bg-[#0059CF]/20 rounded-lg transition font-medium"
                                    >
                                      Manage
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
            </div>
          )}

          {/* Contacts */}
          {activeTab === "contacts" && (
            <div className="space-y-6">
              {/* Contacts Table */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-gray-500">{contactsCount} contact{contactsCount !== 1 ? 's' : ''}</p>
                  <button onClick={() => setContactFormOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition">
                    Add Contact
                  </button>
                </div>

                {contactsLoading ? (
                  <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-[#0059CF]" size={24} />
                  </div>
                ) : contacts.length === 0 ? (
                  <div className="text-center py-20 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="w-14 h-14 bg-[#0059CF]/15 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <Users size={24} className="text-[#0059CF]" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">No contacts yet</h3>
                    <p className="text-sm text-gray-500 mb-4">Import contacts from a CSV file or add them manually</p>
                    <button onClick={() => setContactFormOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition">
                      Add Contact
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tags</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {contacts.map((contact) => (
                          <tr key={contact.id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3">
                              <span className="font-medium text-gray-900">{contact.name || '-'}</span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">{contact.phone || contact.phone_number || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{contact.email || '-'}</td>
                            <td className="px-4 py-3">
                              {contact.tags && contact.tags.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {contact.tags.slice(0, 2).map((tag, idx) => (
                                    <span key={idx} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">{tag}</span>
                                  ))}
                                  {contact.tags.length > 2 && (
                                    <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs">+{contact.tags.length - 2}</span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-gray-400 text-sm">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${contact.is_subscribed !== false ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'
                                }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${contact.is_subscribed !== false ? 'bg-green-500' : 'bg-gray-400'}`} />
                                {contact.is_subscribed !== false ? 'Subscribed' : 'Unsubscribed'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Divider */}
              <hr className="border-gray-200" />

              {/* Uploaded Files Section */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Import History</h3>
                    <p className="text-sm text-gray-500">{contactImports.length} file{contactImports.length !== 1 ? 's' : ''} uploaded</p>
                  </div>
                </div>

                {contactImportsLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="animate-spin text-gray-400" size={24} />
                  </div>
                ) : contactImports.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-100">
                    <FileSpreadsheet size={24} className="text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No imports yet</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {contactImports.map((imp) => (
                      <div
                        key={imp.id}
                        className="group bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-300 hover:shadow-sm transition-all"
                      >
                        {/* Card Header */}
                        <div className="flex items-start justify-between mb-4">
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                            <FileSpreadsheet size={20} className="text-gray-600" />
                          </div>
                          <div className="flex items-center gap-2">
                            {getImportStatusBadge(imp.status)}
                            <button
                              onClick={() => promptDeleteImport(imp.id)}
                              disabled={deletingImportId === imp.id}
                              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                              title="Delete"
                            >
                              {deletingImportId === imp.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                            </button>
                          </div>
                        </div>

                        {/* File Info */}
                        <h4 className="font-medium text-gray-900 truncate mb-1">{imp.name || imp.file_name}</h4>
                        {imp.name && (
                          <p className="text-xs text-gray-400 truncate mb-3">{imp.file_name}</p>
                        )}
                        {!imp.name && <div className="mb-3"></div>}

                        {/* Stats Row */}
                        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                          <span>{new Date(imp.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                          <span>•</span>
                          <span>{imp.total_rows} rows</span>
                        </div>

                        {/* Import Stats */}
                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-green-600 font-medium">{imp.imported_count} new</span>
                          {imp.duplicate_count > 0 && (
                            <span className="text-blue-500">{imp.duplicate_count} updated</span>
                          )}
                          {imp.error_count > 0 && (
                            <span className="text-red-500">{imp.error_count} errors</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Media */}
          {activeTab === "media" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{media.length} asset{media.length !== 1 ? 's' : ''}</p>
                <button onClick={() => setMediaUploadOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition">Upload Media</button>
              </div>
              {mediaLoading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#0059CF]" size={24} /></div> :
                media.length === 0 ? (
                  <div className="text-center py-20 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="w-14 h-14 bg-[#0059CF]/15 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <Image size={24} className="text-[#0059CF]" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">No media yet</h3>
                    <p className="text-sm text-gray-500 mb-4">Upload images, videos, or documents for your campaigns</p>
                    <button onClick={() => setMediaUploadOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition">Upload Media</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{media.map((m) => (
                    <div key={m.id} className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-gray-300 hover:shadow-md transition">
                      {/* Image Preview or Icon */}
                      {m.asset_type === 'IMAGE' && m.file_url ? (
                        <div className="relative h-40 bg-gray-100">
                          <img
                            src={m.file_url}
                            alt={m.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                              (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                            }}
                          />
                          <div className="hidden absolute inset-0 flex items-center justify-center bg-gray-100">
                            <FileImage size={40} className="text-gray-300" />
                          </div>
                          {/* Hover Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                            <button
                              onClick={() => promptDeleteMedia(m.id)}
                              disabled={deletingMediaId === m.id}
                              className="p-2.5 bg-white rounded-lg hover:bg-red-50 transition shadow"
                              title="Delete"
                            >
                              {deletingMediaId === m.id ? <Loader2 size={18} className="animate-spin text-gray-700" /> : <Trash2 size={18} className="text-red-500" />}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="relative h-32 bg-gray-50 flex items-center justify-center">
                          <div className="w-14 h-14 bg-white rounded-xl border border-gray-200 flex items-center justify-center">
                            {getMediaIcon(m.asset_type)}
                          </div>
                          {/* Hover Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                            <button
                              onClick={() => promptDeleteMedia(m.id)}
                              disabled={deletingMediaId === m.id}
                              className="p-2.5 bg-white rounded-lg hover:bg-red-50 transition shadow"
                              title="Delete"
                            >
                              {deletingMediaId === m.id ? <Loader2 size={18} className="animate-spin text-gray-700" /> : <Trash2 size={18} className="text-red-500" />}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Info Section */}
                      <div className="p-4">
                        <h4 className="font-medium text-gray-900 truncate">{m.name}</h4>
                        <p className="text-xs text-gray-500 truncate mb-2">{m.file_name}</p>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 rounded">{m.asset_type}</span>
                          {m.file_size && <span className="text-xs text-gray-400">{(m.file_size / 1024).toFixed(1)} KB</span>}
                        </div>
                      </div>
                    </div>
                  ))}</div>
                )}
            </div>
          )}

          {/* Templates */}
          {activeTab === "templates" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{templates.length} template{templates.length !== 1 ? 's' : ''} assigned</p>
              </div>
              {templatesLoading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#0059CF]" size={24} /></div> :
                templatesError ? (
                  <div className="text-center py-20 bg-red-50 rounded-xl border border-red-100">
                    <div className="w-14 h-14 bg-red-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <AlertCircle size={24} className="text-red-600" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">Failed to load templates</h3>
                    <p className="text-sm text-gray-500 mb-4">{templatesError}</p>
                    <button
                      onClick={() => { setHasLoadedTemplates(false); fetchTemplates(); }}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition"
                    >
                      Try Again
                    </button>
                  </div>
                ) :
                  templates.length === 0 ? (
                    <div className="text-center py-20 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="w-14 h-14 bg-[#0059CF]/15 rounded-xl flex items-center justify-center mx-auto mb-4">
                        <LayoutTemplate size={24} className="text-[#0059CF]" />
                      </div>
                      <h3 className="text-base font-semibold text-gray-900 mb-1">No templates assigned</h3>
                      <p className="text-sm text-gray-500">Contact your administrator to assign templates to this client</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {templates.map((t) => (
                        <div key={t.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:border-[#0059CF]/30 hover:shadow-md transition">
                          <div className="flex items-start justify-between mb-3">
                            <div className="w-10 h-10 bg-[#0059CF]/15 rounded-lg flex items-center justify-center">
                              <LayoutTemplate size={20} className="text-[#0059CF]" />
                            </div>
                            <span className={`text-xs font-medium px-2 py-1 rounded-full ${t.template_type === 'marketing' ? 'bg-[#0059CF]/15 text-[#0059CF]' :
                              t.template_type === 'utility' ? 'bg-[#0059CF]/15 text-[#0059CF]' :
                                'bg-gray-100 text-gray-600'
                              }`}>{t.template_type || 'Template'}</span>
                          </div>
                          <h4 className="font-medium text-gray-900 truncate mb-1">{t.template_name}</h4>
                          <p className="text-xs text-gray-500 mb-2">Language: {t.language || 'en'}</p>
                          <div className="flex items-center gap-2">
                            {t.has_variables && <span className="text-xs bg-[#0059CF]/10 text-[#0059CF] px-2 py-0.5 rounded">Variables</span>}
                            {t.has_buttons && <span className="text-xs bg-[#0059CF]/10 text-[#0059CF] px-2 py-0.5 rounded">Buttons</span>}
                            {t.header_media_type !== 'none' && <span className="text-xs bg-[#0059CF]/10 text-[#0059CF] px-2 py-0.5 rounded">Media</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
            </div>
          )}

          {/* Settings */}
          {activeTab === "settings" && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Settings size={18} />Client Configuration</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between py-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Status</span>
                      <span className={`text-sm font-medium px-2 py-0.5 rounded-full ${client.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                        client.status === 'SUSPENDED' ? 'bg-red-100 text-red-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>{client.status}</span>
                    </div>
                    <div className="flex items-center justify-between py-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Plan Type</span>
                      <span className="text-sm font-medium text-gray-900">{client.plan_type || 'STARTER'}</span>
                    </div>
                    <div className="flex items-center justify-between py-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Domain</span>
                      <span className="text-sm font-medium text-gray-900">{client.domain || 'Not set'}</span>
                    </div>
                    <div className="flex items-center justify-between py-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Created</span>
                      <span className="text-sm font-medium text-gray-900">{new Date(client.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between py-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600 flex items-center gap-2"><Gauge size={14} />API Rate Limit</span>
                      <span className="text-sm font-medium text-gray-900">{client.api_rate_limit || 100}/min</span>
                    </div>
                    <div className="flex items-center justify-between py-3 border-b border-gray-100">
                      <span className="text-sm text-gray-600 flex items-center gap-2"><Send size={14} />Monthly Message Limit</span>
                      <span className="text-sm font-medium text-gray-900">{client.monthly_message_limit?.toLocaleString() || '10,000'}/mo</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Key size={18} />WhatsApp API Status</h3>
                <p className="text-sm text-gray-500">WhatsApp Business API configuration is managed separately. Contact the client administrator for API key status.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <CampaignFormModal isOpen={campaignFormOpen} onClose={() => setCampaignFormOpen(false)} onSuccess={fetchCampaigns} tenantId={clientId} />
      <ContactFormModal isOpen={contactFormOpen} onClose={() => setContactFormOpen(false)} onSuccess={fetchContacts} tenantId={clientId} />
      <MediaUploadModal isOpen={mediaUploadOpen} onClose={() => setMediaUploadOpen(false)} onSuccess={fetchMedia} tenantId={clientId} />

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmDelete}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText="Delete"
        variant="danger"
        loading={deletingImportId !== null || deletingMediaId !== null}
      />
    </div>
  );
}
