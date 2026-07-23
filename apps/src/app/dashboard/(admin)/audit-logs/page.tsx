"use client";

import { useState, useEffect, useCallback } from "react";

import { auditLogsService } from "@/services/dashboard";
import { agenciesService } from "@/services/agencies";
import { clientsService } from "@/services/clients";
import { AuditLog, Agency, Tenant } from "@/types";
import { useAuth } from "@/context/auth";
import { useRouter } from "next/navigation";
import { logger } from "@/lib/utils/logger";
import { Loader2 } from "lucide-react";

// Solid color palette - Landing page theme
const SOLID_COLORS = {
    blue: '#0059CF',
    indigo: '#6366F1',
    purple: '#8B5CF6',
    emerald: '#10B981',
    amber: '#F59E0B',
    red: '#EF4444',
    slate: '#64748B',
    sky: '#0059CF',
    violet: '#8B5CF6',
};

// Action categories with solid colors only
const ACTION_CATEGORIES: Record<string, {
    color: string;
    bgColor: string;
    solidColor: string;
    label: string;
    category: string;
}> = {
    // Authentication
    'login': { color: 'text-emerald-600', bgColor: 'bg-emerald-100', solidColor: SOLID_COLORS.emerald, label: 'Login', category: 'Auth' },
    'auth.login': { color: 'text-emerald-600', bgColor: 'bg-emerald-100', solidColor: SOLID_COLORS.emerald, label: 'Login', category: 'Auth' },
    'auth.login_success': { color: 'text-emerald-600', bgColor: 'bg-emerald-100', solidColor: SOLID_COLORS.emerald, label: 'Login Success', category: 'Auth' },
    'auth.login_failed': { color: 'text-red-600', bgColor: 'bg-red-100', solidColor: SOLID_COLORS.red, label: 'Login Failed', category: 'Auth' },
    'logout': { color: 'text-slate-600', bgColor: 'bg-slate-100', solidColor: SOLID_COLORS.slate, label: 'Logout', category: 'Auth' },
    'password_change': { color: 'text-violet-600', bgColor: 'bg-violet-100', solidColor: SOLID_COLORS.violet, label: 'Password Changed', category: 'Auth' },
    'password_reset': { color: 'text-amber-600', bgColor: 'bg-amber-100', solidColor: SOLID_COLORS.amber, label: 'Password Reset', category: 'Auth' },

    // User actions
    'user.created': { color: 'text-indigo-600', bgColor: 'bg-indigo-100', solidColor: SOLID_COLORS.indigo, label: 'User Created', category: 'User' },
    'user.updated': { color: 'text-sky-600', bgColor: 'bg-sky-100', solidColor: SOLID_COLORS.sky, label: 'User Updated', category: 'User' },
    'user.deleted': { color: 'text-red-600', bgColor: 'bg-red-100', solidColor: SOLID_COLORS.red, label: 'User Deleted', category: 'User' },
    'user_created': { color: 'text-indigo-600', bgColor: 'bg-indigo-100', solidColor: SOLID_COLORS.indigo, label: 'User Created', category: 'User' },
    'user_updated': { color: 'text-sky-600', bgColor: 'bg-sky-100', solidColor: SOLID_COLORS.sky, label: 'User Updated', category: 'User' },
    'user_deleted': { color: 'text-red-600', bgColor: 'bg-red-100', solidColor: SOLID_COLORS.red, label: 'User Deleted', category: 'User' },

    // Agency actions
    'agency.created': { color: 'text-indigo-600', bgColor: 'bg-indigo-100', solidColor: SOLID_COLORS.indigo, label: 'Agency Created', category: 'Agency' },
    'agency.updated': { color: 'text-sky-600', bgColor: 'bg-sky-100', solidColor: SOLID_COLORS.sky, label: 'Agency Updated', category: 'Agency' },
    'agency.suspended': { color: 'text-amber-600', bgColor: 'bg-amber-100', solidColor: SOLID_COLORS.amber, label: 'Agency Suspended', category: 'Agency' },
    'agency.activated': { color: 'text-emerald-600', bgColor: 'bg-emerald-100', solidColor: SOLID_COLORS.emerald, label: 'Agency Activated', category: 'Agency' },
    'agency.deleted': { color: 'text-red-600', bgColor: 'bg-red-100', solidColor: SOLID_COLORS.red, label: 'Agency Deleted', category: 'Agency' },
    'agency_created': { color: 'text-indigo-600', bgColor: 'bg-indigo-100', solidColor: SOLID_COLORS.indigo, label: 'Agency Created', category: 'Agency' },

    // Client/Tenant actions
    'client.created': { color: 'text-indigo-600', bgColor: 'bg-indigo-100', solidColor: SOLID_COLORS.indigo, label: 'Client Created', category: 'Client' },
    'tenant.created': { color: 'text-indigo-600', bgColor: 'bg-indigo-100', solidColor: SOLID_COLORS.indigo, label: 'Tenant Created', category: 'Client' },
    'client.updated': { color: 'text-sky-600', bgColor: 'bg-sky-100', solidColor: SOLID_COLORS.sky, label: 'Client Updated', category: 'Client' },
    'client.suspended': { color: 'text-amber-600', bgColor: 'bg-amber-100', solidColor: SOLID_COLORS.amber, label: 'Client Suspended', category: 'Client' },
    'client.activated': { color: 'text-emerald-600', bgColor: 'bg-emerald-100', solidColor: SOLID_COLORS.emerald, label: 'Client Activated', category: 'Client' },

    // Config actions
    'config.created': { color: 'text-indigo-600', bgColor: 'bg-indigo-100', solidColor: SOLID_COLORS.indigo, label: 'Config Created', category: 'Config' },
    'config.updated': { color: 'text-sky-600', bgColor: 'bg-sky-100', solidColor: SOLID_COLORS.sky, label: 'Config Updated', category: 'Config' },
    'api_key_rotated': { color: 'text-violet-600', bgColor: 'bg-violet-100', solidColor: SOLID_COLORS.violet, label: 'API Key Rotated', category: 'Config' },

    // Message/Campaign actions
    'message.sent': { color: 'text-[#0059CF]', bgColor: 'bg-[#0059CF]/15', solidColor: SOLID_COLORS.blue, label: 'Message Sent', category: 'Message' },
    'campaign.created': { color: 'text-indigo-600', bgColor: 'bg-indigo-100', solidColor: SOLID_COLORS.indigo, label: 'Campaign Created', category: 'Campaign' },
    'campaign.started': { color: 'text-emerald-600', bgColor: 'bg-emerald-100', solidColor: SOLID_COLORS.emerald, label: 'Campaign Started', category: 'Campaign' },

    // Default
    'default': { color: 'text-slate-600', bgColor: 'bg-slate-100', solidColor: SOLID_COLORS.slate, label: 'Action', category: 'System' },
};

