"use client";

import { useState, useRef } from "react";
import { Play, X, Sparkles, CheckCircle2, ShieldCheck, Zap, BarChart3, MessageCircle } from "lucide-react";

export default function VideoSection() {
    const [isPlaying, setIsPlaying] = useState(false);
    const [showModal, setShowModal] = useState(false);

    const highlights = [
        { icon: MessageCircle, title: "1-Click WhatsApp Pairing", desc: "Meta Cloud API native integration" },
        { icon: Zap, title: "Smart AI Auto-Reply", desc: "Automate 90% of routine inquiries" },
        { icon: Sparkles, title: "Hyper-Segmentation", desc: "Dynamic tag-based customer lists" },
        { icon: BarChart3, title: "Millisecond Analytics", desc: "Real-time delivery & CTR tracking" }
    ];

    return (
        <section id="demo" className="bg-slate-50/60 py-24 sm:py-32 relative border-y border-slate-200/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                {/* Section Header */}
                <div className="mb-16">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-200/80 rounded-full text-[11px] font-bold text-emerald-700 uppercase tracking-widest mb-4 font-heading">
                        <Sparkles size={12} className="text-emerald-600" />
                        <span>Product Tour</span>
                    </div>
                    <h2 className="font-heading text-4xl sm:text-5xl font-black text-slate-900 mb-6 tracking-tight">
                        See Metapilot <span className="bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">in Action</span>
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium">
                        Watch how modern teams automate WhatsApp campaigns and scale customer conversations effortlessly.
                    </p>
                </div>

                {/* Video Container Frame */}
                <div className="relative max-w-5xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl shadow-slate-900/15 group">
                    {/* Fake Browser Bar */}
                    <div className="bg-slate-950 px-5 py-3 border-b border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                            <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                            <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                        </div>
                        <div className="px-4 py-1 bg-slate-900 rounded-lg border border-slate-800 text-[11px] text-slate-400 font-mono flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            https://metapilot.app/product-tour
                        </div>
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest font-heading">
                            HD 1080P
                        </div>
                    </div>

                    {/* Video Player Display / Thumbnail */}
                    <div className="relative aspect-video w-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 flex items-center justify-center overflow-hidden">
                        {/* Decorative Background Grid */}
                        <div className="absolute inset-0 bg-dot-pattern opacity-10" />

                        {/* Thumbnail Graphic Elements */}
                        <div className="relative z-10 text-center px-6">
                            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-tr from-emerald-500 to-blue-600 rounded-full text-white shadow-2xl shadow-emerald-500/40 mb-6 group-hover:scale-110 transition-transform cursor-pointer"
                                 onClick={() => setShowModal(true)}>
                                <Play size={36} className="ml-1 fill-white" />
                            </div>
                            <h3 className="font-heading text-2xl sm:text-3xl font-black text-white mb-2">
                                Metapilot Automated Campaign Walkthrough
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-400 font-medium">
                                2-Min Interactive Video • Broadcasts, AI Bot & Real-Time Inbox
                            </p>
                        </div>

                        {/* Bottom Overlay Info Pill */}
                        <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs text-slate-300">
                            <div className="flex items-center gap-2">
                                <CheckCircle2 size={16} className="text-emerald-400" />
                                <span>Official WhatsApp Business Cloud API Architecture</span>
                            </div>
                            <button
                                onClick={() => setShowModal(true)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg uppercase tracking-wider text-[10px] font-heading transition-colors"
                            >
                                Play Full Video
                            </button>
                        </div>
                    </div>
                </div>

                {/* Feature Highlights Grid Underneath */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto mt-12 text-left">
                    {highlights.map((item, idx) => (
                        <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-start gap-4 hover:border-emerald-500/30 transition-all">
                            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0 border border-emerald-100">
                                <item.icon size={20} />
                            </div>
                            <div>
                                <h4 className="font-heading text-xs font-bold text-slate-900 mb-1">{item.title}</h4>
                                <p className="text-xs text-slate-500 leading-snug">{item.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Video Modal Popover */}
                {showModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
                        <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl">
                            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
                                <span className="text-sm font-bold text-white font-heading flex items-center gap-2">
                                    <Sparkles size={16} className="text-emerald-400" />
                                    Metapilot Product Tour — Interactive Video Player
                                </span>
                                <button
                                    onClick={() => setShowModal(false)}
                                    className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="aspect-video w-full bg-black flex items-center justify-center p-8 text-center">
                                <div className="space-y-4">
                                    <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/40">
                                        <Play size={28} className="fill-emerald-400" />
                                    </div>
                                    <h4 className="text-xl font-bold text-white font-heading">
                                        Demo Tour Ready to Launch
                                    </h4>
                                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                                        Experience how Metapilot automates your WhatsApp campaigns, manages conversations, and boosts ROI by 3x.
                                    </p>
                                    <div className="pt-2 flex justify-center gap-3">
                                        <a
                                            href="#contact"
                                            onClick={() => setShowModal(false)}
                                            className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-blue-600 text-white text-xs font-bold font-heading uppercase tracking-widest rounded-xl hover:from-emerald-500 hover:to-blue-500 transition-colors"
                                        >
                                            Schedule Live Demo
                                        </a>
                                        <button
                                            onClick={() => setShowModal(false)}
                                            className="px-6 py-2.5 bg-slate-800 text-slate-300 text-xs font-bold font-heading uppercase tracking-widest rounded-xl hover:bg-slate-700 transition-colors"
                                        >
                                            Close Preview
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
