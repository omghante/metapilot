"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, X, MessageSquare, Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/auth";
import { scrollToId } from "@/lib/utils";

export default function Navbar() {
    const { isAuthenticated } = useAuth();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const navLinks = [
        { label: "Features", href: "#features" },
        { label: "Pricing", href: "#pricing" },
        { label: "Use Cases", href: "#use-cases" },
        { label: "Process", href: "#how-it-works" },
        { label: "Docs", href: "/docs" },
    ];

    return (
        <header
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
                scrolled
                    ? "bg-white/90 backdrop-blur-xl border-b border-slate-200/80 py-3.5 shadow-sm shadow-slate-900/5"
                    : "bg-white/70 backdrop-blur-md border-b border-slate-100 py-5"
            }`}
        >
            <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between">
                    {/* Brand Logo */}
                    <Link href="/" className="flex items-center gap-3 group">
                        <div className="relative flex items-center justify-center">
                            <div className="w-10 h-10 bg-gradient-to-tr from-emerald-500 via-emerald-600 to-blue-600 rounded-xl flex items-center justify-center text-white transition-all duration-300 group-hover:scale-105 shadow-md shadow-emerald-500/20">
                                <MessageSquare size={20} className="fill-white" />
                            </div>
                            <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                            </span>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-heading text-2xl font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                                Metapilot
                                <span className="text-xs px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 rounded-full flex items-center gap-1">
                                    <CheckCircle2 size={11} className="text-emerald-600" />
                                    API Verified
                                </span>
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1.5 rounded-full border border-slate-200/60">
                        {navLinks.map((link) => (
                            <Link
                                key={link.label}
                                href={link.href}
                                onClick={(e) => {
                                    if (link.href.startsWith("#")) {
                                        e.preventDefault();
                                        scrollToId(link.href);
                                    }
                                }}
                                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-white rounded-full transition-all tracking-wider uppercase font-heading"
                            >
                                {link.label}
                            </Link>
                        ))}
                    </div>

                    {/* Action Buttons */}
                    <div className="hidden md:flex items-center gap-4">
                        {!isAuthenticated && (
                            <Link
                                href="/auth/login"
                                className="text-xs font-bold text-slate-700 hover:text-blue-600 transition-colors uppercase tracking-widest font-heading px-3 py-2"
                            >
                                Login
                            </Link>
                        )}

                        {isAuthenticated ? (
                            <Link
                                href="/dashboard"
                                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-all font-heading shadow-md hover:shadow-slate-900/20 active:scale-95 flex items-center gap-2 border border-slate-800"
                            >
                                <Sparkles size={14} className="text-emerald-400" />
                                Dashboard
                            </Link>
                        ) : (
                            <Link
                                href="#contact"
                                onClick={(e) => {
                                    e.preventDefault();
                                    scrollToId("#contact");
                                }}
                                className="group relative inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-emerald-500/20 font-heading active:scale-95"
                            >
                                <span>Get Started</span>
                                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                            </Link>
                        )}
                    </div>

                    {/* Mobile Toggle */}
                    <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="md:hidden p-2 text-slate-800 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200"
                    >
                        {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </div>

                {/* Mobile Drawer */}
                <div
                    className={`md:hidden overflow-hidden transition-all duration-300 ${
                        mobileMenuOpen ? "max-h-96 opacity-100 mt-4" : "max-h-0 opacity-0"
                    }`}
                >
                    <div className="py-4 space-y-3 border-t border-slate-100 bg-white/95 rounded-2xl p-4 shadow-xl border mt-2">
                        {navLinks.map((link) => (
                            <Link
                                key={link.label}
                                href={link.href}
                                onClick={(e) => {
                                    if (link.href.startsWith("#")) {
                                        e.preventDefault();
                                        setMobileMenuOpen(false);
                                        scrollToId(link.href);
                                    } else {
                                        setMobileMenuOpen(false);
                                    }
                                }}
                                className="block px-3 py-2 text-xs font-bold text-slate-700 hover:text-emerald-600 uppercase tracking-widest font-heading hover:bg-emerald-50/50 rounded-lg"
                            >
                                {link.label}
                            </Link>
                        ))}
                        <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                            {!isAuthenticated && (
                                <Link
                                    href="/auth/login"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="w-full py-2.5 text-center text-xs font-bold text-slate-700 font-heading uppercase tracking-widest border border-slate-200 rounded-xl hover:bg-slate-50"
                                >
                                    Login
                                </Link>
                            )}
                            <Link
                                href="#contact"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setMobileMenuOpen(false);
                                    scrollToId("#contact");
                                }}
                                className="w-full py-3 bg-gradient-to-r from-emerald-600 to-blue-600 text-white text-xs font-black uppercase tracking-widest rounded-xl font-heading text-center flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20"
                            >
                                {isAuthenticated ? "Dashboard" : "Get Started"}
                            </Link>
                        </div>
                    </div>
                </div>
            </nav>
        </header>
    );
}