const ACTION_FILTERS = [
    { value: '', label: 'All Actions' },
    { value: 'auth.login_success', label: 'Login Success' },
    { value: 'agency.created', label: 'Agency Created' },
    { value: 'client.created', label: 'Client Created' },
    { value: 'user.created', label: 'User Created' },
];

const LIMIT_OPTIONS = [
    { value: 25, label: '25' },
    { value: 50, label: '50' },
    { value: 100, label: '100' },
    { value: 200, label: '200' },
];

export default function AuditLogsPage() {
    const { isSuperAdmin } = useAuth();
    const router = useRouter();
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [agencies, setAgencies] = useState<Agency[]>([]);
    const [tenants, setTenants] = useState<Tenant[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [filters, setFilters] = useState({
        agency_id: '',
        tenant_id: '',
        action: '',
        limit: 50,
    });
    const [showFilters, setShowFilters] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    useEffect(() => {
        if (!isSuperAdmin) {
            router.push("/dashboard");
        }
    }, [isSuperAdmin, router]);

    const fetchLogs = useCallback(async (showRefresh = false) => {
        if (showRefresh) setRefreshing(true);
        else setLoading(true);

        try {
            const data = await auditLogsService.getLogs({
                agency_id: filters.agency_id || undefined,
                tenant_id: filters.tenant_id || undefined,
                action: filters.action || undefined,
                limit: filters.limit,
            });
            const results = Array.isArray(data) ? data : (data as any).results || [];
            setLogs(results);
        } catch (error) {
            logger.error("Failed to fetch audit logs", error);
            setLogs([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [filters]);

    useEffect(() => {
        if (isSuperAdmin) {
            fetchLogs();
            agenciesService.getAgencies()
                .then(data => setAgencies(data.results || []))
                .catch(err => logger.error("Failed to fetch agencies", err));
            clientsService.getClients()
                .then(data => setTenants(data.results || []))
                .catch(err => logger.error("Failed to fetch clients", err));
        }
    }, [fetchLogs, isSuperAdmin]);

    const handleRefresh = () => fetchLogs(true);

    const clearFilters = () => {
        setFilters({ agency_id: '', tenant_id: '', action: '', limit: 50 });
        setSearchQuery('');
        setCurrentPage(1);
    };

    const getActionInfo = (action: string) => {
        if (!action) return ACTION_CATEGORIES['default'];
        const normalized = action.toLowerCase().replace(/ /g, '_');
        return ACTION_CATEGORIES[normalized] || ACTION_CATEGORIES['default'];
    };

    const parseDate = (dateValue: string | number | undefined): Date | null => {
        if (!dateValue) return null;
        let date = new Date(dateValue);
        if (!isNaN(date.getTime())) return date;
        if (typeof dateValue === 'number' || /^\d+$/.test(String(dateValue))) {
            const timestamp = Number(dateValue);
            if (timestamp < 100000000000) {
                date = new Date(timestamp * 1000);
            } else {
                date = new Date(timestamp);
            }
            if (!isNaN(date.getTime())) return date;
        }
        return null;
    };

    const formatTimeAgo = (dateValue: string | number | undefined): string => {
        const date = parseDate(dateValue);
        if (!date) return 'Unknown';
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffSecs = Math.floor(diffMs / 1000);
        const diffMins = Math.floor(diffSecs / 60);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffSecs < 0) return 'Just now';
        if (diffSecs < 60) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const formatDateTime = (dateValue: string | number | undefined): string => {
        const date = parseDate(dateValue);
        if (!date) return 'Unknown';
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const formatTime = (dateValue: string | number | undefined): string => {
        const date = parseDate(dateValue);
        if (!date) return '--:--';
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    const getLogTimestamp = (log: AuditLog): string | number | undefined => {
        return log.created_at || (log as any).timestamp || (log as any).time || (log as any).date;
    };

    const filteredLogs = logs.filter(log => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
            log.action?.toLowerCase().includes(query) ||
            log.user_id?.toLowerCase().includes(query) ||
            log.target_type?.toLowerCase().includes(query) ||
            log.target_id?.toLowerCase().includes(query) ||
            JSON.stringify(log.details || {}).toLowerCase().includes(query)
        );
    });

    // Pagination calculations
    const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

    const hasActiveFilters = filters.agency_id || filters.tenant_id || filters.action || searchQuery;

    if (!isSuperAdmin) return null;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">Audit Logs</h1>
                    <p className="text-[#475569] mt-1 text-sm">Monitor platform activities and security events</p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="px-4 py-2 bg-white border border-[#E5E7EB] text-[#475569] text-sm font-medium rounded-lg hover:bg-[#F8F8F8] transition-all disabled:opacity-50"
                    >
                        Syncronize
                    </button>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${showFilters ? 'bg-gray-100 text-gray-900 border border-gray-200' : 'bg-[#0059CF] text-white hover:bg-[#004ab3]'
                            }`}
                    >
                        Filters
                        {hasActiveFilters && (
                            <span className="ml-2 w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block"></span>
                        )}
                    </button>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-blue-100 transition-colors group">
                    <div>
                        <p className="text-2xl font-bold text-gray-900">{filteredLogs.length}</p>
                        <p className="text-gray-400 text-[12px] font-bold uppercase tracking-wider mt-0.5">Total Events</p>
                    </div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-emerald-100 transition-colors group">
                    <div>
                        <p className="text-2xl font-bold text-gray-900">{logs.filter(l => l.action?.toLowerCase().includes('login')).length}</p>
                        <p className="text-gray-400 text-[12px] font-bold uppercase tracking-wider mt-0.5">Successful Logins</p>
                    </div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-amber-100 transition-colors group">
                    <div>
                        <p className="text-2xl font-bold text-gray-900">{logs.filter(l => l.action?.toLowerCase().includes('created')).length}</p>
                        <p className="text-gray-400 text-[12px] font-bold uppercase tracking-wider mt-0.5">New Entities</p>
                    </div>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-rose-100 transition-colors group">
                    <div>
                        <p className="text-2xl font-bold text-gray-900">{logs.filter(l => l.action?.toLowerCase().includes('delete') || l.action?.toLowerCase().includes('failed')).length}</p>
                        <p className="text-gray-400 text-[12px] font-bold uppercase tracking-wider mt-0.5">Critical Alerts</p>
                    </div>
                </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="bg-white rounded-2xl border border-gray-100 p-6 animate-in fade-in slide-in-from-top-4 duration-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
                        <div className="lg:col-span-2">
                            <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Search Events</label>
                            <input
                                type="text"
                                placeholder="Search by action, user, or details..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-gray-700"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Filter Action</label>
                            <select
                                value={filters.action}
                                onChange={(e) => setFilters({ ...filters, action: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-gray-700 appearance-none"
                            >
                                {ACTION_FILTERS.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Agency</label>
                            <select
                                value={filters.agency_id}
                                onChange={(e) => setFilters({ ...filters, agency_id: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-gray-700 appearance-none"
                            >
                                <option value="">Global (All Agencies)</option>
                                {agencies.map(agency => (
                                    <option key={agency.id} value={agency.id}>{agency.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Tenant</label>
                            <select
                                value={filters.tenant_id}
                                onChange={(e) => setFilters({ ...filters, tenant_id: e.target.value })}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-gray-700 appearance-none"
                            >
                                <option value="">Global (All Tenants)</option>
                                {tenants.map(tenant => (
                                    <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex items-center justify-between mt-6 pt-5 border-t border-gray-100">
                        <div className="flex items-center gap-3">
                            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Logs per page:</span>
                            <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-100">
                                {LIMIT_OPTIONS.map(opt => (
                                    <button
                                        key={opt.value}
                                        onClick={() => setFilters({ ...filters, limit: opt.value })}
                                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${filters.limit === opt.value
                                            ? 'bg-white text-[#0059CF] ring-1 ring-black/5'
                                            : 'text-gray-400 hover:text-gray-600'
                                            }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {hasActiveFilters && (
                            <button
                                onClick={clearFilters}
                                className="flex items-center gap-2 px-4 py-2 text-rose-500 hover:bg-rose-50 rounded-xl text-sm font-bold transition-colors"
                            >
                                Reset Filters
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Audit Logs List */}
            {loading ? (
                <div className="bg-white rounded-xl border border-gray-100 p-12 flex flex-col items-center justify-center min-h-[400px]">
                    <Loader2 className="animate-spin text-[#0059CF] mb-4" size={40} />
                    <p className="text-gray-500 text-sm font-medium">Retrieving audit trails...</p>
                </div>
            ) : filteredLogs.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No audit logs found</h3>
                    <p className="text-gray-400 text-sm mb-6 max-w-sm mx-auto">
                        {hasActiveFilters ? "Try adjusting your filters or search query to find the logs you're looking for." : "Platform activities will appear here in real-time as they happen."}
                    </p>
                    {hasActiveFilters && (
                        <button onClick={clearFilters} className="px-6 py-2.5 bg-[#0059CF] text-white text-sm font-medium rounded-xl hover:bg-[#004ab3] transition-colors">
                            Clear All Filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                    {/* List Header */}
                    <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-gray-50/50 border-b border-gray-100">
                        <div className="col-span-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Action / Event</div>
                        <div className="col-span-2 text-xs font-medium text-gray-500 uppercase tracking-wider">Category</div>
                        <div className="col-span-2 text-xs font-medium text-gray-500 uppercase tracking-wider">Impacted Target</div>
                        <div className="col-span-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Initiator ID</div>
                        <div className="col-span-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Occurred</div>
                    </div>

                    {/* List Items */}
                    <div className="divide-y divide-gray-50 bg-white">
                        {paginatedLogs.map((log, index) => {
                            const actionInfo = getActionInfo(log.action);
                            const timestamp = getLogTimestamp(log);

                            return (
                                <div
                                    key={log.id || index}
                                    onClick={() => { setSelectedLog(log); setDetailModalOpen(true); }}
                                    className="grid grid-cols-12 gap-4 px-6 py-4 hover:bg-gray-50/80 transition-all cursor-pointer group items-center"
                                >
                                    {/* Action */}
                                    <div className="col-span-3">
                                        <p className="text-sm font-medium text-gray-900 group-hover:text-[#0059CF] transition-colors truncate">
                                            {actionInfo.label}
                                        </p>
                                        <p className="text-xs text-gray-400 font-mono font-normal truncate opacity-70">
                                            {log.action}
                                        </p>
                                    </div>

                                    {/* Category */}
                                    <div className="col-span-2">
                                        <span
                                            className="px-2.5 py-1 rounded-lg text-[11px] font-medium uppercase tracking-wider"
                                            style={{
                                                backgroundColor: actionInfo.solidColor + '15',
                                                color: actionInfo.solidColor
                                            }}
                                        >
                                            {actionInfo.category}
                                        </span>
                                    </div>

                                    {/* Target */}
                                    <div className="col-span-2">
                                        <span className="text-sm font-normal text-gray-600 truncate block">
                                            {log.target_type || '—'}
                                        </span>
                                    </div>

                                    {/* User ID */}
                                    <div className="col-span-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-gray-300"></div>
                                            <span className="text-xs text-gray-500 font-mono font-medium truncate">
                                                {log.user_id ? log.user_id.slice(0, 24) + (log.user_id.length > 24 ? '...' : '') : 'System'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Time */}
                                    <div className="col-span-2 flex items-center justify-end text-right">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium text-gray-700">
                                                {formatTimeAgo(timestamp)}
                                            </span>
                                            <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                                                {formatTime(timestamp)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination Footer */}
                    {filteredLogs.length > ITEMS_PER_PAGE && (
                        <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                            <p className="text-xs text-gray-400">
                                Showing <span className="font-medium text-gray-600">{startIndex + 1}</span> - <span className="font-medium text-gray-600">{Math.min(endIndex, filteredLogs.length)}</span> of <span className="font-medium text-gray-600">{filteredLogs.length}</span> entries
                            </p>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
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
                                            onClick={() => setCurrentPage(pageNum)}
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
                                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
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

            {/* Detail Modal */}
            {detailModalOpen && selectedLog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" onClick={() => { setDetailModalOpen(false); setSelectedLog(null); }} />
                    <div className="relative bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden border border-gray-100 shadow-2xl">
                        <div className="p-5 border-b border-gray-100 flex items-center justify-between" style={{ borderLeft: `4px solid ${getActionInfo(selectedLog.action).solidColor}` }}>
                            <div>
                                <h2 className="text-base font-semibold text-gray-800">{getActionInfo(selectedLog.action).label}</h2>
                                <p className="text-xs text-gray-400 font-mono">{selectedLog.action}</p>
                            </div>
                            <button
                                onClick={() => { setDetailModalOpen(false); setSelectedLog(null); }}
                                className="p-1.5 hover:bg-gray-50 rounded-lg transition-colors text-gray-400"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-5 space-y-5 overflow-y-auto max-h-[calc(90vh-120px)]">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-gray-50/50 border border-gray-100 rounded-lg p-3">
                                    <p className="text-xs text-gray-400 mb-0.5 font-medium">Timestamp</p>
                                    <p className="text-sm font-medium text-gray-700">{formatDateTime(getLogTimestamp(selectedLog))}</p>
                                </div>
                                <div className="bg-gray-50/50 border border-gray-100 rounded-lg p-3">
                                    <p className="text-xs text-gray-400 mb-0.5 font-medium">Category</p>
                                    <p className="text-sm font-medium text-gray-700">{getActionInfo(selectedLog.action).category}</p>
                                </div>
                                <div className="bg-gray-50/50 border border-gray-100 rounded-lg p-3">
                                    <p className="text-xs text-gray-400 mb-0.5 font-medium">User ID</p>
                                    <p className="font-mono text-xs text-gray-700 break-all">{selectedLog.user_id || 'N/A'}</p>
                                </div>
                                <div className="bg-gray-50/50 border border-gray-100 rounded-lg p-3">
                                    <p className="text-xs text-gray-400 mb-0.5 font-medium">Log ID</p>
                                    <p className="font-mono text-xs text-gray-700 break-all">{selectedLog.id}</p>
                                </div>
                                {selectedLog.target_type && (
                                    <div className="bg-gray-50/50 border border-gray-100 rounded-lg p-3">
                                        <p className="text-xs text-gray-400 mb-0.5 font-medium">Target Type</p>
                                        <p className="text-sm font-medium text-gray-700">{selectedLog.target_type}</p>
                                    </div>
                                )}
                                {selectedLog.target_id && (
                                    <div className="bg-gray-50/50 border border-gray-100 rounded-lg p-3">
                                        <p className="text-xs text-gray-400 mb-0.5 font-medium">Target ID</p>
                                        <p className="font-mono text-xs text-gray-700 break-all">{selectedLog.target_id}</p>
                                    </div>
                                )}
                            </div>

                            {selectedLog.details && Object.keys(selectedLog.details).length > 0 && (
                                <div>
                                    <h3 className="text-xs font-medium text-gray-500 mb-2">Additional Details</h3>
                                    <div className="bg-gray-800 rounded-lg p-4 overflow-x-auto">
                                        <pre className="text-xs text-emerald-400 font-mono whitespace-pre-wrap">
                                            {JSON.stringify(selectedLog.details, null, 2)}
                                        </pre>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
