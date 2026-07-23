"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import {
    ArrowRight,
    CheckCircle2,
    MessageSquare,
    Sparkles,
    Play,
    Send,
    Bot,
    User,
    TrendingUp,
    ShieldCheck,
    Zap,
    Users,
    CheckCheck
} from "lucide-react";
import { useAuth } from "@/context/auth";
import { scrollToId } from "@/lib/utils";

export default function Hero() {
    const { isAuthenticated } = useAuth();
    const [activeTab, setActiveTab] = useState<"broadcast" | "automation">("broadcast");
    const [simulatedMessages, setSimulatedMessages] = useState([
        { sender: "user", text: "Hi, I want to upgrade my team plan!", time: "10:42 AM" },
        { sender: "bot", text: "Hello Sarah! 👋 Our AI Assistant here. I can get you set up with our 20% team promo right away. Would you like to view the Growth or Enterprise plan details?", time: "10:42 AM", isBot: true },
    ]);
    const [newMessage, setNewMessage] = useState("");

    const handleSendTestMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const userMsg = { sender: "user", text: newMessage, time };
        
        setSimulatedMessages((prev) => [...prev, userMsg]);
        setNewMessage("");

        // Simulate instant AI WhatsApp response
        setTimeout(() => {
            setSimulatedMessages((prev) => [
                ...prev,
                {
                    sender: "bot",
                    text: `✅ Instant AI Response: Thanks for your interest in Metapilot! Our workflow trigger processed: "${userMsg.text}". Click below to start your campaign!`,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    isBot: true
                }
            ]);
        }, 800);
    };

    return (
        <section className="relative bg-dot-pattern pt-36 pb-24 lg:pt-44 lg:pb-36 overflow-hidden glow-emerald-blue">
            {/* Background Gradient Orbs */}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 pointer-events-none z-0">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl animate-glow-pulse" />
                <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-glow-pulse" style={{ animationDelay: '2s' }} />
            </div>

            <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                {/* Top Badge */}
                <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-white/90 border border-slate-200 shadow-sm rounded-full text-xs font-bold text-slate-800 uppercase tracking-widest mb-8 font-heading hover:border-emerald-500/40 transition-colors">
                    <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <Sparkles size={14} className="text-emerald-600" />
                    <span>The Future of Engagement</span>
                </div>

                {/* Main Headline */}
                <h1 className="font-heading text-5xl sm:text-6xl lg:text-7xl font-black text-slate-900 leading-[1.15] mb-8 tracking-tight">
                    Scale your Reach with <br className="hidden sm:block" />
                    <span className="relative inline-block mt-2 sm:mt-3">
                        <span className="relative z-10 text-slate-900 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 bg-clip-text text-transparent">
                            AI-WhatsApp
                        </span>
                        <span className="absolute bottom-1 left-0 right-0 h-3 bg-emerald-400/20 -z-0 rounded-full" />
                    </span>
                </h1>

                {/* Subheadline */}
                <p className="text-base sm:text-lg lg:text-xl text-slate-600 max-w-3xl mx-auto mb-10 leading-relaxed font-medium">
                    Metapilot helps modern teams maintain personal connections while automating{" "}
                    <span className="font-bold text-slate-900 underline decoration-emerald-500 decoration-2">90% of customer engagement</span> on WhatsApp.
                </p>

                {/* Call to Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
                    {isAuthenticated ? (
                        <Link
                            href="/dashboard"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white px-8 py-4 font-black rounded-2xl transition-all shadow-lg shadow-slate-900/20 active:scale-95 text-xs uppercase tracking-widest font-heading border border-slate-800"
                        >
                            <Sparkles size={16} className="text-emerald-400" />
                            <span>Open Dashboard</span>
                        </Link>
                    ) : (
                        <Link
                            href="#contact"
                            onClick={(e) => {
                                e.preventDefault();
                                scrollToId("#contact");
                            }}
                            className="w-full sm:w-auto group relative inline-flex items-center justify-center gap-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white px-9 py-4 font-black rounded-2xl transition-all shadow-xl shadow-emerald-600/25 active:scale-95 text-xs uppercase tracking-widest font-heading"
                        >
                            <span>Start Campaign</span>
                            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                        </Link>
                    )}

                    <Link
                        href="#demo"
                        onClick={(e) => {
                            e.preventDefault();
                            scrollToId("#demo");
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 font-bold text-slate-800 bg-white border border-slate-200/90 rounded-2xl hover:border-emerald-500/50 hover:bg-emerald-50/30 transition-all uppercase tracking-widest text-xs active:scale-95 font-heading shadow-sm"
                    >
                        <Play size={14} className="text-emerald-600 fill-emerald-600" />
                        <span>See Features</span>
                    </Link>
                </div>

                {/* Three Key Verified Metric Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto mb-16">
                    <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4 hover:border-emerald-400/50 transition-all">
                        <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
                            <CheckCircle2 size={24} />
                        </div>
                        <div className="text-left">
                            <p className="font-heading font-black text-slate-900 text-2xl leading-none mb-1">99.9%</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Verified Uptime</p>
                        </div>
                    </div>

                    <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4 hover:border-blue-400/50 transition-all">
                        <div className="w-12 h-12 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                            <MessageSquare size={24} />
                        </div>
                        <div className="text-left">
                            <p className="font-heading font-black text-slate-900 text-2xl leading-none mb-1">10M+</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Daily Messages</p>
                        </div>
                    </div>

                    <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4 hover:border-emerald-400/50 transition-all">
                        <div className="w-12 h-12 bg-teal-50 border border-teal-100 rounded-xl flex items-center justify-center text-teal-600 shrink-0">
                            <Sparkles size={24} />
                        </div>
                        <div className="text-left">
                            <p className="font-heading font-black text-slate-900 text-2xl leading-none mb-1">3x ROI</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Average Growth</p>
                        </div>
                    </div>
                </div>

                {/* Interactive Live WhatsApp Campaign Mockup Window */}
                <div className="max-w-5xl mx-auto bg-white border border-slate-200/90 rounded-3xl shadow-2xl shadow-slate-900/10 overflow-hidden text-left">
                    {/* Window Title Bar */}
                    <div className="bg-slate-900 px-6 py-4 flex items-center justify-between border-b border-slate-800">
                        <div className="flex items-center gap-3">
                            <div className="flex gap-1.5">
                                <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                            </div>
                            <div className="h-4 w-px bg-slate-800" />
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-300 font-heading">
                                <MessageSquare size={14} className="text-emerald-400" />
                                <span>Metapilot Platform — Live AI WhatsApp Engine</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-500/30">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                Live Campaign Active
                            </span>
                            <div className="flex bg-slate-800 p-1 rounded-lg text-xs font-medium">
                                <button
                                    onClick={() => setActiveTab("broadcast")}
                                    className={`px-3 py-1 rounded-md transition-all font-heading ${
                                        activeTab === "broadcast"
                                            ? "bg-emerald-600 text-white font-bold"
                                            : "text-slate-400 hover:text-white"
                                    }`}
                                >
                                    Broadcast Stats
                                </button>
                                <button
                                    onClick={() => setActiveTab("automation")}
                                    className={`px-3 py-1 rounded-md transition-all font-heading ${
                                        activeTab === "automation"
                                            ? "bg-emerald-600 text-white font-bold"
                                            : "text-slate-400 hover:text-white"
                                    }`}
                                >
                                    AI Simulator
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Window Content Body */}
                    <div className="p-6 bg-slate-50/50">
                        {activeTab === "broadcast" ? (
                            <div className="space-y-6">
                                {/* Campaign Performance Top Bar */}
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-heading mb-1">Target Audience</p>
                                        <p className="text-xl font-black text-slate-900 font-heading">12,450</p>
                                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full inline-block mt-2">
                                            Segmented Tags
                                        </span>
                                    </div>
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-heading mb-1">Delivered Rate</p>
                                        <p className="text-xl font-black text-emerald-600 font-heading">99.8%</p>
                                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full inline-block mt-2">
                                            12,425 Delivered
                                        </span>
                                    </div>
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-heading mb-1">Open & Read Rate</p>
                                        <p className="text-xl font-black text-blue-600 font-heading">92.4%</p>
                                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full inline-block mt-2">
                                            High Engagement
                                        </span>
                                    </div>
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-heading mb-1">AI Conversion</p>
                                        <p className="text-xl font-black text-emerald-600 font-heading">$48,200</p>
                                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full inline-block mt-2">
                                            +34% vs Last Month
                                        </span>
                                    </div>
                                </div>

                                {/* Active Workflow Visualizer */}
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                        <div className="flex items-center gap-2">
                                            <Zap size={16} className="text-emerald-500" />
                                            <span className="text-sm font-bold text-slate-900 font-heading">Active Workflow: Summer Promo Broadcast #4</span>
                                        </div>
                                        <span className="text-xs font-bold text-slate-500">Meta API Rate: 80 msgs/sec</span>
                                    </div>

                                    {/* Workflow Steps Preview */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 relative">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Step 1 — Trigger</span>
                                                <CheckCircle2 size={16} className="text-emerald-500" />
                                            </div>
                                            <p className="text-xs font-bold text-slate-800">Tag: "VIP Customer"</p>
                                            <p className="text-[11px] text-slate-500 mt-1">Matched 12,450 contacts automatically.</p>
                                        </div>

                                        <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-200 relative">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest font-heading">Step 2 — Interactive Msg</span>
                                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                            </div>
                                            <p className="text-xs font-bold text-slate-900">Template + Quick Reply Buttons</p>
                                            <p className="text-[11px] text-slate-600 mt-1">Header Image + {"{{name}}"} substitution.</p>
                                        </div>

                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 relative">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-heading">Step 3 — AI Auto-Routing</span>
                                                <Bot size={16} className="text-blue-500" />
                                            </div>
                                            <p className="text-xs font-bold text-slate-800">Intent AI Chatbot</p>
                                            <p className="text-[11px] text-slate-500 mt-1">Handles FAQs, order status & checkout.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* Live AI Simulator Tab */
                            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm max-w-2xl mx-auto space-y-4">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-xs">
                                            M
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-slate-900">Metapilot AI WhatsApp Bot</p>
                                            <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                Online • Automated Customer Assistant
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-1 rounded-md font-mono">
                                        Meta Cloud API v20.0
                                    </span>
                                </div>

                                {/* Chat Messages Container */}
                                <div className="space-y-3 max-h-64 overflow-y-auto p-2 bg-[#efeae2]/30 rounded-xl">
                                    {simulatedMessages.map((msg, idx) => (
                                        <div
                                            key={idx}
                                            className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                                        >
                                            <div
                                                className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                                                    msg.sender === "user"
                                                        ? "bg-emerald-600 text-white rounded-tr-none shadow-sm"
                                                        : "bg-white text-slate-900 border border-slate-200/80 rounded-tl-none shadow-sm"
                                                }`}
                                            >
                                                {msg.isBot && (
                                                    <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 mb-1">
                                                        <Bot size={12} />
                                                        <span>Metapilot AI Auto-Reply</span>
                                                    </div>
                                                )}
                                                <p>{msg.text}</p>
                                                <div
                                                    className={`text-[9px] mt-1 text-right flex items-center justify-end gap-1 ${
                                                        msg.sender === "user" ? "text-emerald-100" : "text-slate-400"
                                                    }`}
                                                >
                                                    <span>{msg.time}</span>
                                                    {msg.sender === "user" && <CheckCheck size={12} className="text-emerald-200" />}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Simulated Input Box */}
                                <form onSubmit={handleSendTestMessage} className="flex gap-2">
                                    <input
                                        type="text"
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        placeholder="Type a test customer message to see AI reply..."
                                        className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                                    />
                                    <button
                                        type="submit"
                                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold font-heading uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
                                    >
                                        <span>Send</span>
                                        <Send size={12} />
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
