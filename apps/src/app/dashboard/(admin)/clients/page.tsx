"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, List, Search, ShieldAlert, ShieldCheck, Trash2, User, Loader2, Edit } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clientsService } from "@/services/clients";
import { Tenant } from "@/types";
import { useAuth } from "@/context/auth";
import { logger } from "@/lib/utils/logger";

export default function ClientsPage() {
  const { isSuperAdmin } = useAuth();
  const router = useRouter();
  const [clients, setClients] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    action: "delete" | "suspend" | "activate" | null;
    clientId: string;
    clientName: string;
    confirmPhrase: string;
    inputValue: string;
  }>({ isOpen: false, action: null, clientId: "", clientName: "", confirmPhrase: "", inputValue: "" });

  // Protect route
  useEffect(() => {
    if (!isSuperAdmin) {
      router.push("/dashboard");
    }
  }, [isSuperAdmin, router]);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const data = await clientsService.getClients();
      setClients(data.results);
    } catch (error) {
      logger.error("Failed to fetch clients", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSuperAdmin) {
      fetchClients();
    }
  }, [fetchClients, isSuperAdmin]);

  // Open confirm dialog for suspend
  const openSuspendConfirm = (client: Tenant) => {
    const phrase = `Suspend ${client.name}`;
    setConfirmDialog({
      isOpen: true,
      action: "suspend",
      clientId: client.id,
      clientName: client.name,
      confirmPhrase: phrase,
      inputValue: "",
    });
  };

  // Open confirm dialog for activate
  const openActivateConfirm = (client: Tenant) => {
    const phrase = `Activate ${client.name}`;
    setConfirmDialog({
      isOpen: true,
      action: "activate",
      clientId: client.id,
      clientName: client.name,
      confirmPhrase: phrase,
      inputValue: "",
    });
  };

  // Open confirm dialog for delete
  const openDeleteConfirm = (client: Tenant) => {
    const phrase = `Delete ${client.name}`;
    setConfirmDialog({
      isOpen: true,
      action: "delete",
      clientId: client.id,
      clientName: client.name,
      confirmPhrase: phrase,
      inputValue: "",
    });
  };

  // Close confirm dialog
  const closeConfirmDialog = () => {
    setConfirmDialog({ isOpen: false, action: null, clientId: "", clientName: "", confirmPhrase: "", inputValue: "" });
  };

  // Handle confirm action
  const handleConfirmAction = async () => {
    if (confirmDialog.inputValue !== confirmDialog.confirmPhrase) return;

    setActionLoading(confirmDialog.clientId);
    try {
      if (confirmDialog.action === "delete") {
        await clientsService.deleteClient(confirmDialog.clientId);
      } else if (confirmDialog.action === "suspend") {
        await clientsService.suspendClient(confirmDialog.clientId);
      } else if (confirmDialog.action === "activate") {
        await clientsService.activateClient(confirmDialog.clientId);
      }
      await fetchClients();
      closeConfirmDialog();
    } catch (error) {
      logger.error(`Failed to ${confirmDialog.action} client`, error);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination calculations
  const totalPages = Math.ceil(filteredClients.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedClients = filteredClients.slice(startIndex, endIndex);

  // Reset to first page when search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
            Active
          </span>
        );
      case 'SUSPENDED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-red-50 text-red-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
            Suspended
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-amber-50 text-amber-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
            Pending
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

  if (!isSuperAdmin) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] flex items-center gap-3 font-heading">
            <div className="w-10 h-10 bg-[#0059CF]/10 rounded-xl flex items-center justify-center border border-[#0059CF]/20">
              <User size={18} className="text-[#0059CF]" />
            </div>
            All Clients
          </h1>
          <p className="text-[#475569] mt-1 text-sm">Manage all clients across the platform</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm"
            />
          </div>
          <Link
            href="/dashboard/clients"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium text-sm transition-all duration-200 bg-[#F8F8F8] text-[#0F172A] border border-[#E5E7EB] hover:bg-gray-100"
          >
            All Clients
          </Link>
          <Link
            href="/dashboard/clients/create"
            className="flex items-center gap-2 px-3 py-1.5 bg-[#0059CF] text-white rounded-lg font-medium text-sm transition-all duration-200 hover:bg-[#004ab3]"
          >
            Create Client
          </Link>
        </div>
      </div>

      {/* Client List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="animate-spin text-[#0059CF] mb-4" size={40} />
          <p className="text-gray-500 text-sm font-medium">Loading organization network...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full border-none">
            <thead className="bg-gray-50/50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[160px]">Status</th>
                <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[160px]">Plan</th>
                <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[180px]">Created</th>
                <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-[100px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 bg-white">
              {paginatedClients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
                        <User size={32} className="text-gray-300" />
                      </div>
                      <div>
                        <p className="text-gray-900 font-medium">No clients yet</p>
                        <p className="text-gray-400 text-sm mt-1">Start by creating your first client workspace</p>
                      </div>
                      <Link
                        href="/dashboard/clients/create"
                        className="px-5 py-2 bg-[#0059CF] text-white rounded-xl text-sm font-medium mt-2 transition-transform active:scale-95"
                      >
                        Create Your First Client
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedClients.map((client) => (
                  <tr
                    key={client.id}
                    onClick={() => router.push(`/dashboard/clients/${client.id}`)}
                    className="hover:bg-gray-50/80 transition-all cursor-pointer group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-[#0059CF]/10 rounded-xl flex items-center justify-center text-[#0059CF] font-semibold text-sm uppercase group-hover:bg-[#0059CF] group-hover:text-white transition-colors duration-300">
                          {client.name.substring(0, 2)}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <div className="font-medium text-gray-900 text-sm group-hover:text-[#0059CF] transition-colors">
                            {client.name}
                          </div>
                          {client.domain && (
                            <div className="text-xs text-gray-400 font-normal">{client.domain}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">{getStatusBadge(client.status)}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium bg-gray-50 text-gray-600 rounded-lg border border-gray-100">
                        {client.plan_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="text-sm font-normal text-gray-500">
                        {new Date(client.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dashboard/clients/${client.id}`);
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
          {filteredClients.length > ITEMS_PER_PAGE && (
            <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
              <p className="text-xs text-gray-400">
                Showing <span className="font-medium text-gray-600">{startIndex + 1}</span> - <span className="font-medium text-gray-600">{Math.min(endIndex, filteredClients.length)}</span> of <span className="font-medium text-gray-600">{filteredClients.length}</span> clients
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

      {/* Phrase Confirmation Modal */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                {confirmDialog.action === "delete" && <Trash2 className="text-red-500" size={20} />}
                {confirmDialog.action === "suspend" && <ShieldAlert className="text-amber-500" size={20} />}
                {confirmDialog.action === "activate" && <ShieldCheck className="text-emerald-500" size={20} />}
                {confirmDialog.action === "delete" ? "Delete Client" :
                  confirmDialog.action === "suspend" ? "Suspend Client" : "Activate Client"}
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-600 text-sm">
                {confirmDialog.action === "delete"
                  ? `This action cannot be undone. All data associated with "${confirmDialog.clientName}" will be permanently removed.`
                  : confirmDialog.action === "suspend"
                    ? `This will suspend "${confirmDialog.clientName}" and prevent access to the platform.`
                    : `This will reactivate "${confirmDialog.clientName}" and restore access to the platform.`
                }
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-900 border border-gray-200">{confirmDialog.confirmPhrase}</span> to confirm:
                </label>
                <input
                  type="text"
                  value={confirmDialog.inputValue}
                  onChange={(e) => setConfirmDialog({ ...confirmDialog, inputValue: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none transition-all"
                  placeholder="Type the phrase to confirm"
                  autoFocus
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
              <button
                onClick={closeConfirmDialog}
                className="px-5 py-2.5 text-gray-600 font-medium rounded-xl hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                disabled={confirmDialog.inputValue !== confirmDialog.confirmPhrase || actionLoading === confirmDialog.clientId}
                className={`px-5 py-2.5 font-medium rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 ${confirmDialog.action === "delete"
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : confirmDialog.action === "suspend"
                    ? "bg-amber-500 text-white hover:bg-amber-600"
                    : "bg-emerald-500 text-white hover:bg-emerald-600"
                  }`}
              >
                {actionLoading === confirmDialog.clientId && <Loader2 className="animate-spin" size={16} />}
                {confirmDialog.action === "delete" ? "Delete" :
                  confirmDialog.action === "suspend" ? "Suspend" : "Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
