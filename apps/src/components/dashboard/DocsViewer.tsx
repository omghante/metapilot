"use client";

import React, { useState, useEffect, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    Search,
    BookOpen,
    FileText,
    ChevronRight,
    ChevronDown,
    Menu,
    X,
    ExternalLink,
    Copy,
    Check,
    ListFilter,
    Info,
    Lightbulb,
    AlertTriangle,
    ShieldAlert,
    HelpCircle,
} from 'lucide-react';
import dynamic from 'next/dynamic';

const MermaidDiagram = dynamic(() => import('@/components/common/MermaidDiagram'), {
    ssr: false,
    loading: () => (
        <div className="my-6 p-8 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center gap-2 text-xs text-slate-500">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            Loading diagram...
        </div>
    ),
});

interface DocItem {
    name: string;
    slug: string;
    path: string;
    title: string;
}

interface DocCategory {
    id: string;
    name: string;
    items: DocItem[];
}

interface TocHeading {
    id: string;
    text: string;
    level: number;
}

function resolveDocSlug(href: string, activeFile: string): string | null {
    if (!href) return null;
    let cleaned = href.split('#')[0];
    if (!cleaned) return null;

    // Case 1: Absolute path with /docs/
    if (cleaned.includes('/docs/')) {
        const match = cleaned.match(/docs\/(.+\.md)$/i);
        if (match) return match[1];
    }

    // Case 2: Ends with .md (relative links like 'evolution.md' or '../developer/setup.md')
    if (cleaned.endsWith('.md')) {
        const parts = activeFile.split('/');
        parts.pop(); // remove filename

        const relativeSegments = cleaned.split('/');
        for (const seg of relativeSegments) {
            if (seg === '..') {
                if (parts.length > 0) parts.pop();
            } else if (seg !== '.' && seg !== '') {
                parts.push(seg);
            }
        }
        return parts.join('/');
    }

    return null;
}

