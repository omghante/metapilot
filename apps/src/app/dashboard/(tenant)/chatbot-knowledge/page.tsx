"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, List, Loader2, Eye, Edit, Trash2, Bot, MessageSquare, Check, X, ChevronLeft, ChevronRight, BarChart3 } from "lucide-react";
import { waChatbotService, KnowledgeEntry, KnowledgeStats } from "@/services/wa-chatbot";
import { useAuth } from "@/context/auth";
import { useRouter } from "next/navigation";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { logger } from "@/lib/utils/logger";

type ViewMode = "list" | "create";

const ITEMS_PER_PAGE = 10;

export default function ChatbotKnowledgePage() {
    const { isTenantAdmin, isTenantUser } = useAuth();
    const router = useRouter();

    const [viewMode, setViewMode] = useState<ViewMode>("list");
    const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
    const [stats, setStats] = useState<KnowledgeStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    // Form state
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState("");
    const [formData, setFormData] = useState({
        keywords: "",
        english_response: "",
        marathi_response: "",
        is_active: true,
    });

    // Confirm dialog state
    const [confirmDialog, setConfirmDialog] = useState<{
        isOpen: boolean;
        entryId: string;
        entryKeywords: string;
    }>({ isOpen: false, entryId: "", entryKeywords: "" });

    // Edit modal state
    const [selectedEntry, setSelectedEntry] = useState<KnowledgeEntry | null>(null);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editLoading, setEditLoading] = useState(false);
    const [editData, setEditData] = useState({
        keywords: "",
        english_response: "",
        marathi_response: "",
        is_active: true,
    });

    // Protect route - only tenant users
    useEffect(() => {
        if (!isTenantAdmin && !isTenantUser) {
            router.push("/dashboard");
        }
    }, [isTenantAdmin, isTenantUser, router]);

    const fetchEntries = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const data = await waChatbotService.getKnowledgeEntries(page);
            setEntries(data.results || []);
            setTotalCount(data.count || 0);
            setCurrentPage(page);
        } catch (error) {
            logger.error("Failed to fetch knowledge entries", error);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchStats = useCallback(async () => {
        try {
            const data = await waChatbotService.getKnowledgeStats();
            setStats(data);
        } catch (error) {
            logger.error("Failed to fetch stats", error);
        }
    }, []);

    useEffect(() => {
        fetchEntries(1);
        fetchStats();
    }, [fetchEntries, fetchStats]);

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
    const startItem = (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalCount);

    const openDeleteConfirm = (entry: KnowledgeEntry) => {
        setConfirmDialog({
            isOpen: true,
            entryId: entry.id,
            entryKeywords: entry.keywords.slice(0, 3).join(", "),
        });
    };

    const handleDeleteConfirm = async () => {
        setActionLoading(confirmDialog.entryId);
        try {
            await waChatbotService.deleteKnowledgeEntry(confirmDialog.entryId);
            await fetchEntries(currentPage);
            await fetchStats();
            setConfirmDialog({ isOpen: false, entryId: "", entryKeywords: "" });
        } catch (error) {
            logger.error("Failed to delete entry", error);
        } finally {
            setActionLoading(null);
        }
    };

    const handleEditEntry = (entry: KnowledgeEntry) => {
        setSelectedEntry(entry);
        setEditData({
            keywords: entry.keywords.join(", "),
            english_response: entry.english_response,
            marathi_response: entry.marathi_response || "",
            is_active: entry.is_active,
        });
        setEditModalOpen(true);
    };

    const handleUpdateEntry = async () => {
        if (!selectedEntry) return;
        setEditLoading(true);
        try {
            const keywords = editData.keywords.split(",").map(k => k.trim()).filter(k => k);
            await waChatbotService.updateKnowledgeEntry(selectedEntry.id, {
                keywords,
                english_response: editData.english_response,
                marathi_response: editData.marathi_response,
                is_active: editData.is_active,
            });
            await fetchEntries(currentPage);
            await fetchStats();
            setEditModalOpen(false);
            setSelectedEntry(null);
        } catch (error) {
            logger.error("Failed to update entry", error);
        } finally {
            setEditLoading(false);
        }
    };

    const handleCreateEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormLoading(true);
        setFormError("");

        try {
            const keywords = formData.keywords.split(",").map(k => k.trim()).filter(k => k);
            if (keywords.length === 0) {
                setFormError("At least one keyword is required");
                setFormLoading(false);
                return;
            }

            await waChatbotService.createKnowledgeEntry({
                keywords,
                english_response: formData.english_response,
                marathi_response: formData.marathi_response || undefined,
                is_active: formData.is_active,
            });

            setFormData({ keywords: "", english_response: "", marathi_response: "", is_active: true });
            setViewMode("list");
            await fetchEntries(1);
            await fetchStats();
        } catch (error: any) {
            setFormError(error?.response?.data?.detail || "Failed to create entry");
        } finally {
            setFormLoading(false);
        }
    };

    const getStatusBadge = (isActive: boolean) => {
        if (isActive) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                    <Check size={12} />
                    Active
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                <X size={12} />
                Inactive
            </span>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Chatbot Knowledge Base</h1>
                    <p className="text-gray-600 mt-1">Manage FAQ entries for your WhatsApp chatbot</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setViewMode("list")}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${viewMode === "list" ? "bg-[#0059CF] text-white border-[#0059CF]" : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"}`}
                    >
                        <List size={18} />
                        List
                    </button>
                    <button
                        onClick={() => setViewMode("create")}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${viewMode === "create" ? "bg-[#0059CF] text-white border-[#0059CF]" : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"}`}
                    >
                        <Plus size={18} />
                        Add Entry
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#0059CF]/15 rounded-lg">
                                <BarChart3 className="w-5 h-5 text-[#0059CF]" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Total Entries</p>
                                <p className="text-xl font-bold text-gray-900">{stats.total_entries}</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-100 rounded-lg">
                                <Check className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Active</p>
                                <p className="text-xl font-bold text-gray-900">{stats.active_entries}</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gray-100 rounded-lg">
                                <X className="w-5 h-5 text-gray-600" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Inactive</p>
                                <p className="text-xl font-bold text-gray-900">{stats.inactive_entries}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Create Form */}
            {viewMode === "create" && (
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Bot className="w-5 h-5 text-[#0059CF]" />
                        Add Knowledge Entry
                    </h2>
                    <form onSubmit={handleCreateEntry} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Keywords (comma-separated)
                            </label>
                            <input
                                type="text"
                                value={formData.keywords}
                                onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                                placeholder="fee, price, cost"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                required
                            />
                            <p className="mt-1 text-xs text-gray-500">Enter keywords that will trigger this response</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                English Response
                            </label>
                            <textarea
                                value={formData.english_response}
                                onChange={(e) => setFormData({ ...formData, english_response: e.target.value })}
                                placeholder="Enter the response in English..."
                                rows={4}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Marathi Response (Optional)
                            </label>
                            <textarea
                                value={formData.marathi_response}
                                onChange={(e) => setFormData({ ...formData, marathi_response: e.target.value })}
                                placeholder="Enter the response in Marathi..."
                                rows={4}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="is_active"
                                checked={formData.is_active}
                                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                                className="w-4 h-4 text-[#0059CF] border-gray-300 rounded focus:ring-blue-500"
                            />
                            <label htmlFor="is_active" className="text-sm text-gray-700">
                                Active (enable this entry for chatbot responses)
                            </label>
                        </div>

                        {formError && (
                            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                                {formError}
                            </div>
                        )}

                        <div className="flex gap-2">
                            <button
                                type="submit"
                                disabled={formLoading}
                                className="flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg hover:bg-[#004ab3] disabled:opacity-50"
                            >
                                {formLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                                Create Entry
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode("list")}
                                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* List View */}
            {viewMode === "list" && (
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-[#0059CF]" />
                        </div>
                    ) : entries.length === 0 ? (
                        <div className="text-center py-12">
                            <Bot className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No knowledge entries yet</h3>
                            <p className="text-gray-500 mb-4">Add your first FAQ entry to train your chatbot</p>
                            <button
                                onClick={() => setViewMode("create")}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg hover:bg-[#004ab3]"
                            >
                                <Plus size={18} />
                                Add Entry
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Keywords
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Response Preview
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {entries.map((entry) => (
                                            <tr key={entry.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex flex-wrap gap-1">
                                                        {entry.keywords.slice(0, 3).map((keyword, i) => (
                                                            <span key={i} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#0059CF]/15 text-blue-800">
                                                                {keyword}
                                                            </span>
                                                        ))}
                                                        {entry.keywords.length > 3 && (
                                                            <span className="text-xs text-gray-500">+{entry.keywords.length - 3} more</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="text-sm text-gray-900 truncate max-w-xs">
                                                        {entry.english_response.substring(0, 80)}...
                                                    </p>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {getStatusBadge(entry.is_active)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => { setSelectedEntry(entry); setViewModalOpen(true); }}
                                                            className="p-1.5 text-gray-500 hover:text-[#0059CF] hover:bg-[#0059CF]/10 rounded-lg transition-colors"
                                                            title="View"
                                                        >
                                                            <Eye size={16} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleEditEntry(entry)}
                                                            className="p-1.5 text-gray-500 hover:text-[#0059CF] hover:bg-[#0059CF]/10 rounded-lg transition-colors"
                                                            title="Edit"
                                                        >
                                                            <Edit size={16} />
                                                        </button>
                                                        <button
                                                            onClick={() => openDeleteConfirm(entry)}
                                                            disabled={actionLoading === entry.id}
                                                            className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                                            title="Delete"
                                                        >
                                                            {actionLoading === entry.id ? (
                                                                <Loader2 size={16} className="animate-spin" />
                                                            ) : (
                                                                <Trash2 size={16} />
                                                            )}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-between px-6 py-3 border-t border-gray-200">
                                    <p className="text-sm text-gray-700">
                                        Showing {startItem} to {endItem} of {totalCount} entries
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => fetchEntries(currentPage - 1)}
                                            disabled={currentPage === 1}
                                            className="p-2 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <ChevronLeft size={20} />
                                        </button>
                                        <span className="text-sm text-gray-700">
                                            Page {currentPage} of {totalPages}
                                        </span>
                                        <button
                                            onClick={() => fetchEntries(currentPage + 1)}
                                            disabled={currentPage === totalPages}
                                            className="p-2 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <ChevronRight size={20} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {/* Delete Confirm Dialog */}
            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                title="Delete Knowledge Entry"
                message={`Are you sure you want to delete the entry with keywords "${confirmDialog.entryKeywords}"? This action cannot be undone.`}
                confirmText="Delete"
                cancelText="Cancel"
                onConfirm={handleDeleteConfirm}
                onClose={() => setConfirmDialog({ isOpen: false, entryId: "", entryKeywords: "" })}
                variant="danger"
            />

            {/* Edit Modal */}
            {editModalOpen && selectedEntry && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <Edit className="w-5 h-5 text-[#0059CF]" />
                                Edit Knowledge Entry
                            </h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Keywords (comma-separated)
                                    </label>
                                    <input
                                        type="text"
                                        value={editData.keywords}
                                        onChange={(e) => setEditData({ ...editData, keywords: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        English Response
                                    </label>
                                    <textarea
                                        value={editData.english_response}
                                        onChange={(e) => setEditData({ ...editData, english_response: e.target.value })}
                                        rows={4}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Marathi Response
                                    </label>
                                    <textarea
                                        value={editData.marathi_response}
                                        onChange={(e) => setEditData({ ...editData, marathi_response: e.target.value })}
                                        rows={4}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="edit_is_active"
                                        checked={editData.is_active}
                                        onChange={(e) => setEditData({ ...editData, is_active: e.target.checked })}
                                        className="w-4 h-4 text-[#0059CF] border-gray-300 rounded focus:ring-blue-500"
                                    />
                                    <label htmlFor="edit_is_active" className="text-sm text-gray-700">
                                        Active
                                    </label>
                                </div>

                                <div className="flex gap-2 pt-4">
                                    <button
                                        onClick={handleUpdateEntry}
                                        disabled={editLoading}
                                        className="flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg hover:bg-[#004ab3] disabled:opacity-50"
                                    >
                                        {editLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                                        Save Changes
                                    </button>
                                    <button
                                        onClick={() => { setEditModalOpen(false); setSelectedEntry(null); }}
                                        className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* View Modal */}
            {viewModalOpen && selectedEntry && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                                <Eye className="w-5 h-5 text-[#0059CF]" />
                                Knowledge Entry Details
                            </h2>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-500 mb-1">
                                        Keywords
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedEntry.keywords.map((keyword, i) => (
                                            <span key={i} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-[#0059CF]/15 text-blue-800">
                                                {keyword}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-500 mb-1">
                                        English Response
                                    </label>
                                    <div className="p-4 bg-gray-50 rounded-lg text-gray-900 whitespace-pre-wrap">
                                        {selectedEntry.english_response}
                                    </div>
                                </div>

                                {selectedEntry.marathi_response && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-500 mb-1">
                                            Marathi Response
                                        </label>
                                        <div className="p-4 bg-gray-50 rounded-lg text-gray-900 whitespace-pre-wrap">
                                            {selectedEntry.marathi_response}
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-500 mb-1">
                                            Status
                                        </label>
                                        <div>{getStatusBadge(selectedEntry.is_active)}</div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-500 mb-1">
                                            Last Updated
                                        </label>
                                        <div className="text-sm text-gray-900">
                                            {new Date(selectedEntry.updated_at).toLocaleString()}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-end pt-4 border-t border-gray-100">
                                    <button
                                        onClick={() => { setViewModalOpen(false); setSelectedEntry(null); }}
                                        className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
