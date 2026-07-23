"use client";

import { Zap, Layers, Activity, Inbox, Bot, ShieldCheck, Sparkles, ArrowUpRight } from "lucide-react";

const features = [
    {
        icon: Zap,
        title: "Campaign Automation",
        description: "Scale your reach with smart workflows that adapt to behavior automatically.",
        badge: "Meta Cloud API",
        gradient: "from-emerald-500/10 to-teal-500/10",
        iconColor: "text-emerald-600",
        borderColor: "hover:border-emerald-500/40",
    },
    {
        icon: Layers,
        title: "Smart Segmentation",
        description: "Hyper-targeted engagement based on customer tags, custom fields, and past activity.",
        badge: "Dynamic Lists",
        gradient: "from-blue-500/10 to-indigo-500/10",
        iconColor: "text-blue-600",
        borderColor: "hover:border-blue-500/40",
    },
    {
        icon: Activity,
        title: "Real-Time Analytics",
        description: "Track delivery, open rates, CTR, and revenue conversions with millisecond precision.",
        badge: "Live Metrics",
        gradient: "from-teal-500/10 to-emerald-500/10",
        iconColor: "text-teal-600",
        borderColor: "hover:border-teal-500/40",
    },
    {
        icon: Inbox,
        title: "Unified Team Inbox",
        description: "A collaborative multi-agent workspace for your entire team to manage conversations.",
        badge: "Multi-Agent",
        gradient: "from-slate-500/10 to-blue-500/10",
        iconColor: "text-slate-800",
        borderColor: "hover:border-slate-800/40",
    },
    {
        icon: Bot,
        title: "AI Intent Auto-Reply",
        description: "Instant 24/7 AI response engine that qualifies leads and handles routine inquiries.",
        badge: "GPT Powered",
        gradient: "from-emerald-500/10 to-blue-500/10",
        iconColor: "text-emerald-600",
        borderColor: "hover:border-emerald-500/40",
    },
    {
        icon: ShieldCheck,
        title: "Enterprise Security",
        description: "Bank-grade payload encryption, multi-tenant isolation, and 99.9% uptime SLA.",
        badge: "SOC2 Ready",
        gradient: "from-blue-500/10 to-teal-500/10",
        iconColor: "text-blue-600",
        borderColor: "hover:border-blue-500/40",
    },
];

export default function Features() {
    return (
        <section id="features" className="bg-white py-24 sm:py-32 relative overflow-hidden">
            {/* Background Ambient Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-7xl h-[600px] pointer-events-none opacity-40">
                <div className="absolute top-0 right-10 w-80 h-80 bg-emerald-300/20 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-10 w-80 h-80 bg-blue-300/20 rounded-full blur-3xl" />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Section Header */}
                <div className="text-center mb-16 lg:mb-20">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-widest mb-4 font-heading">
                        <Sparkles size={13} className="text-emerald-600" />
                        <span>Capabilities</span>
                    </div>
                    <h2 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 mb-6 tracking-tight">
                        Everything to <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 bg-clip-text text-transparent">Scale</span>
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium">
                        Powerful features designed to help modern businesses automate their WhatsApp engagement effortlessly.
                    </p>
                </div>

                {/* Capabilities Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {features.map((feature, index) => (
                        <div
                            key={index}
                            className={`group relative bg-white p-8 rounded-3xl border border-slate-200/80 transition-all duration-300 ${feature.borderColor} hover:-translate-y-1.5 hover:shadow-xl hover:shadow-slate-900/5 flex flex-col justify-between`}
                        >
                            <div>
                                {/* Top Badge & Icon */}
                                <div className="flex items-center justify-between mb-8">
                                    <div className={`w-14 h-14 bg-gradient-to-br ${feature.gradient} ${feature.iconColor} rounded-2xl flex items-center justify-center border border-slate-100 group-hover:scale-110 transition-transform`}>
                                        <feature.icon size={26} />
                                    </div>
                                    <span className="text-[10px] font-bold px-3 py-1 bg-slate-100 text-slate-700 rounded-full uppercase tracking-wider font-heading">
                                        {feature.badge}
                                    </span>
                                </div>

                                <h3 className="font-heading text-xl font-black text-slate-900 mb-3 group-hover:text-emerald-600 transition-colors flex items-center justify-between">
                                    <span>{feature.title}</span>
                                    <ArrowUpRight size={18} className="text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                                </h3>
                                <p className="text-slate-600 text-sm leading-relaxed font-medium">
                                    {feature.description}
                                </p>
                            </div>

                            <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-400 group-hover:text-emerald-600 font-heading">
                                <span>Explore Capability</span>
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 group-hover:bg-emerald-500 transition-colors" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
