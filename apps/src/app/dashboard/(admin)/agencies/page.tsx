"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, List, ShieldAlert, ShieldCheck, Trash2, Loader2, Building2, Search, Edit } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { agenciesService } from "@/services/agencies";
import { Agency } from "@/types";
import { logger } from "@/lib/utils/logger";

export default function AgenciesPage() {
  const router = useRouter();
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    action: "delete" | "suspend" | "activate" | null;
    agencyId: string;
    agencyName: string;
    confirmPhrase: string;
    inputValue: string;
  }>({ isOpen: false, action: null, agencyId: "", agencyName: "", confirmPhrase: "", inputValue: "" });

  const fetchAgencies = useCallback(async () => {
    setLoading(true);
    try {
      const data = await agenciesService.getAgencies();
      setAgencies(data.results);
    } catch (error) {
      logger.error("Failed to fetch agencies", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgencies();
  }, [fetchAgencies]);

  // Open confirm dialog for suspend
  const openSuspendConfirm = (agency: Agency) => {
    const phrase = `Suspend ${agency.name}`;
    setConfirmDialog({
      isOpen: true,
      action: "suspend",
      agencyId: agency.id,
      agencyName: agency.name,
      confirmPhrase: phrase,
      inputValue: "",
    });
  };

  // Open confirm dialog for activate
  const openActivateConfirm = (agency: Agency) => {
    const phrase = `Activate ${agency.name}`;
    setConfirmDialog({
      isOpen: true,
      action: "activate",
      agencyId: agency.id,
      agencyName: agency.name,
      confirmPhrase: phrase,
      inputValue: "",
    });
  };

  // Open confirm dialog for delete
  const openDeleteConfirm = (agency: Agency) => {
    const phrase = `Delete ${agency.name}`;
    setConfirmDialog({
      isOpen: true,
      action: "delete",
      agencyId: agency.id,
      agencyName: agency.name,
      confirmPhrase: phrase,
      inputValue: "",
    });
  };

  // Close confirm dialog
  const closeConfirmDialog = () => {
    setConfirmDialog({ isOpen: false, action: null, agencyId: "", agencyName: "", confirmPhrase: "", inputValue: "" });
  };

  // Handle confirm action
  const handleConfirmAction = async () => {
    if (confirmDialog.inputValue !== confirmDialog.confirmPhrase) return;

    setActionLoading(confirmDialog.agencyId);
    try {
      if (confirmDialog.action === "delete") {
        await agenciesService.deleteAgency(confirmDialog.agencyId);
      } else if (confirmDialog.action === "suspend") {
        await agenciesService.suspendAgency(confirmDialog.agencyId);
      } else if (confirmDialog.action === "activate") {
        await agenciesService.activateAgency(confirmDialog.agencyId);
      }
      await fetchAgencies();
      closeConfirmDialog();
    } catch (error) {
      logger.error(`Failed to ${confirmDialog.action} agency`, error);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredAgencies = agencies.filter(agency =>
    agency.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination calculations
  const totalPages = Math.ceil(filteredAgencies.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedAgencies = filteredAgencies.slice(startIndex, endIndex);

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const getStatusBadge = (agency: Agency) => {
    if (agency.is_suspended) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-red-50 text-red-600 rounded-full">
          <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
          Suspended
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">
        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
        Active
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] flex items-center gap-3 font-heading">
            <div className="w-10 h-10 bg-[#0059CF]/10 rounded-xl flex items-center justify-center border border-[#0059CF]/20">
              <Building2 size={18} className="text-[#0059CF]" />
            </div>
            All Agencies
          </h1>
          <p className="text-[#475569] mt-1 text-sm">Manage all agencies across the platform</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search agencies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm"
            />
          </div>
          <Link
            href="/dashboard/agencies"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium text-sm transition-all duration-200 bg-[#F8F8F8] text-[#0F172A] border border-[#E5E7EB] hover:bg-gray-100"
          >
            All Agencies
          </Link>
          <Link
            href="/dashboard/agencies/create"
            className="flex items-center gap-2 px-3 py-1.5 bg-[#0059CF] text-white rounded-lg font-medium text-sm transition-all duration-200 hover:bg-[#004ab3]"
          >
            Create Agency
          </Link>
        </div>
      </div>

      {/* Agency List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="animate-spin text-[#0059CF] mb-4" size={40} />
          <p className="text-gray-500 text-sm font-medium">Loading agencies...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full border-none">
            <thead className="bg-gray-50/50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agency</th>
                <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[140px]">Status</th>
                <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[140px]">Plan</th>
                <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[120px]">Clients</th>
                <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[160px]">Created</th>
                <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-[100px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 bg-white">
              {paginatedAgencies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
                        <Building2 size={32} className="text-gray-300" />
                      </div>
                      <div>
                        <p className="text-gray-900 font-medium">No agencies yet</p>
                        <p className="text-gray-400 text-sm mt-1">Start by adding your first agency partner</p>
                      </div>
                      <Link
                        href="/dashboard/agencies/create"
                        className="px-5 py-2 bg-[#0059CF] text-white rounded-xl text-sm font-medium mt-2 transition-transform active:scale-95 text-center"
                      >
                        Create Your First Agency
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedAgencies.map((agency) => (
                  <tr
                    key={agency.id}
                    onClick={() => router.push(`/dashboard/agencies/${agency.id}`)}
                    className="hover:bg-gray-50/80 transition-all cursor-pointer group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-[#0059CF]/10 rounded-xl flex items-center justify-center text-[#0059CF] font-semibold text-sm uppercase group-hover:bg-[#0059CF] group-hover:text-white transition-colors duration-300">
                          {agency.name.substring(0, 2)}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <div className="font-medium text-gray-900 text-sm group-hover:text-[#0059CF] transition-colors">
                            {agency.name}
                          </div>
                          {agency.website_url && (
                            <div className="text-xs text-gray-400 font-normal">{agency.website_url}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">{getStatusBadge(agency)}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium bg-gray-50 text-gray-600 rounded-lg border border-gray-100">
                        {agency.plan_type || 'STARTER'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="text-sm font-medium text-gray-600 bg-gray-50 w-8 h-8 rounded-lg flex items-center justify-center mx-auto border border-gray-100">
                        {agency.client_count ?? 0}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="text-sm font-normal text-gray-500">
                        {new Date(agency.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dashboard/agencies/${agency.id}`);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-[#0059CF] bg-[#0059CF]/5 hover:bg-[#0059CF]/10 rounded-lg transition-colors border border-[#0059CF]/10"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination Footer */}
          {filteredAgencies.length > ITEMS_PER_PAGE && (
            <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
              <p className="text-xs text-gray-400">
                Showing <span className="font-medium text-gray-600">{startIndex + 1}</span> - <span className="font-medium text-gray-600">{Math.min(endIndex, filteredAgencies.length)}</span> of <span className="font-medium text-gray-600">{filteredAgencies.length}</span> agencies
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => { e.stopPropagation(); setCurrentPage(prev => Math.max(1, prev - 1)); }}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 text-xs font-medium text-gray-500 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum = i + 1;
                  if (totalPages > 5) {
                    if (currentPage <= 3) pageNum = i + 1;
                    else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                    else pageNum = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={(e) => { e.stopPropagation(); setCurrentPage(pageNum); }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${currentPage === pageNum
                        ? 'text-white bg-[#0059CF]'
                        : 'text-gray-500 bg-white border border-gray-200 hover:bg-gray-50'
                        }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={(e) => { e.stopPropagation(); setCurrentPage(prev => Math.min(totalPages, prev + 1)); }}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 text-xs font-medium text-gray-500 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Phrase-based Confirm Dialog */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => !actionLoading && closeConfirmDialog()} />
          <div className="relative bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden shadow-2xl">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                {confirmDialog.action === "delete" && <Trash2 className="text-red-500" size={20} />}
                {confirmDialog.action === "suspend" && <ShieldAlert className="text-amber-500" size={20} />}
                {confirmDialog.action === "activate" && <ShieldCheck className="text-emerald-500" size={20} />}
                {confirmDialog.action === "delete" && "Delete Agency"}
                {confirmDialog.action === "suspend" && "Suspend Agency"}
                {confirmDialog.action === "activate" && "Activate Agency"}
              </h3>
              <p className="text-gray-600 text-sm mb-4">
                {confirmDialog.action === "delete" && `Are you sure you want to delete "${confirmDialog.agencyName}"? This action cannot be undone.`}
                {confirmDialog.action === "suspend" && `This will suspend "${confirmDialog.agencyName}" and disable their access.`}
                {confirmDialog.action === "activate" && `This will activate "${confirmDialog.agencyName}" and restore their access.`}
              </p>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-900 border border-gray-200">{confirmDialog.confirmPhrase}</span> to confirm
                </label>
                <input
                  type="text"
                  value={confirmDialog.inputValue}
                  onChange={(e) => setConfirmDialog({ ...confirmDialog, inputValue: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none transition-all"
                  placeholder="Type confirmation phrase"
                  autoFocus
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t border-gray-100">
              <button
                onClick={closeConfirmDialog}
                disabled={actionLoading === confirmDialog.agencyId}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 text-sm font-medium rounded-xl transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                disabled={confirmDialog.inputValue !== confirmDialog.confirmPhrase || actionLoading === confirmDialog.agencyId}
                className={`px-4 py-2 text-white text-sm font-medium rounded-xl transition disabled:opacity-50 flex items-center gap-2 ${confirmDialog.action === "delete" ? "bg-red-600 hover:bg-red-700" :
                  confirmDialog.action === "suspend" ? "bg-amber-600 hover:bg-amber-700" :
                    "bg-emerald-600 hover:bg-emerald-700"
                  }`}
              >
                {actionLoading === confirmDialog.agencyId && <Loader2 className="animate-spin" size={16} />}
                {confirmDialog.action === "delete" && "Delete"}
                {confirmDialog.action === "suspend" && "Suspend"}
                {confirmDialog.action === "activate" && "Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
