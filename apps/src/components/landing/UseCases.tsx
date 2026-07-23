"use client";

import { useState } from "react";
import { Rocket, Briefcase, HeartHandshake, Globe, CheckCircle2, ArrowRight, Sparkles, MessageSquare } from "lucide-react";

const useCases = [
    {
        id: "marketing",
        icon: Rocket,
        title: "Marketing Teams",
        headline: "High-Converting Promotional WhatsApp Broadcasts",
        description: "Run targeted promotional campaigns, flash sales, and product launches at scale with 98%+ open rates.",
        metrics: "+340% Higher CTR than Email",
        sampleMessage: "🎉 Flash Sale Alert! Hi Alex, get 30% OFF your favorite items today. Click below to claim your VIP code!",
        ctaText: "Shop VIP Collection",
        features: [
            "Rich multimedia templates with images & video",
            "A/B testing for broadcast message templates",
            "Automatic link click tracking & attribution"
        ],
        badge: "Promotions & Launches"
    },
    {
        id: "sales",
        icon: Briefcase,
        title: "Sales Teams",
        headline: "Instant Lead Follow-ups & Automated Booking",
        description: "Nurture inbound leads instantly and close deals 4x faster with automated personalized follow-up sequences.",
        metrics: "4.2x Faster Deal Velocity",
        sampleMessage: "Hi Jordan! Thanks for downloading our report. Would you like to schedule a 15-min demo with a specialist?",
        ctaText: "Book Demo Slot",
        features: [
            "Instant CRM lead sync & auto-assignment",
            "Interactive calendar booking via WhatsApp",
            "AI-qualified lead scoring before agent handoff"
        ],
        badge: "Lead Pipeline"
    },
    {
        id: "support",
        icon: HeartHandshake,
        title: "Customer Support",
        headline: "24/7 Automated Support & Instant Ticket Resolution",
        description: "Deliver instant support and resolve 90% of routine customer queries with automated AI chatbot workflows.",
        metrics: "90% First Contact Resolution",
        sampleMessage: "Hello! Need help with your order #8921? Tap a quick option below or type your question.",
        ctaText: "Track Order #8921",
        features: [
            "Instant order tracking & shipping updates",
            "Shared multi-agent team inbox with internal notes",
            "Seamless escalation to live agent when needed"
        ],
        badge: "Customer Care"
    },
    {
        id: "agencies",
        icon: Globe,
        title: "Agencies",
        headline: "Multi-Tenant Workspace & Client Campaign Management",
        description: "Manage multiple client accounts, dedicated numbers, and campaigns from a single unified agency workspace.",
        metrics: "Manage 50+ Clients Seamlessly",
        sampleMessage: "Monthly Performance Report: Campaign 'Launch #2' generated 1,420 orders with 99.4% delivery rate.",
        ctaText: "View Full Report",
        features: [
            "Strict multi-tenant data & contact isolation",
            "White-label client reporting & dashboards",
            "Role-based access control for client teams"
        ],
        badge: "Agency Hub"
    },
];

export default function UseCases() {
    const [activeTab, setActiveTab] = useState(0);
    const current = useCases[activeTab];

    return (
        <section id="use-cases" className="bg-white py-24 sm:py-32 relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Section Header */}
                <div className="text-center mb-16 lg:mb-20">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-widest mb-4 font-heading">
                        <Sparkles size={13} className="text-emerald-600" />
                        <span>Industries</span>
                    </div>
                    <h2 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 mb-6 tracking-tight">
                        Built for <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 bg-clip-text text-transparent">Every Workflow</span>
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium">
                        Metapilot adapts to your team's specific needs, no matter the industry or scale.
                    </p>
                </div>

                {/* Industry Switcher Navigation Tabs */}
                <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
                    {useCases.map((item, idx) => {
                        const Icon = item.icon;
                        const isActive = activeTab === idx;
                        return (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(idx)}
                                className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-bold font-heading uppercase tracking-wider transition-all ${
                                    isActive
                                        ? "bg-slate-900 text-white shadow-xl shadow-slate-900/15 scale-105 border border-slate-800"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200/80 border border-slate-200/60"
                                }`}
                            >
                                <Icon size={16} className={isActive ? "text-emerald-400" : "text-slate-500"} />
                                <span>{item.title}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Active Industry Workspace Detail Card */}
                <div className="max-w-5xl mx-auto bg-slate-50/70 border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-xl shadow-slate-900/5 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Left Copy & Features */}
                    <div className="lg:col-span-7 space-y-6 text-left">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100/70 text-emerald-800 rounded-full text-[11px] font-bold font-heading uppercase tracking-wider border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            {current.badge}
                        </div>

                        <h3 className="font-heading text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                            {current.headline}
                        </h3>

                        <p className="text-sm text-slate-600 leading-relaxed font-medium">
                            {current.description}
                        </p>

                        <div className="pt-2 space-y-3">
                            {current.features.map((feature, fIdx) => (
                                <div key={fIdx} className="flex items-center gap-3">
                                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                        <CheckCircle2 size={14} />
                                    </div>
                                    <span className="text-xs font-bold text-slate-800">{feature}</span>
                                </div>
                            ))}
                        </div>

                        <div className="pt-4 flex items-center gap-4">
                            <div className="px-4 py-2 bg-white rounded-xl border border-slate-200 shadow-sm">
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block font-heading">Key Outcome</span>
                                <span className="text-sm font-black text-emerald-600 font-heading">{current.metrics}</span>
                            </div>
                        </div>
                    </div>

                    {/* Right Simulated Phone Mockup */}
                    <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-slate-200 shadow-md space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                                <MessageSquare size={16} className="text-emerald-500" />
                                <span className="text-xs font-bold text-slate-900 font-heading">WhatsApp Message Preview</span>
                            </div>
                            <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md font-heading">
                                Verified Business
                            </span>
                        </div>

                        <div className="bg-[#efeae2]/50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                            <div className="bg-white p-3.5 rounded-2xl text-xs text-slate-900 shadow-sm space-y-2 border border-slate-100">
                                <div className="text-[10px] font-bold text-emerald-700 font-heading flex items-center gap-1">
                                    <Sparkles size={12} />
                                    <span>{current.title} Automated Flow</span>
                                </div>
                                <p className="leading-relaxed font-medium">{current.sampleMessage}</p>
                                <div className="pt-2 border-t border-slate-100 flex justify-center">
                                    <span className="w-full py-2 bg-emerald-50 text-emerald-700 font-bold text-center rounded-xl text-[11px] border border-emerald-200 flex items-center justify-center gap-1.5">
                                        <span>{current.ctaText}</span>
                                        <ArrowRight size={12} />
                                    </span>
                                </div>
                            </div>
                        </div>

                        <p className="text-[10px] text-center text-slate-400 font-medium">
                            Automated delivery via Meta Business API
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
