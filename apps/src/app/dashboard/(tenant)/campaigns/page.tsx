"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Trash2, Loader2, Megaphone, Gift, Clock, RefreshCw, LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { campaignsService } from "@/services/campaigns";
import { Campaign, PaginatedResponse } from "@/types";
import { Pagination } from "@/components/common";
import { logger } from "@/lib/utils/logger";

const CAMPAIGN_TYPE_ICONS: Record<string, LucideIcon> = {
  announcement: Megaphone,
  promotional: Gift,
  reminder: Clock,
  follow_up: RefreshCw,
};

const PAGE_SIZE = 20;

export default function CampaignsPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    campaignId: string;
    campaignName: string;
    confirmPhrase: string;
    inputValue: string;
  }>({ isOpen: false, campaignId: "", campaignName: "", confirmPhrase: "", inputValue: "" });

  const fetchCampaigns = useCallback(async (page: number = 1) => {
    setLoading(true);
    try {
      const data: PaginatedResponse<Campaign> = await campaignsService.getCampaigns(page);
      setCampaigns(data.results || []);
      setTotalCount(data.count || 0);
    } catch (error) {
      logger.error("Failed to fetch campaigns", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns(currentPage);
  }, [fetchCampaigns, currentPage]);

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of table
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Open confirm dialog for delete
  const openDeleteConfirm = (campaign: Campaign) => {
    const phrase = `Delete ${campaign.name}`;
    setConfirmDialog({
      isOpen: true,
      campaignId: campaign.id,
      campaignName: campaign.name,
      confirmPhrase: phrase,
      inputValue: "",
    });
  };

  // Close confirm dialog
  const closeConfirmDialog = () => {
    setConfirmDialog({ isOpen: false, campaignId: "", campaignName: "", confirmPhrase: "", inputValue: "" });
  };

  // Handle confirm action
  const handleConfirmAction = async () => {
    if (confirmDialog.inputValue !== confirmDialog.confirmPhrase) return;

    setActionLoading(confirmDialog.campaignId);
    try {
      await campaignsService.deleteCampaign(confirmDialog.campaignId);
      await fetchCampaigns(currentPage);
      closeConfirmDialog();
    } catch (error) {
      logger.error("Failed to delete campaign", error);
    } finally {
      setActionLoading(null);
    }
  };

  // Filter campaigns by search query (client-side for current page)
  const filteredCampaigns = campaigns.filter(campaign =>
    campaign.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (campaign: Campaign) => {
    const status = String((campaign as any).display_status || campaign.status || '').toLowerCase();
    switch (status) {
      case 'ongoing':
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
            Ongoing
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-purple-50 text-purple-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span>
            Completed
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-blue-50 text-blue-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
            Scheduled
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full"></span>
            Draft
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
            {status}
          </span>
        );
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">
            Campaigns
          </h1>
          <p className="text-[#475569] text-sm">Create and manage your WhatsApp campaigns</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search campaigns..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-64 pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm"
            />
          </div>
          <Link
            href="/dashboard/campaigns/create"
            className="flex items-center gap-2 px-5 py-2.5 bg-[#0059CF] text-white rounded-xl font-medium text-sm transition-all duration-200 hover:bg-[#004ab3] shadow-sm"
          >
            <Plus size={16} />
            New Campaign
          </Link>
        </div>
      </div>

      {/* Campaign List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-xl border border-gray-100 shadow-sm">
          <Loader2 className="animate-spin text-[#0059CF] mb-4" size={32} />
          <p className="text-gray-400 text-sm font-medium">Crunching campaign data...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full border-none">
            <thead className="bg-gray-50 border-b border-gray-100">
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
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                        <Megaphone size={24} className="text-gray-400" />
                      </div>
                      <p className="text-gray-500">No campaigns yet</p>
                      <Link
                        href="/dashboard/campaigns/create"
                        className="text-[#0059CF] hover:text-[#004ab3] text-sm font-medium"
                      >
                        Create your first campaign →
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((campaign) => {
                  const TypeIcon = (campaign.campaign_type && CAMPAIGN_TYPE_ICONS[campaign.campaign_type]) || Megaphone;
                  return (
                    <tr
                      key={campaign.id}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => router.push(`/dashboard/campaigns/${campaign.id}`)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-[#0059CF] rounded-lg flex items-center justify-center text-white font-semibold text-xs uppercase">
                            {campaign.name.substring(0, 2)}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 text-sm">{campaign.name}</div>
                            {campaign.description && (
                              <div className="text-xs text-gray-400 truncate max-w-xs">{campaign.description}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <TypeIcon size={14} className="text-gray-400" />
                          <span className="text-sm text-gray-600 capitalize">
                            {campaign.campaign_type?.replace('_', ' ') || 'General'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(campaign)}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(campaign.start_date)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(campaign.end_date)}
                      </td>
                      <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {actionLoading === campaign.id ? (
                            <Loader2 className="animate-spin text-gray-400" size={18} />
                          ) : (
                            <>
                              {((campaign as any).display_status || campaign.status || '').toLowerCase() === 'completed' ? (
                                <button
                                  onClick={() => router.push(`/dashboard/campaigns/${campaign.id}`)}
                                  className="px-3 py-1.5 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition font-medium"
                                  title="View"
                                >
                                  View
                                </button>
                              ) : (
                                <button
                                  onClick={() => router.push(`/dashboard/campaigns/${campaign.id}`)}
                                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-[#0059CF] bg-[#0059CF]/10 hover:bg-[#0059CF]/20 rounded-lg transition font-medium"
                                  title="Manage"
                                >
                                  Manage
                                </button>
                              )}
                              <button
                                onClick={() => openDeleteConfirm(campaign)}
                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                                title="Delete"
                              >
                                <Trash2 size={18} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalCount}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
            />
          )}
        </div>
      )}

      {/* Phrase Confirmation Modal */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Trash2 className="text-red-500" size={20} />
                Delete Campaign
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-600 text-sm">
                This action cannot be undone. All messages and scheduled jobs associated with &quot;{confirmDialog.campaignName}&quot; will be permanently removed.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-900">{confirmDialog.confirmPhrase}</span> to confirm:
                </label>
                <input
                  type="text"
                  value={confirmDialog.inputValue}
                  onChange={(e) => setConfirmDialog({ ...confirmDialog, inputValue: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="Type the phrase to confirm"
                  autoFocus
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={closeConfirmDialog}
                className="px-5 py-2.5 text-gray-600 font-medium rounded-xl hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                disabled={confirmDialog.inputValue !== confirmDialog.confirmPhrase || actionLoading === confirmDialog.campaignId}
                className="px-5 py-2.5 font-medium rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 bg-red-500 text-white hover:bg-red-600"
              >
                {actionLoading === confirmDialog.campaignId && <Loader2 className="animate-spin" size={16} />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
