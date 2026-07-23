"use client";

import { useState } from "react";
import { Check, ArrowRight, Sparkles, Zap, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { scrollToId } from "@/lib/utils";

const plans = [
    {
        name: "Starter",
        priceMonthly: "$29",
        priceAnnual: "$23",
        period: "/month",
        description: "Perfect for small businesses getting started with WhatsApp marketing.",
        features: [
            "Up to 1,000 messages/month",
            "1 WhatsApp number",
            "Basic analytics dashboard",
            "Email support within 24h",
            "Template library access",
            "Meta Cloud API connection"
        ],
        highlighted: false,
        badge: "Essential",
        ctaText: "Get Started",
        ctaLink: "#contact"
    },
    {
        name: "Growth",
        priceMonthly: "$99",
        priceAnnual: "$79",
        period: "/month",
        description: "For growing teams that need automated AI workflows and higher limits.",
        features: [
            "Up to 10,000 messages/month",
            "3 WhatsApp numbers",
            "Advanced millisecond analytics",
            "Priority support with SLA",
            "Full REST & Webhook API access",
            "Custom template builder",
            "AI Intent Auto-Reply Bot"
        ],
        highlighted: true,
        badge: "Most Popular",
        ctaText: "Start Free Trial",
        ctaLink: "#contact"
    },
    {
        name: "Enterprise",
        priceMonthly: "Custom",
        priceAnnual: "Custom",
        period: "",
        description: "For large organizations needing custom limits, white-labeling & SLAs.",
        features: [
            "Unlimited messages/month",
            "Unlimited WhatsApp numbers",
            "White-label custom portal",
            "Dedicated account manager",
            "Custom CRM integrations",
            "99.9% uptime SLA guarantee",
            "SOC2 compliance support"
        ],
        highlighted: false,
        badge: "Custom Scale",
        ctaText: "Contact Sales",
        ctaLink: "#contact"
    },
];

export default function Pricing() {
    const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");

    return (
        <section id="pricing" className="bg-white py-24 sm:py-32 relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Section Header */}
                <div className="text-center mb-16 lg:mb-20">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-widest mb-4 font-heading">
                        <Sparkles size={13} className="text-emerald-600" />
                        <span>Pricing</span>
                    </div>
                    <h2 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 mb-6 tracking-tight">
                        Simple, <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 bg-clip-text text-transparent">Transparent</span> Plans
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium">
                        Choose the plan that fits your business. No hidden fees, cancel anytime.
                    </p>

                    {/* Monthly / Annual Billing Toggle */}
                    <div className="mt-10 inline-flex items-center gap-3 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200">
                        <button
                            onClick={() => setBillingCycle("monthly")}
                            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-heading uppercase tracking-wider transition-all ${
                                billingCycle === "monthly"
                                    ? "bg-white text-slate-900 shadow-md shadow-slate-900/5 font-black"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            Monthly Billing
                        </button>
                        <button
                            onClick={() => setBillingCycle("annual")}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold font-heading uppercase tracking-wider transition-all ${
                                billingCycle === "annual"
                                    ? "bg-slate-900 text-white shadow-md shadow-slate-900/10 font-black"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            <span>Annual Billing</span>
                            <span className="px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-black rounded-full font-heading">
                                Save 20%
                            </span>
                        </button>
                    </div>
                </div>

                {/* Pricing Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
                    {plans.map((plan, index) => {
                        const price = billingCycle === "annual" ? plan.priceAnnual : plan.priceMonthly;
                        return (
                            <div
                                key={index}
                                className={`relative rounded-3xl bg-white p-8 sm:p-10 transition-all duration-300 flex flex-col justify-between ${
                                    plan.highlighted
                                        ? "border-2 border-emerald-500 shadow-2xl shadow-emerald-500/15 scale-[1.03] z-20"
                                        : "border border-slate-200/90 hover:border-slate-300 shadow-lg shadow-slate-900/5"
                                }`}
                            >
                                {plan.highlighted && (
                                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                                        <span className="bg-gradient-to-r from-emerald-600 to-blue-600 text-white text-[10px] font-black px-4 py-1.5 font-heading uppercase tracking-widest rounded-full shadow-md shadow-emerald-500/20 flex items-center gap-1.5">
                                            <Sparkles size={12} />
                                            {plan.badge}
                                        </span>
                                    </div>
                                )}

                                <div>
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="font-heading text-2xl font-black text-slate-900">
                                            {plan.name}
                                        </h3>
                                        {!plan.highlighted && (
                                            <span className="text-[10px] font-bold px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full font-heading uppercase tracking-wider">
                                                {plan.badge}
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-baseline gap-1 mb-4">
                                        <span className="font-heading text-5xl font-black text-slate-900 tracking-tight">
                                            {price}
                                        </span>
                                        {plan.period && (
                                            <span className="text-slate-500 font-bold text-xs tracking-wider uppercase font-heading">
                                                {plan.period}
                                            </span>
                                        )}
                                    </div>

                                    <p className="text-slate-600 text-xs font-medium leading-relaxed mb-8 border-b border-slate-100 pb-6">
                                        {plan.description}
                                    </p>

                                    {/* Features Checklist */}
                                    <ul className="space-y-3.5 mb-10">
                                        {plan.features.map((feature, featureIndex) => (
                                            <li key={featureIndex} className="flex items-center gap-3">
                                                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                                    plan.highlighted ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-700"
                                                }`}>
                                                    <Check size={13} strokeWidth={3} />
                                                </div>
                                                <span className="text-slate-700 text-xs font-bold">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <Link
                                    href={plan.ctaLink}
                                    onClick={(e) => {
                                        if (plan.ctaLink.startsWith("#")) {
                                            e.preventDefault();
                                            scrollToId(plan.ctaLink);
                                        }
                                    }}
                                    className={`w-full py-4 px-6 rounded-2xl font-black flex items-center justify-center gap-2 transition-all font-heading uppercase tracking-widest text-xs active:scale-95 ${
                                        plan.highlighted
                                            ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white shadow-lg shadow-emerald-500/25"
                                            : "bg-slate-900 hover:bg-slate-800 text-white"
                                    }`}
                                >
                                    <span>{plan.ctaText}</span>
                                    <ArrowRight size={16} />
                                </Link>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
