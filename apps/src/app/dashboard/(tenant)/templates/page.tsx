"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Loader2, FileText, X, Globe, CheckCircle2, Clock, AlertTriangle, XCircle, RefreshCw, ChevronLeft, ChevronRight, Image, Video, Type, Eye, List, Plus } from "lucide-react";
import { templatesService, CachedTemplate, TemplateLibraryResponse, WhatsAppBusinessProfile } from "@/services/templates";
import CreateTemplateView from "@/components/templates/CreateTemplateView";
import PhoneMockup from "@/components/templates/PhoneMockup";
import { useAuth } from "@/context/auth";
import { useRouter } from "next/navigation";
import { logger } from "@/lib/utils/logger";

const STATUS_CONFIG: Record<string, { icon: any; color: string; bg: string; dot: string }> = {
    'APPROVED': { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50 border-green-200', dot: 'bg-green-500' },
    'PENDING': { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200', dot: 'bg-amber-500' },
    'REJECTED': { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50 border-red-200', dot: 'bg-red-500' },
    'PAUSED': { icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200', dot: 'bg-orange-500' },
    'DISABLED': { icon: XCircle, color: 'text-gray-500', bg: 'bg-gray-100 border-gray-200', dot: 'bg-gray-400' },
};

const CATEGORY_COLORS: Record<string, string> = {
    'MARKETING': 'bg-pink-100 text-pink-600',
    'UTILITY': 'bg-blue-100 text-blue-600',
    'AUTHENTICATION': 'bg-green-100 text-green-600',
};

// Default values for numbered variables
const NUMBERED_VARIABLE_DEFAULTS: Record<string, string> = {
    '1': 'John',
    '2': 'valued customer',
    '3': 'your order #1234',
    '4': '25 Feb 2026',
    '5': '₹5,000',
    '6': '10:00 AM',
    '7': 'Thank you',
    '8': 'our team',
};

// Default values for named variables
const NAMED_VARIABLE_DEFAULTS: Record<string, string> = {
    'name': 'John Doe',
    'first_name': 'John',
    'last_name': 'Doe',
    'email': 'john@example.com',
    'phone': '+91 98765 43210',
    'company': 'Curlshell Pvt Ltd',
    'organization': 'Curlshell Pvt Ltd',
    'school': 'Springfield Academy',
    'college': 'MIT University',
    'address': '123 Main Street, Mumbai',
    'city': 'Mumbai',
    'date': new Date().toLocaleDateString('en-IN'),
    'time': new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    'amount': '₹5,000',
    'order_id': '#ORD-1234',
    'product': 'Premium Plan',
    'url': 'https://curlshell.com',
    'link': 'https://curlshell.com',
};

function replaceVariablesWithDefaults(text: string, user: any): { replaced: string; hasVars: boolean } {
    let hasVars = false;
    const replaced = text.replace(/\{\{([^}]+)\}\}/g, (match, varName: string) => {
        hasVars = true;
        const trimmed = varName.trim();

        // Check if it's a numbered variable like {{1}}, {{2}}
        if (/^\d+$/.test(trimmed)) {
            // For {{1}}, use user's name if available
            if (trimmed === '1' && user?.first_name) return user.first_name;
            return NUMBERED_VARIABLE_DEFAULTS[trimmed] || `Value ${trimmed}`;
        }

        // Named variables - try user data first
        const lower = trimmed.toLowerCase();
        if ((lower === 'name' || lower === 'full_name') && user?.full_name) return user.full_name;
        if (lower === 'first_name' && user?.first_name) return user.first_name;
        if (lower === 'last_name' && user?.last_name) return user.last_name;
        if (lower === 'email' && user?.email) return user.email;
        if (lower === 'phone' && user?.phone) return user.phone;
        if ((lower === 'company' || lower === 'organization') && (user?.tenant_name || user?.agency_name)) {
            return user.tenant_name || user.agency_name;
        }

        // Fall back to defaults
        if (NAMED_VARIABLE_DEFAULTS[lower]) return NAMED_VARIABLE_DEFAULTS[lower];

        // Generic fallback: capitalize the variable name
        return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).replace(/_/g, ' ');
    });
    return { replaced, hasVars };
}

function TemplateText({ text, user, className }: { text: string; user: any; className?: string }) {
    const { replaced, hasVars } = replaceVariablesWithDefaults(text, user);
    if (!hasVars) return <span className={className}>{text}</span>;

    // Build segments with highlighted variables for original view
    const originalSegments: React.ReactNode[] = [];
    let lastIndex = 0;
    const regex = /\{\{([^}]+)\}\}/g;
    let m;
    while ((m = regex.exec(text)) !== null) {
        if (m.index > lastIndex) originalSegments.push(text.slice(lastIndex, m.index));
        originalSegments.push(
            <span key={m.index} className="bg-[#E1F5FE] text-[#0288D1] rounded px-0.5 font-medium text-[13px]">
                {`{{${m[1]}}}`}
            </span>
        );
        lastIndex = m.index + m[0].length;
    }
    if (lastIndex < text.length) originalSegments.push(text.slice(lastIndex));

    return (
        <span className={`group/var relative cursor-default ${className || ''}`}>
            <span className="group-hover/var:hidden">{replaced}</span>
            <span className="hidden group-hover/var:inline">{originalSegments}</span>
        </span>
    );
}

export default function TemplatesPage() {
    const { user, isSuperAdmin, isTenantAdmin, isTenantUser } = useAuth();
    const router = useRouter();
    const isTenantMember = isTenantAdmin || isTenantUser;

    const [templates, setTemplates] = useState<CachedTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [syncing, setSyncing] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [selectedTemplate, setSelectedTemplate] = useState<CachedTemplate | null>(null);
    const [isTyping, setIsTyping] = useState(false);
    const [carouselCardIndex, setCarouselCardIndex] = useState(0);
    const carouselRef = useRef<HTMLDivElement>(null);
    const [businessProfile, setBusinessProfile] = useState<WhatsAppBusinessProfile | null>(null);
    const [view, setView] = useState<'list' | 'create'>('list');

    const handleViewTemplate = (t: CachedTemplate) => {
        setSelectedTemplate(t);
        setIsTyping(true);
        setCarouselCardIndex(0);
        setTimeout(() => {
            setIsTyping(false);
        }, 1500);
    };

    // Fetch WhatsApp Business Profile on mount
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await templatesService.getBusinessProfile();
                if (res.success && res.profile) {
                    setBusinessProfile(res.profile);
                }
            } catch (err) {
                // Silently fail - profile picture is non-critical
            }
        };
        fetchProfile();
    }, []);

    useEffect(() => {
        if (!isSuperAdmin && !isTenantMember) {
            router.push("/dashboard");
        }
    }, [isSuperAdmin, isTenantMember, router]);

    const fetchTemplates = useCallback(async (pageNum: number = 1) => {
        setLoading(true);
        setError("");
        try {
            const result: TemplateLibraryResponse = await templatesService.getTemplateLibrary({
                page: pageNum,
                page_size: 20,
            });
            setTemplates(result.templates);
            setPage(result.pagination.page);
            setTotalPages(result.pagination.total_pages);
            setTotalCount(result.pagination.total);
            if (result.sync_error) {
                setError(result.sync_error);
            }
        } catch (err: any) {
            const msg = err.response?.data?.error || err.message || 'Failed to fetch templates';
            setError(msg);
            logger.error("Template library fetch error", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTemplates(1);
    }, [fetchTemplates]);

    const handleSync = async () => {
        setSyncing(true);
        setError("");
        try {
            const result = await templatesService.syncTemplateLibrary();
            if (result.success) {
                await fetchTemplates(1);
            } else {
                setError(result.error || 'Sync failed');
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Sync failed');
        } finally {
            setSyncing(false);
        }
    };

    if (!isSuperAdmin && !isTenantMember) return null;

    return (
        <div className="flex flex-col gap-5 min-h-full">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold text-[#0F172A] flex items-center gap-3 font-heading">
                        <div className="w-9 h-9 bg-[#0059CF]/10 rounded-xl flex items-center justify-center border border-[#0059CF]/20">
                            <FileText size={16} className="text-[#0059CF]" />
                        </div>
                        Templates
                    </h1>
                    <p className="text-[#475569] text-sm mt-1">Manage WhatsApp message templates</p>
                </div>
                <div className="flex items-center gap-2">
                    {view === 'create' ? (
                        <button
                            onClick={() => setView('list')}
                            className="flex items-center gap-2 px-3 py-2 bg-white text-[#0F172A] rounded-xl text-sm font-medium border border-gray-200 hover:bg-gray-50 transition"
                        >
                            <ChevronLeft size={16} /> Back to Templates
                        </button>
                    ) : (
                        <>
                            <button
                                className="flex items-center gap-2 px-3 py-2 bg-white text-[#0F172A] rounded-xl text-sm font-medium border border-gray-200 hover:bg-gray-50 transition"
                            >
                                <List size={16} /> All Templates
                            </button>
                            <button
                                onClick={() => setView('create')}
                                className="flex items-center gap-2 px-3 py-2 bg-[#0059CF] text-white rounded-xl text-sm font-medium hover:bg-[#004ab3] transition shadow-sm"
                            >
                                <Plus size={16} /> Create Template
                            </button>
                        </>
                    )}
                </div>
            </div>

            {view === 'create' ? (
                <CreateTemplateView
                    onCancel={() => setView('list')}
                    onCreated={() => {
                        setView('list');
                        fetchTemplates(1);
                    }}
                />
            ) : (
                <>
                    {/* Error */}
                    {error && (
                        <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
                            <AlertTriangle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                                <p className="text-sm font-medium text-red-700">Error</p>
                                <p className="text-sm text-red-600 mt-1">{error}</p>
                            </div>
                            <button onClick={() => setError("")} className="p-1 text-red-400 hover:text-red-600"><X size={16} /></button>
                        </div>
                    )}

                    {/* Table */}
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto flex-1">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-24">
                                <Loader2 className="animate-spin text-[#0059CF] mb-3" size={28} />
                                <p className="text-gray-400 text-sm">Loading templates...</p>
                            </div>
                        ) : templates.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-24">
                                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                                    <FileText size={22} className="text-gray-400" />
                                </div>
                                <p className="text-gray-500 font-medium">No templates found</p>
                                <p className="text-gray-400 text-sm mt-1">Click &quot;Sync Templates&quot; to fetch from your WhatsApp Business Account</p>
                            </div>
                        ) : (
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-100 bg-gray-50/30">
                                        <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Template Name</th>
                                        <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Category</th>
                                        <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Language</th>
                                        <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                                        <th className="text-right px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {templates.map((t) => {
                                        // Category color mappings based on the screenshot (Purple for Marketing)
                                        let categoryBadgeClass = 'bg-gray-100 text-gray-600';
                                        if (t.category === 'MARKETING') categoryBadgeClass = 'bg-purple-100 text-purple-600';
                                        else if (t.category === 'UTILITY') categoryBadgeClass = 'bg-blue-100 text-blue-600';
                                        else if (t.category === 'AUTHENTICATION') categoryBadgeClass = 'bg-emerald-100 text-emerald-600';

                                        // Map language codes to readable names
                                        const langMap: Record<string, string> = {
                                            'en_US': 'English (US)', 'en': 'English', 'en_GB': 'English (UK)',
                                            'hi': 'Hindi', 'es': 'Spanish', 'pt_BR': 'Portuguese (BR)',
                                            'ar': 'Arabic', 'fr': 'French', 'de': 'German', 'it': 'Italian',
                                            'ja': 'Japanese', 'ko': 'Korean', 'zh_CN': 'Chinese (CN)',
                                        };
                                        const langDisplay = langMap[t.language] || t.language;

                                        // Status logic
                                        const statusDisplay = t.status === 'APPROVED'
                                            ? 'Active – Quality pending'
                                            : t.status === 'REJECTED'
                                                ? 'Rejected'
                                                : t.status === 'PENDING'
                                                    ? 'Pending'
                                                    : t.status;

                                        const statusColor = t.status === 'APPROVED'
                                            ? 'bg-green-50/50 text-emerald-700 border-emerald-200'
                                            : t.status === 'REJECTED'
                                                ? 'bg-red-50 text-red-700 border-red-200'
                                                : t.status === 'PENDING'
                                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                    : 'bg-gray-50 text-gray-600 border-gray-200';

                                        // Formatted human-readable name from the raw snake_case name
                                        const friendlyName = t.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

                                        return (
                                            <tr key={t.id} className="border-b border-gray-50 last:border-b-0 hover:bg-gray-50/50 transition-colors">
                                                {/* Template */}
                                                <td className="px-4 py-3">
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-[#0F172A] text-sm">{friendlyName}</p>
                                                        <p className="text-[12px] text-gray-400 font-mono mt-0.5 truncate max-w-[220px]">
                                                            {t.name}
                                                        </p>
                                                    </div>
                                                </td>

                                                {/* Category */}
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex px-2.5 py-1 text-[11px] font-medium rounded-full ${categoryBadgeClass}`}>
                                                        {t.category.charAt(0) + t.category.slice(1).toLowerCase()}
                                                    </span>
                                                </td>

                                                {/* Language & Data */}
                                                <td className="px-4 py-3">
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-[#0F172A] text-[13px]">{langDisplay}</p>
                                                        {t.body_text && (
                                                            <p className="text-[12px] text-gray-400 mt-0.5 truncate max-w-[180px]">{t.body_text}</p>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Status (pill style based on data) */}
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex px-2.5 py-1 text-[11px] font-medium rounded-full border ${statusColor}`}>
                                                        {statusDisplay}
                                                    </span>
                                                </td>

                                                {/* Actions */}
                                                <td className="px-4 py-3 text-right">
                                                    <button
                                                        onClick={() => handleViewTemplate(t)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0059CF] bg-[#0059CF]/5 border border-[#0059CF]/20 rounded-lg hover:bg-[#0059CF]/10 transition"
                                                    >
                                                        <Eye size={14} />
                                                        View
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between bg-gray-50/30">
                                <span className="text-sm text-gray-500">{totalCount} templates</span>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => fetchTemplates(page - 1)}
                                        disabled={page <= 1 || loading}
                                        className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition disabled:opacity-40"
                                    >
                                        <ChevronLeft size={14} /> Prev
                                    </button>
                                    <span className="text-sm text-gray-500 px-2">{page} / {totalPages}</span>
                                    <button
                                        onClick={() => fetchTemplates(page + 1)}
                                        disabled={page >= totalPages || loading}
                                        className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition disabled:opacity-40"
                                    >
                                        Next <ChevronRight size={14} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Detail Slide-Over Panel */}
                    {selectedTemplate && (() => {
                        // Compute metadata for the detail panel
                        const friendlyNameDetail = selectedTemplate.name.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
                        const detailCategoryClass = CATEGORY_COLORS[selectedTemplate.category] || 'bg-gray-100 text-gray-600';
                        const statusCfg = STATUS_CONFIG[selectedTemplate.status];
                        const detailStatusDisplay = selectedTemplate.status === 'APPROVED' ? 'Active' : selectedTemplate.status === 'REJECTED' ? 'Rejected' : selectedTemplate.status === 'PENDING' ? 'Pending' : selectedTemplate.status;
                        const detailStatusColor = statusCfg ? `${statusCfg.bg} ${statusCfg.color}` : 'bg-gray-50 text-gray-600 border-gray-200';
                        const langMap: Record<string, string> = { 'en_US': 'English (US)', 'en': 'English', 'en_GB': 'English (UK)', 'hi': 'Hindi', 'es': 'Spanish', 'pt_BR': 'Portuguese (BR)', 'ar': 'Arabic', 'fr': 'French' };
                        const detailLang = langMap[selectedTemplate.language] || selectedTemplate.language;

                        // Template components
                        const header = selectedTemplate.components?.find((c: any) => c.type === 'HEADER');
                        const body = selectedTemplate.components?.find((c: any) => c.type === 'BODY');
                        const footer = selectedTemplate.components?.find((c: any) => c.type === 'FOOTER');
                        const buttons = selectedTemplate.components?.find((c: any) => c.type === 'BUTTONS');
                        const carousel = selectedTemplate.components?.find((c: any) => c.type === 'CAROUSEL');

                        return (
                            <>
                                {/* Backdrop */}
                                <div className="fixed inset-0 z-40 bg-black/20 transition-opacity" onClick={() => setSelectedTemplate(null)} />

                                {/* Slide-over Panel */}
                                <div className="fixed top-0 right-0 z-50 h-dvh w-full sm:max-w-[380px] md:max-w-[420px] lg:max-w-[460px] bg-white shadow-[-8px_0_30px_rgba(0,0,0,0.1)] flex flex-col animate-in slide-in-from-right duration-300 overflow-y-auto">
                                    {/* Panel Header */}
                                    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
                                        <div className="min-w-0">
                                            <h2 className="text-lg font-semibold text-[#0F172A] truncate">{friendlyNameDetail}</h2>
                                            <p className="text-xs text-gray-400 font-mono mt-0.5 truncate">{selectedTemplate.name}</p>
                                        </div>
                                        <button
                                            onClick={() => setSelectedTemplate(null)}
                                            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition flex-shrink-0 ml-3"
                                        >
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                        </button>
                                    </div>

                                    {/* Template Metadata */}
                                    <div className="px-5 py-4 border-b border-gray-100 flex-shrink-0">
                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1.5">Status</p>
                                                <span className={`inline-flex px-2.5 py-1 text-[11px] font-medium rounded-full border ${detailStatusColor}`}>
                                                    {detailStatusDisplay}
                                                </span>
                                            </div>
                                            <div>
                                                <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1.5">Category</p>
                                                <span className={`inline-flex px-2.5 py-1 text-[11px] font-medium rounded-full ${detailCategoryClass}`}>
                                                    {selectedTemplate.category.charAt(0) + selectedTemplate.category.slice(1).toLowerCase()}
                                                </span>
                                            </div>
                                            <div>
                                                <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1.5">Language</p>
                                                <p className="text-sm font-medium text-[#0F172A]">{detailLang}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* WhatsApp Preview Section - Realistic Device */}
                                    <div className="flex-1 flex flex-col min-h-0 overflow-hidden px-4 pt-3 pb-2 bg-gray-50/50">
                                        <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-2 flex-shrink-0">Message Preview</p>

                                        <PhoneMockup
                                            businessName={user?.tenant_name || user?.agency_name || 'Business Name'}
                                            profilePictureUrl={businessProfile?.profile_picture_url}
                                        >
                                                {/* Message Bubble */}
                                                                <div className="flex justify-start pl-1 mt-0.5">
                                                                    <div className="relative bg-white rounded-[7px] rounded-tl-none shadow-sm max-w-[84%]">
                                                                        <svg viewBox="0 0 8 13" width="8" height="13" className="absolute top-0 -left-[8px] text-white">
                                                                            <path fill="currentColor" d="M0 0 L8 0 L8 13 Z" />
                                                                        </svg>

                                                                        {isTyping ? (
                                                                            <div className="px-3.5 py-3 flex items-center gap-1.5">
                                                                                <div className="w-[5.5px] h-[5.5px] bg-[#8696A0] rounded-full dot-wave" />
                                                                                <div className="w-[5.5px] h-[5.5px] bg-[#8696A0] rounded-full dot-wave" />
                                                                                <div className="w-[5.5px] h-[5.5px] bg-[#8696A0] rounded-full dot-wave" />
                                                                            </div>
                                                                        ) : (
                                                                            <>
                                                                                {header?.format === 'IMAGE' && header.example?.header_handle && (
                                                                                    <img src={header.example.header_handle[0]} alt="Header" className="w-full h-auto rounded-tr-[7px]" />
                                                                                )}
                                                                                {header?.format === 'VIDEO' && (
                                                                                    <div className="w-full h-[130px] bg-gray-200 rounded-tr-[7px] flex items-center justify-center text-gray-400">
                                                                                        <Video size={24} />
                                                                                    </div>
                                                                                )}

                                                                                <div className="px-[8px] pt-[5px] pb-[6px] relative min-w-[80px]">
                                                                                    {header?.format === 'TEXT' && header.text && (
                                                                                        <div className="text-[#111B21] text-[13px] font-bold leading-[17px] break-words pr-2 mb-0.5">
                                                                                            <TemplateText text={header.text} user={user} />
                                                                                        </div>
                                                                                    )}
                                                                                    {body?.text && (
                                                                                        <div className="text-[#111B21] text-[13px] leading-[17px] whitespace-pre-wrap break-words">
                                                                                            <TemplateText text={body.text} user={user} />
                                                                                            <span className="inline-block w-[36px]" />
                                                                                        </div>
                                                                                    )}
                                                                                    {footer?.text && (
                                                                                        <div className="text-[#8696A0] text-[11px] mt-0.5 leading-[14px] break-words">
                                                                                            <TemplateText text={footer.text} user={user} />
                                                                                        </div>
                                                                                    )}
                                                                                    <div className="text-[#8696A0] text-[10px] absolute bottom-[3px] right-[6px]">
                                                                                        {new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                                                                                    </div>
                                                                                </div>

                                                                                {buttons?.buttons && buttons.buttons.length > 0 && (
                                                                                    <div className="border-t border-gray-200 flex flex-col">
                                                                                        {buttons.buttons.map((btn: any, idx: number) => (
                                                                                            <div key={idx} className="text-center py-[7px] text-[#00A884] font-medium text-[12px] border-b border-gray-100 last:border-b-0 flex items-center justify-center gap-1">
                                                                                                {btn.type === 'URL' && <Globe size={11} className="opacity-70" />}
                                                                                                {btn.text}
                                                                                            </div>
                                                                                        ))}
                                                                                    </div>
                                                                                )}
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Carousel Cards */}
                                                                {!isTyping && carousel && Array.isArray((carousel as any).cards) && (carousel as any).cards.length > 0 && (() => {
                                                                    const cards = (carousel as any).cards;
                                                                    const cardWidth = 190;
                                                                    const gap = 6;
                                                                    const scrollToCard = (index: number) => {
                                                                        const clamped = Math.max(0, Math.min(index, cards.length - 1));
                                                                        setCarouselCardIndex(clamped);
                                                                        if (carouselRef.current) {
                                                                            carouselRef.current.scrollTo({ left: clamped * (cardWidth + gap), behavior: 'smooth' });
                                                                        }
                                                                    };
                                                                    return (
                                                                        <div className="relative mt-1 pl-1">
                                                                            {carouselCardIndex > 0 && (
                                                                                <button onClick={() => scrollToCard(carouselCardIndex - 1)} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-5 h-5 bg-white rounded-full shadow flex items-center justify-center border border-gray-200">
                                                                                    <ChevronLeft size={12} className="text-[#54656F]" />
                                                                                </button>
                                                                            )}
                                                                            {carouselCardIndex < cards.length - 1 && (
                                                                                <button onClick={() => scrollToCard(carouselCardIndex + 1)} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-5 h-5 bg-white rounded-full shadow flex items-center justify-center border border-gray-200">
                                                                                    <ChevronRight size={12} className="text-[#54656F]" />
                                                                                </button>
                                                                            )}
                                                                            <div ref={carouselRef} className="flex gap-1.5 overflow-x-auto scroll-smooth pb-1" style={{ scrollSnapType: 'x mandatory' }}>
                                                                                {cards.map((card: any, cardIdx: number) => {
                                                                                    const ch = card.components?.find((c: any) => c.type === 'HEADER');
                                                                                    const cb = card.components?.find((c: any) => c.type === 'BODY');
                                                                                    const cbtns = card.components?.find((c: any) => c.type === 'BUTTONS');
                                                                                    return (
                                                                                        <div key={cardIdx} className="flex-shrink-0 bg-white rounded-[7px] shadow-sm flex flex-col overflow-hidden" style={{ width: `${cardWidth}px`, scrollSnapAlign: 'start' }}>
                                                                                            {ch?.format === 'IMAGE' && ch.example?.header_handle && (
                                                                                                <img src={ch.example.header_handle[0]} alt={`Card ${cardIdx + 1}`} className="w-full h-[100px] object-cover" />
                                                                                            )}
                                                                                            {ch?.format === 'VIDEO' && (
                                                                                                <div className="w-full h-[100px] bg-gray-200 flex items-center justify-center text-gray-400"><Video size={18} /></div>
                                                                                            )}
                                                                                            {cb?.text && (
                                                                                                <div className="px-[7px] py-[5px] text-[#111B21] text-[11.5px] leading-[15px] break-words flex-1">
                                                                                                    <TemplateText text={cb.text} user={user} />
                                                                                                </div>
                                                                                            )}
                                                                                            {cbtns?.buttons && cbtns.buttons.length > 0 && (
                                                                                                <div className="border-t border-gray-200 mt-auto">
                                                                                                    {cbtns.buttons.map((btn: any, bi: number) => (
                                                                                                        <div key={bi} className="text-center py-[6px] text-[#00A884] font-medium text-[11px] flex items-center justify-center gap-1">
                                                                                                            {btn.type === 'URL' && <Globe size={9} className="opacity-70" />}
                                                                                                            {btn.text}
                                                                                                        </div>
                                                                                                    ))}
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                    );
                                                                                })}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })()}
                                        </PhoneMockup>
                                    </div>
                                </div>
                            </>
                        );
                    })()}
                </>
            )}
        </div>
    );
}
