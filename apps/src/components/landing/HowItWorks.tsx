"use client";

import { useState } from "react";
import { MessageCircle, Rocket, BarChart3, CheckCircle2, ArrowRight, ShieldCheck, Zap, Bot } from "lucide-react";

const steps = [
    {
        number: "01",
        icon: MessageCircle,
        title: "Connect WhatsApp",
        subtitle: "Link Meta Cloud API in seconds",
        description: "Link your WhatsApp Business account securely in seconds using Meta Cloud API pairing.",
        details: [
            "Official Meta Business Solution Partner integration",
            "Zero downtime QR code or API token pairing",
            "Unlimited WhatsApp numbers support"
        ],
        previewTag: "Step 1: Security & Pairing",
        accent: "from-emerald-500 to-teal-600"
    },
    {
        number: "02",
        icon: Rocket,
        title: "Build Workflows",
        subtitle: "Visual Drag-and-Drop Automation",
        description: "Design automated campaigns using our intuitive visual logic & template builder.",
        details: [
            "Rich interactive buttons, list messages & carousels",
            "Dynamic variable placeholders {{name}}, {{order_id}}",
            "Intelligent fallback & auto-retry paths"
        ],
        previewTag: "Step 2: Campaign Design",
        accent: "from-teal-600 to-blue-600"
    },
    {
        number: "03",
        icon: BarChart3,
        title: "Scale Results",
        subtitle: "AI Handles 90% of Conversations",
        description: "Watch your engagement grow as AI handles the conversations 24/7 at millisecond speeds.",
        details: [
            "Automated intent recognition & FAQ resolution",
            "Real-time CTR, delivery & read receipt analytics",
            "Seamless live human handoff when required"
        ],
        previewTag: "Step 3: Growth & AI",
        accent: "from-blue-600 to-emerald-600"
    },
];

export default function HowItWorks() {
    const [selectedStep, setSelectedStep] = useState(0);

    return (
        <section id="how-it-works" className="py-24 sm:py-32 bg-slate-50/70 border-t border-slate-200/60 relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Section Header */}
                <div className="text-center mb-16 lg:mb-20">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-widest mb-4 font-heading">
                        <Zap size={13} className="text-emerald-600" />
                        <span>Process</span>
                    </div>
                    <h2 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 mb-6 tracking-tight">
                        Three Steps to <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 bg-clip-text text-transparent">Success</span>
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium">
                        Getting started with Metapilot is simple. Launch your first WhatsApp campaign today.
                    </p>
                </div>

                {/* Interactive Steps Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Left Steps Column */}
                    <div className="lg:col-span-5 space-y-4">
                        {steps.map((step, idx) => (
                            <div
                                key={idx}
                                onClick={() => setSelectedStep(idx)}
                                className={`p-6 rounded-3xl border transition-all cursor-pointer ${
                                    selectedStep === idx
                                        ? "bg-white border-emerald-500 shadow-xl shadow-emerald-500/10 scale-[1.02]"
                                        : "bg-white/60 border-slate-200/80 hover:border-slate-300 hover:bg-white"
                                }`}
                            >
                                <div className="flex items-start gap-4">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black font-heading text-lg shrink-0 ${
                                        selectedStep === idx
                                            ? "bg-gradient-to-r " + step.accent + " text-white shadow-md"
                                            : "bg-slate-100 text-slate-700"
                                    }`}>
                                        {step.number}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-heading text-lg font-black text-slate-900">
                                                {step.title}
                                            </h3>
                                            {selectedStep === idx && (
                                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                            )}
                                        </div>
                                        <p className="text-xs font-bold text-emerald-600 font-heading mb-2">
                                            {step.subtitle}
                                        </p>
                                        <p className="text-xs text-slate-600 font-medium leading-relaxed">
                                            {step.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Right Step Preview Card */}
                    <div className="lg:col-span-7 bg-white p-8 rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/5 relative overflow-hidden">
                        <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-100">
                            <span className="text-xs font-bold px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full font-heading uppercase tracking-wider border border-emerald-200">
                                {steps[selectedStep].previewTag}
                            </span>
                            <span className="text-xs text-slate-400 font-mono">
                                Interactive Interactive Preview
                            </span>
                        </div>

                        <div className="space-y-6">
                            <div className="flex items-center gap-4">
                                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-r ${steps[selectedStep].accent} text-white flex items-center justify-center shadow-lg`}>
                                    {selectedStep === 0 && <MessageCircle size={28} />}
                                    {selectedStep === 1 && <Rocket size={28} />}
                                    {selectedStep === 2 && <BarChart3 size={28} />}
                                </div>
                                <div>
                                    <h4 className="font-heading text-2xl font-black text-slate-900">
                                        {steps[selectedStep].title}
                                    </h4>
                                    <p className="text-xs text-slate-500 font-medium">
                                        {steps[selectedStep].subtitle}
                                    </p>
                                </div>
                            </div>

                            <p className="text-sm text-slate-700 leading-relaxed font-medium bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
                                {steps[selectedStep].description}
                            </p>

                            <div className="space-y-3 pt-2">
                                {steps[selectedStep].details.map((detail, dIdx) => (
                                    <div key={dIdx} className="flex items-center gap-3">
                                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                            <CheckCircle2 size={14} />
                                        </div>
                                        <span className="text-xs font-bold text-slate-800">{detail}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                                <span className="text-xs text-slate-500 font-medium">
                                    Step {selectedStep + 1} of 3
                                </span>
                                <button
                                    onClick={() => setSelectedStep((prev) => (prev + 1) % 3)}
                                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold font-heading uppercase tracking-wider flex items-center gap-2 transition-all"
                                >
                                    <span>Next Step</span>
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
