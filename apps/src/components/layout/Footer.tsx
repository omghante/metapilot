"use client";

import Link from "next/link";
import { MessageSquare, Sparkles, CheckCircle2, Github, Linkedin } from "lucide-react";
import { scrollToId } from "@/lib/utils";

const footerLinks = {
    product: {
        title: "Product",
        links: [
            { label: "Features", href: "#features" },
            { label: "Pricing", href: "#pricing" },
            { label: "Use Cases", href: "#use-cases" },
            { label: "Process", href: "#how-it-works" },
        ],
    },
    company: {
        title: "Company",
        links: [
            { label: "About Us", href: "#" },
            { label: "Careers", href: "#" },
            { label: "Blog", href: "#" },
            { label: "Contact", href: "#contact" },
        ],
    },
    legal: {
        title: "Legal",
        links: [
            { label: "Privacy Policy", href: "#" },
            { label: "Terms of Service", href: "#" },
            { label: "Cookie Policy", href: "#" },
        ],
    },
};

export default function Footer() {
    return (
        <footer className="bg-slate-900 text-white py-16 sm:py-20 relative overflow-hidden">
            {/* Ambient Lighting */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Footer Top Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 mb-16">
                    {/* Brand Column */}
                    <div className="lg:col-span-5 space-y-6">
                        <Link href="/" className="flex items-center gap-3 group">
                            <div className="w-10 h-10 bg-gradient-to-tr from-emerald-500 to-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                                <MessageSquare size={20} className="fill-white" />
                            </div>
                            <span className="font-heading text-2xl font-black text-white tracking-tight flex items-center gap-2">
                                Metapilot
                                <span className="text-[10px] px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 rounded-full">
                                    Cloud API
                                </span>
                            </span>
                        </Link>
                        <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-sm">
                            AI-powered WhatsApp marketing automation for modern businesses. Scale your engagement and drive more revenue effortlessly.
                        </p>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                            <CheckCircle2 size={14} className="text-emerald-400" />
                            <span>Official Meta Business Solution Partner Architecture</span>
                        </div>
                    </div>

                    {/* Links Columns */}
                    {Object.values(footerLinks).map((section, index) => (
                        <div key={index} className="lg:col-span-2">
                            <h3 className="text-white font-bold text-xs uppercase tracking-widest mb-6 font-heading border-b border-slate-800 pb-2">
                                {section.title}
                            </h3>
                            <ul className="space-y-3">
                                {section.links.map((link, linkIndex) => (
                                    <li key={linkIndex}>
                                        <Link
                                            href={link.href}
                                            onClick={(e) => {
                                                if (link.href.startsWith("#")) {
                                                    e.preventDefault();
                                                    scrollToId(link.href);
                                                }
                                            }}
                                            className="text-slate-400 hover:text-emerald-400 text-xs font-medium transition-colors"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Footer Bottom Bar */}
                <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest font-heading">
                        © 2026 Metapilot Platform. All rights reserved.
                    </p>
                    <div className="flex items-center gap-6">
                        <a
                            href="https://github.com/omghante"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-white transition-colors"
                            aria-label="GitHub"
                        >
                            <Github size={20} />
                        </a>
                        <a
                            href="https://linkedin.com/in/om-ghante"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-white transition-colors"
                            aria-label="LinkedIn"
                        >
                            <Linkedin size={20} />
                        </a>
                        <a
                            href="https://x.com/OmGhante"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-white transition-colors"
                            aria-label="X (Twitter)"
                        >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                            </svg>
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
