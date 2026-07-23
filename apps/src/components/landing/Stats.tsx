"use client";

import { useEffect, useState, useRef } from "react";
import { Sparkles, MessageSquare, ShieldCheck, Zap, TrendingUp, Users, Award } from "lucide-react";

const stats = [
    {
        value: "10M+",
        label: "Messages Delivered",
        desc: "Processed with Meta Cloud API",
        icon: MessageSquare,
        color: "text-emerald-600",
        bgColor: "bg-emerald-50 border-emerald-100"
    },
    {
        value: "99.9%",
        label: "Guaranteed Uptime",
        desc: "Enterprise SLA backed",
        icon: ShieldCheck,
        color: "text-blue-600",
        bgColor: "bg-blue-50 border-blue-100"
    },
    {
        value: "87%",
        label: "Average Engagement",
        desc: "3.4x industry email average",
        icon: TrendingUp,
        color: "text-emerald-600",
        bgColor: "bg-emerald-50 border-emerald-100"
    },
    {
        value: "4.2x",
        label: "Faster Response Time",
        desc: "Automated 24/7 AI response",
        icon: Zap,
        color: "text-teal-600",
        bgColor: "bg-teal-50 border-teal-100"
    },
];

function Counter({ value }: { value: string }) {
    const [displayValue, setDisplayValue] = useState("0");
    const elementRef = useRef<HTMLSpanElement>(null);
    const requestRef = useRef<number | null>(null);
    const startTimeRef = useRef<number | null>(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    startTimeRef.current = null;
                    animateValue();
                } else {
                    if (requestRef.current) cancelAnimationFrame(requestRef.current);
                    setDisplayValue("0");
                }
            },
            { threshold: 0.1 }
        );

        if (elementRef.current) observer.observe(elementRef.current);
        return () => observer.disconnect();
    }, [value]);

    const animateValue = () => {
        const match = value.match(/^(\D*)([\d.]+)(\D*)$/);
        if (!match) {
            setDisplayValue(value);
            return;
        }

        const [, prefix, numberStr, suffix] = match;
        const targetNumber = parseFloat(numberStr);
        const duration = 2000;

        const update = (currentTime: number) => {
            if (startTimeRef.current === null) startTimeRef.current = currentTime;
            const elapsed = currentTime - startTimeRef.current;
            const progress = Math.min(elapsed / duration, 1);
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            const currentNumber = targetNumber * easeOutQuart;
            const decimals = (numberStr.split('.')[1] || '').length;
            const formattedNumber = currentNumber.toFixed(decimals);

            setDisplayValue(`${prefix}${formattedNumber}${suffix}`);

            if (progress < 1) {
                requestRef.current = requestAnimationFrame(update);
            } else {
                setDisplayValue(value);
            }
        };

        requestRef.current = requestAnimationFrame(update);
    };

    return <span ref={elementRef}>{displayValue}</span>;
}

export default function Stats() {
    return (
        <section className="bg-slate-50/70 py-24 sm:py-32 relative overflow-hidden border-t border-slate-200/60">
            {/* Background Ambient Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-7xl h-96 pointer-events-none opacity-30">
                <div className="absolute top-0 left-1/4 w-80 h-80 bg-emerald-400/20 rounded-full blur-3xl" />
                <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl" />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Section Header */}
                <div className="text-center mb-16 lg:mb-20">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-widest mb-4 font-heading">
                        <Award size={13} className="text-emerald-600" />
                        <span>Metrics</span>
                    </div>
                    <h2 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 mb-6 tracking-tight">
                        Trusted by <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 bg-clip-text text-transparent">Growing Businesses</span>
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium">
                        Join thousands of high-performing teams that rely on Metapilot for their WhatsApp marketing automation.
                    </p>
                </div>

                {/* Metric Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {stats.map((stat, index) => {
                        const Icon = stat.icon;
                        return (
                            <div
                                key={index}
                                className="group relative bg-white p-8 border border-slate-200/90 rounded-3xl text-left transition-all duration-300 hover:border-emerald-500/40 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5"
                            >
                                <div className={`w-12 h-12 ${stat.bgColor} border rounded-2xl flex items-center justify-center ${stat.color} mb-6 group-hover:scale-110 transition-transform`}>
                                    <Icon size={24} />
                                </div>

                                <p className="font-heading text-4xl sm:text-5xl font-black text-slate-900 mb-2 tracking-tight">
                                    <Counter value={stat.value} />
                                </p>

                                <p className="text-xs font-bold text-slate-800 uppercase tracking-wider font-heading mb-1">
                                    {stat.label}
                                </p>
                                <p className="text-xs text-slate-400 font-medium">
                                    {stat.desc}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
