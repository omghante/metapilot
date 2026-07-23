"use client";

import { useState } from "react";
import LoginForm from "@/components/auth/LoginForm";
import { LoginMessage } from "@/components/auth/LoginForm";
import { Suspense } from "react";
import GuestGuard from "@/components/auth/GuestGuard";
import { MessageSquare, ArrowLeft, Settings, RefreshCw, Send, Users, LayoutTemplate, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";

function LoginPageContent() {
    const [message, setMessage] = useState<LoginMessage | null>(null);

    return (
        <GuestGuard>
            <div className="h-screen w-full flex overflow-hidden bg-slate-950 font-sans selection:bg-blue-500 selection:text-white">
                {/* Left Panel - Dashboard Showcase - 60% */}
                <div className="hidden lg:flex w-[58%] bg-[#0F172A] relative flex-col justify-between p-12 overflow-hidden border-r border-slate-800/80">
                    {/* Ambient Lighting & Glow Orbs */}
                    <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute top-1/2 left-1/3 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

                    {/* Top Header / Brand Logo */}
                    <div className="relative z-10 flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-3 group">
                            <div className="w-10 h-10 bg-gradient-to-tr from-[#0059CF] to-blue-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/25 group-hover:scale-105 transition-transform">
                                <MessageSquare size={20} fill="currentColor" />
                            </div>
                            <div className="flex flex-col">
                                <span className="font-heading font-black text-xl tracking-tight text-white flex items-center gap-2">
                                    Metapilot
                                    <span className="text-[10px] px-2 py-0.5 bg-blue-500/20 text-blue-300 font-bold border border-blue-500/30 rounded-full font-mono">
                                        v2.0
                                    </span>
                                </span>
                            </div>
                        </Link>

                        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/80 border border-slate-700/60 rounded-full text-xs font-semibold text-slate-300 backdrop-blur-md">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span>Cloud API Connected</span>
                        </div>
                    </div>

                    {/* Middle Dashboard Showcase Grid */}
                    <div className="relative z-10 my-auto py-6 max-w-2xl mx-auto w-full">
                        <div className="mb-8 text-left space-y-2">
                            <h1 className="text-3xl xl:text-4xl font-heading font-black text-white tracking-tight leading-tight">
                                Everything you need to <br />
                                <span className="bg-gradient-to-r from-blue-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
                                    scale on WhatsApp.
                                </span>
                            </h1>
                            <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-lg">
                                Powerful automation, detailed analytics, and enterprise-grade security — built directly into your dashboard.
                            </p>
                        </div>

                        {/* Bento Dashboard Mockup Cards */}
                        <div className="grid grid-cols-3 gap-4 h-[380px] w-full">
                            {/* Card 1: Campaign Automation (Large) */}
                            <div className="col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 hover:border-blue-500/40 transition-all duration-300 group relative overflow-hidden flex flex-col justify-between shadow-xl">
                                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                                <div className="flex items-center justify-between relative z-10">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-2 bg-blue-500/15 rounded-lg text-blue-400 border border-blue-500/20">
                                            <Send size={16} />
                                        </div>
                                        <span className="text-xs font-bold text-slate-200 font-heading">Campaign Automation</span>
                                    </div>
                                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                                        Active
                                    </span>
                                </div>

                                {/* Flow Node Graph Visual */}
                                <div className="relative my-3 flex-1 rounded-xl border border-slate-800/80 bg-slate-950/60 overflow-hidden p-4 flex items-center justify-center">
                                    <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#334155 1px, transparent 1px)', backgroundSize: '14px 14px' }} />

                                    <div className="flex items-center gap-6 relative z-10">
                                        {/* Node 1 */}
                                        <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shadow-md relative group-hover:scale-105 transition-transform">
                                            <Users size={16} className="text-blue-400" />
                                            <div className="absolute -bottom-4 text-[9px] font-bold text-slate-400 font-mono">Trigger</div>
                                        </div>

                                        {/* Connector */}
                                        <div className="w-12 h-0.5 bg-gradient-to-r from-blue-500 to-purple-500 relative flex items-center justify-center">
                                            <div className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                                        </div>

                                        {/* Node 2 */}
                                        <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shadow-md relative group-hover:scale-105 transition-transform">
                                            <MessageSquare size={16} className="text-purple-400" />
                                            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-900" />
                                            <div className="absolute -bottom-4 text-[9px] font-bold text-slate-400 font-mono">Send</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-slate-400 relative z-10 pt-1 border-t border-slate-800/60">
                                    <span>Rate: 80 msgs/sec</span>
                                    <span className="text-emerald-400 font-semibold">12,450 Processed</span>
                                </div>
                            </div>

                            {/* Card 2: Live Insights (Tall) */}
                            <div className="row-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 hover:border-purple-500/40 transition-all duration-300 group relative overflow-hidden flex flex-col justify-between shadow-xl">
                                <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                                <div>
                                    <div className="flex items-center gap-2.5 mb-4">
                                        <div className="p-2 bg-purple-500/15 rounded-lg text-purple-400 border border-purple-500/20">
                                            <RefreshCw size={16} />
                                        </div>
                                        <span className="text-xs font-bold text-slate-200 font-heading">Live Insights</span>
                                    </div>

                                    <div className="space-y-3">
                                        <div>
                                            <div className="flex justify-between text-[10px] font-mono text-slate-400 font-bold mb-1">
                                                <span>DELIVERED</span>
                                                <span className="text-emerald-400">99.8%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                                <div className="h-full w-[99.8%] bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                                            </div>
                                        </div>

                                        <div>
                                            <div className="flex justify-between text-[10px] font-mono text-slate-400 font-bold mb-1">
                                                <span>READ RATE</span>
                                                <span className="text-blue-400">92.4%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                                <div className="h-full w-[92.4%] bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Graph Waves */}
                                <div className="h-24 w-full relative mt-4">
                                    <svg viewBox="0 0 100 40" className="w-full h-full" preserveAspectRatio="none">
                                        <defs>
                                            <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.4" />
                                                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                                            </linearGradient>
                                        </defs>
                                        <path d="M0 35 C 20 30, 40 10, 60 25 S 80 5, 100 15 V 40 H 0 Z" fill="url(#purpleGradient)" />
                                        <path d="M0 35 C 20 30, 40 10, 60 25 S 80 5, 100 15" fill="none" stroke="#a855f7" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                                    </svg>
                                </div>
                            </div>

                            {/* Card 3: Smart Contacts */}
                            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 hover:border-emerald-500/40 transition-all duration-300 group relative overflow-hidden shadow-xl flex flex-col justify-between">
                                <div className="flex items-center gap-2.5 mb-3">
                                    <div className="p-2 bg-emerald-500/15 rounded-lg text-emerald-400 border border-emerald-500/20">
                                        <Users size={16} />
                                    </div>
                                    <span className="text-xs font-bold text-slate-200 font-heading">Smart Contacts</span>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center text-[10px] shrink-0 border border-emerald-500/30">
                                                SM
                                            </div>
                                            <div className="truncate">
                                                <p className="font-bold text-slate-200 text-[11px] truncate">Sarah Miller</p>
                                                <p className="text-[9px] text-slate-400">Marketing</p>
                                            </div>
                                        </div>
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                                    </div>

                                    <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-300 font-bold flex items-center justify-center text-[10px] shrink-0 border border-blue-500/30">
                                                DC
                                            </div>
                                            <div className="truncate">
                                                <p className="font-bold text-slate-200 text-[11px] truncate">David Chen</p>
                                                <p className="text-[9px] text-slate-400">Eng Lead</p>
                                            </div>
                                        </div>
                                        <span className="text-[9px] text-slate-500 font-mono">2m ago</span>
                                    </div>
                                </div>
                            </div>

                            {/* Card 4: Templates */}
                            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 hover:border-amber-500/40 transition-all duration-300 group relative overflow-hidden shadow-xl flex flex-col justify-between">
                                <div className="flex items-center gap-2.5 mb-2">
                                    <div className="p-2 bg-amber-500/15 rounded-lg text-amber-400 border border-amber-500/20">
                                        <LayoutTemplate size={16} />
                                    </div>
                                    <span className="text-xs font-bold text-slate-200 font-heading">Templates</span>
                                </div>

                                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] space-y-1">
                                    <p className="text-[9px] font-bold text-amber-400 font-mono uppercase">Order Confirm</p>
                                    <p className="text-slate-300 leading-snug">
                                        Hello <span className="text-amber-300 font-mono bg-amber-500/10 px-1 py-0.5 rounded border border-amber-500/20">{"{{name}}"}</span>, confirmed!
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Info Footer */}
                    <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/80 pt-6">
                        <span>© 2026 Metapilot Platform</span>
                        <div className="flex items-center gap-4">
                            <span className="hover:text-slate-300 transition-colors">Privacy</span>
                            <span>•</span>
                            <span className="hover:text-slate-300 transition-colors">Terms</span>
                        </div>
                    </div>
                </div>

                {/* Right Panel - Login Form Container - 42% */}
                <div className="w-full lg:w-[42%] bg-slate-900 flex items-center justify-center p-8 sm:p-12 relative overflow-y-auto">
                    {/* Back to Home Pill */}
                    <Link
                        href="/"
                        className="absolute top-8 left-8 flex items-center gap-2 px-3.5 py-2 rounded-xl text-slate-300 bg-slate-800/80 hover:bg-slate-800 hover:text-white border border-slate-700/60 transition-all text-xs font-bold font-heading group shadow-sm"
                    >
                        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                        Back to Home
                    </Link>

                    <div className="w-full max-w-sm space-y-8 my-auto">
                        <div className="text-left space-y-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-[11px] font-bold text-blue-400 font-mono">
                                <span>SECURE WORKSPACE SIGN IN</span>
                            </div>
                            <h2 className="text-3xl font-heading font-black text-white tracking-tight">
                                Welcome back
                            </h2>
                            <p className="text-slate-400 text-sm font-medium">
                                Enter your credentials to access your Metapilot dashboard.
                            </p>
                        </div>

                        {/* Error / Success Message Banner */}
                        {message && (
                            <div
                                className={`p-4 rounded-xl flex items-start gap-3 text-sm transition-all duration-300 ${
                                    message.type === "error"
                                        ? "bg-red-500/10 border border-red-500/30 text-red-300"
                                        : "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                                }`}
                            >
                                <div className="shrink-0 mt-0.5">
                                    {message.type === "error" ? (
                                        <AlertCircle size={18} className="text-red-400" />
                                    ) : (
                                        <CheckCircle2 size={18} className="text-emerald-400" />
                                    )}
                                </div>
                                <span className="flex-1 font-medium leading-snug">{message.text}</span>
                                <button
                                    onClick={() => setMessage(null)}
                                    className="shrink-0 mt-0.5 rounded-md p-0.5 hover:bg-slate-800 text-slate-400 transition-colors"
                                    aria-label="Dismiss message"
                                >
                                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </button>
                            </div>
                        )}

                        <LoginForm onMessage={setMessage} />
                    </div>
                </div>
            </div>
        </GuestGuard>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-white">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
        }>
            <LoginPageContent />
        </Suspense>
    );
}