export default function DocsViewer({ initialSlug }: { initialSlug?: string }) {
    const [categories, setCategories] = useState<DocCategory[]>([]);
    const [activeFile, setActiveFile] = useState<string>(initialSlug || 'README.md');
    const [content, setContent] = useState<string>('');
    const [docTitle, setDocTitle] = useState<string>('');
    const [loadingTree, setLoadingTree] = useState<boolean>(true);
    const [loadingContent, setLoadingContent] = useState<boolean>(false);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [copied, setCopied] = useState<boolean>(false);
    const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
    const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});

    // Fetch categories tree
    useEffect(() => {
        async function fetchTree() {
            setLoadingTree(true);
            try {
                const res = await fetch('/api/docs');
                const data = await res.json();
                if (data.categories) {
                    setCategories(data.categories);

                    const initialOpen: Record<string, boolean> = {};
                    data.categories.forEach((cat: DocCategory) => {
                        initialOpen[cat.id] = true;
                    });
                    setOpenCategories(initialOpen);

                    if (!initialSlug && data.categories.length > 0) {
                        const firstCat = data.categories[0];
                        if (firstCat.items.length > 0) {
                            setActiveFile(firstCat.items[0].slug);
                        }
                    }
                }
            } catch (err) {
                console.error('Failed to load docs tree:', err);
            } finally {
                setLoadingTree(false);
            }
        }
        fetchTree();
    }, []);

    // Fetch content of selected file
    useEffect(() => {
        if (!activeFile) return;

        async function fetchContent() {
            setLoadingContent(true);
            try {
                const res = await fetch(`/api/docs?file=${encodeURIComponent(activeFile)}`);
                const data = await res.json();
                if (data.content) {
                    setContent(data.content);
                    setDocTitle(data.title || activeFile);
                } else if (data.error) {
                    setContent(`> **Error**: ${data.error}`);
                    setDocTitle('File Not Found');
                }
            } catch (err) {
                console.error('Failed to load doc content:', err);
                setContent('> **Error**: Failed to connect to server.');
            } finally {
                setLoadingContent(false);
            }
        }
        fetchContent();
    }, [activeFile]);

    // Extract Headings for Table of Contents
    const headings = useMemo<TocHeading[]>(() => {
        if (!content) return [];
        const lines = content.split('\n');
        const list: TocHeading[] = [];
        lines.forEach((line) => {
            const match = line.match(/^(#{1,3})\s+(.+)$/);
            if (match) {
                const level = match[1].length;
                const text = match[2].trim();
                const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
                list.push({ id, text, level });
            }
        });
        return list;
    }, [content]);

    // Filter categories by search query
    const filteredCategories = useMemo(() => {
        if (!searchQuery.trim()) return categories;
        const q = searchQuery.toLowerCase();

        return categories
            .map((cat) => {
                const matchingItems = cat.items.filter(
                    (item) => item.title.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q)
                );
                return {
                    ...cat,
                    items: matchingItems,
                };
            })
            .filter((cat) => cat.items.length > 0);
    }, [categories, searchQuery]);

    const toggleCategory = (catId: string) => {
        setOpenCategories((prev) => ({
            ...prev,
            [catId]: !prev[catId],
        }));
    };

    const handleCopyCode = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="w-full h-full max-h-full bg-white text-slate-900 flex flex-col overflow-hidden flex-1">
            {/* Top Navigation Toolbar */}
            <div className="w-full shrink-0 flex items-center justify-between px-6 py-3 bg-slate-50 border-b border-slate-200 z-10 shadow-xs">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors shadow-xs"
                        title="Toggle Sidebar"
                    >
                        {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                    </button>
                    <div className="flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-emerald-600" />
                        <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
                            MetaPilot Documentation
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold tracking-wide uppercase">
                                Production Specs
                            </span>
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search documentation..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 pr-4 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all w-64 shadow-xs"
                        />
                    </div>
                </div>
            </div>

            {/* Main Body Layout (Sidebars Sticky, Middle Scrollable) */}
            <div className="w-full flex flex-1 overflow-hidden min-h-0">
                {/* Left Navigation Sidebar */}
                <div
                    className={`${sidebarOpen ? 'w-80' : 'w-0'
                        } transition-all duration-300 bg-slate-50/80 border-r border-slate-200 flex flex-col overflow-hidden shrink-0 h-full pt-5`}
                >
                    <div className="p-4 flex-1 overflow-y-auto space-y-4 custom-scrollbar">
                        {loadingTree ? (
                            <div className="flex items-center justify-center py-12 text-slate-500 text-xs gap-2">
                                <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                                Loading documents...
                            </div>
                        ) : filteredCategories.length === 0 ? (
                            <div className="text-center py-12 text-slate-500 text-xs">
                                No documentation matches search query.
                            </div>
                        ) : (
                            filteredCategories.map((cat) => {
                                const isOpen = openCategories[cat.id] ?? true;
                                return (
                                    <div key={cat.id} className="space-y-1">
                                        <button
                                            onClick={() => toggleCategory(cat.id)}
                                            className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-200/60 transition-colors"
                                        >
                                            <span>{cat.name}</span>
                                            {isOpen ? (
                                                <ChevronDown className="w-3.5 h-3.5" />
                                            ) : (
                                                <ChevronRight className="w-3.5 h-3.5" />
                                            )}
                                        </button>

                                        {isOpen && (
                                            <div className="pl-2 space-y-0.5 border-l border-slate-200 ml-2">
                                                {cat.items.map((item) => {
                                                    const isSelected = activeFile === item.slug;
                                                    return (
                                                        <button
                                                            key={item.slug}
                                                            onClick={() => setActiveFile(item.slug)}
                                                            className={`w-full text-left px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-2 ${isSelected
                                                                ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200 shadow-xs'
                                                                : 'text-slate-700 hover:bg-slate-200/50 hover:text-slate-900'
                                                                }`}
                                                        >
                                                            <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                                                            <span className="truncate">{item.title}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Central Article Display Area (ONLY THIS SCROLLS) */}
                <div className="flex-1 overflow-y-auto h-full px-8 py-8 lg:px-12 bg-white custom-scrollbar min-h-0">
                    <div className="w-full max-w-5xl mx-auto space-y-8">
                        {/* Header Breadcrumb & Actions */}
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200 text-xs text-slate-500 pt-3">
                            <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-400">docs /</span>
                                <span className="font-mono font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">{activeFile}</span>
                            </div>

                            <button
                                onClick={() => handleCopyCode(content)}
                                className="flex items-center gap-1.5 px-3 py-1 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors text-xs font-medium shadow-xs"
                            >
                                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                                {copied ? 'Copied' : 'Copy Raw Markdown'}
                            </button>
                        </div>

                        {/* Markdown Content Article */}
                        {loadingContent ? (
                            <div className="flex items-center justify-center py-24 gap-3 text-slate-500 text-sm font-medium">
                                <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                Fetching document contents...
                            </div>
                        ) : (
                            <article className="w-full prose prose-slate max-w-none prose-headings:font-bold prose-headings:text-slate-900 prose-h1:text-3xl prose-h1:pb-3 prose-h1:border-b prose-h1:border-slate-200 prose-h1:mb-6 prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4 prose-h2:pb-2 prose-h2:border-b prose-h2:border-slate-100 prose-h3:text-lg prose-h3:mt-8 prose-h3:mb-3 prose-p:text-slate-700 prose-p:leading-relaxed prose-p:my-4 prose-li:text-slate-700 prose-li:my-1.5 prose-strong:text-slate-900 prose-strong:font-bold">
                                <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                        code({ node, className, children, ...props }: any) {
                                            const match = /language-(\w+)/.exec(className || '');
                                            const codeString = String(children).replace(/\n$/, '');

                                            // Render visual Mermaid Diagram if code block is language-mermaid
                                            if (match && match[1] === 'mermaid') {
                                                return <MermaidDiagram chart={codeString} />;
                                            }

                                            return match ? (
                                                <div className="relative group my-6 rounded-xl overflow-hidden border border-slate-300 shadow-sm bg-slate-900">
                                                    <div className="flex items-center justify-between px-4 py-2 bg-slate-800/90 border-b border-slate-700 text-xs font-mono text-slate-300 font-semibold">
                                                        <span className="uppercase tracking-wider text-[11px] text-blue-400">{match[1]}</span>
                                                        <button
                                                            onClick={() => handleCopyCode(codeString)}
                                                            className="p-1 hover:bg-slate-700 rounded transition-colors text-slate-400 hover:text-white"
                                                            title="Copy snippet"
                                                        >
                                                            <Copy className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                    <pre className="p-5 text-slate-100 overflow-x-auto text-xs font-mono leading-relaxed">
                                                        <code>{children}</code>
                                                    </pre>
                                                </div>
                                            ) : (
                                                <code className="bg-slate-100 text-emerald-800 font-semibold px-2 py-0.5 rounded text-xs font-mono border border-slate-200" {...props}>
                                                    {children}
                                                </code>
                                            );
                                        },
                                        a({ node, href, children, ...props }: any) {
                                            const resolvedSlug = resolveDocSlug(href, activeFile);
                                            if (resolvedSlug) {
                                                return (
                                                    <button
                                                        onClick={() => setActiveFile(resolvedSlug)}
                                                        className="text-blue-600 hover:text-blue-800 underline font-semibold inline-flex items-center gap-1"
                                                    >
                                                        {children}
                                                    </button>
                                                );
                                            }
                                            return (
                                                <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 underline font-semibold inline-flex items-center gap-1">
                                                    {children}
                                                    <ExternalLink className="w-3 h-3" />
                                                </a>
                                            );
                                        },
                                        blockquote({ children }: any) {
                                            return (
                                                <div className="my-6 p-4 rounded-xl bg-blue-50/60 border-l-4 border-blue-600 text-slate-800 text-sm shadow-xs space-y-1">
                                                    {children}
                                                </div>
                                            );
                                        },
                                        table({ children }: any) {
                                            return (
                                                <div className="overflow-x-auto my-8 border border-slate-200 rounded-xl shadow-sm bg-white">
                                                    <table className="w-full text-left text-xs text-slate-800 border-collapse">
                                                        {children}
                                                    </table>
                                                </div>
                                            );
                                        },
                                        th({ children }: any) {
                                            return <th className="bg-slate-100/80 px-5 py-3 font-bold text-slate-900 border-b border-slate-200 uppercase tracking-wider text-[11px]">{children}</th>;
                                        },
                                        td({ children }: any) {
                                            return <td className="px-5 py-3 border-b border-slate-200/70">{children}</td>;
                                        },
                                    }}
                                >
                                    {content}
                                </ReactMarkdown>
                            </article>
                        )}
                    </div>
                </div>

                {/* Right Sidebar: Table of Contents (Sticky / Fixed Height) */}
                {headings.length > 0 && (
                    <div className="w-72 bg-slate-50/80 border-l border-slate-200 p-5 hidden xl:block overflow-y-auto custom-scrollbar shrink-0 h-full pt-10">
                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-1.5">
                            <ListFilter className="w-3.5 h-3.5 text-blue-600" />
                            On This Page
                        </h3>
                        <div className="space-y-2 text-xs">
                            {headings.map((h, i) => (
                                <a
                                    key={i}
                                    href={`#${h.id}`}
                                    className={`block truncate transition-colors ${h.level === 1
                                        ? 'font-bold text-slate-900 hover:text-blue-600'
                                        : h.level === 2
                                            ? 'pl-3 font-medium text-slate-700 hover:text-blue-600 border-l border-slate-200 ml-1'
                                            : 'pl-6 text-slate-500 hover:text-slate-800 border-l border-slate-200 ml-1'
                                        }`}
                                >
                                    {h.text}
                                </a>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
