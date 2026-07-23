"use client";

import React from "react";
import { ChevronLeft, FileText } from "lucide-react";

interface PhoneMockupProps {
    /** Display name shown in the WhatsApp header */
    businessName: string;
    /** Profile picture URL; a fallback icon is shown when absent */
    profilePictureUrl?: string | null;
    /** Chat content rendered inside the scrollable message area */
    children: React.ReactNode;
    /** Extra classes on the outermost wrapper */
    className?: string;
}

/**
 * Realistic CSS-only iPhone 15 device frame (290×628px, ~75% scale)
 * with an embedded WhatsApp chat UI.
 * The `children` prop is rendered inside the scrollable chat area.
 */
export default function PhoneMockup({
    businessName,
    profilePictureUrl,
    children,
    className = "",
}: PhoneMockupProps) {
    return (
        <div className={`flex-1 flex items-center justify-center min-h-0 ${className}`}>
            {/* Phone Shell — Standard iPhone 15 size (290×628px) */}
            <div className="relative" style={{ width: 290, height: 628 }}>
                {/* Side Buttons - Left (Volume) */}
                <div className="absolute -left-[2.5px] top-[100px] w-[3px] h-[28px] bg-[#2d2d2d] rounded-l-sm" />
                <div className="absolute -left-[2.5px] top-[140px] w-[3px] h-[28px] bg-[#2d2d2d] rounded-l-sm" />
                {/* Side Button - Right (Power) */}
                <div className="absolute -right-[2.5px] top-[120px] w-[3px] h-[40px] bg-[#2d2d2d] rounded-r-sm" />

                {/* Phone Body */}
                <div
                    className="w-full h-full rounded-[2.6rem] bg-[#1a1a1a] p-[9px] flex flex-col"
                    style={{
                        boxShadow:
                            "0 20px 50px rgba(0,0,0,0.25), inset 0 0 0 1px rgba(255,255,255,0.06)",
                    }}
                >
                    {/* Screen */}
                    <div className="w-full flex-1 rounded-[2rem] overflow-hidden flex flex-col bg-[#EFEAE2] relative">
                        {/* Dynamic Island */}
                        <div className="absolute top-[6px] left-1/2 -translate-x-1/2 w-[30%] h-[3.5%] bg-black rounded-full z-30" />

                        {/* Status Bar */}
                        <div className="h-[44px] bg-[#008069] flex items-end justify-between px-6 pb-1 flex-shrink-0 z-20">
                            <span className="text-white text-[11px] font-semibold">
                                {new Date().toLocaleTimeString("en-US", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    hour12: false,
                                })}
                            </span>
                            <div className="flex items-center gap-[5px]">
                                <svg width="14" height="10" viewBox="0 0 16 12" fill="white">
                                    <path
                                        d="M1 9h2v3H1zM5 6h2v6H5zM9 3h2v9H9zM13 0h2v12h-2z"
                                        fillOpacity=".95"
                                    />
                                </svg>
                                <svg width="13" height="10" viewBox="0 0 24 24" fill="white">
                                    <path
                                        d="M1 9l2 2c5.52-5.52 14.45-5.52 19.97 0l2-2C18.27 2.27 7.72 2.27 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z"
                                        fillOpacity=".95"
                                    />
                                </svg>
                                <svg width="18" height="10" viewBox="0 0 25 12" fill="white">
                                    <rect
                                        x="0"
                                        y="1"
                                        width="20"
                                        height="10"
                                        rx="2"
                                        fillOpacity=".25"
                                        stroke="white"
                                        strokeOpacity=".4"
                                        strokeWidth="1"
                                    />
                                    <rect x="1.5" y="2.5" width="15" height="7" rx="1" fillOpacity=".95" />
                                    <rect x="21" y="4" width="2" height="4" rx="0.5" fillOpacity=".3" />
                                </svg>
                            </div>
                        </div>

                        {/* WhatsApp Header */}
                        <div className="bg-[#008069] px-3 pb-2.5 pt-0.5 flex items-center gap-2.5 flex-shrink-0 z-20">
                            <ChevronLeft size={20} className="text-white/80" />
                            <div className="w-[30px] h-[30px] bg-white/20 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                                {profilePictureUrl ? (
                                    <img
                                        src={profilePictureUrl}
                                        alt="Business"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <FileText size={13} className="text-white" />
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[13px] font-medium text-white truncate leading-tight">
                                    {businessName}
                                </p>
                                <p className="text-[10px] text-white/60 leading-tight">online</p>
                            </div>
                        </div>

                        {/* Chat Area */}
                        <div
                            className="flex-1 relative overflow-y-auto min-h-0"
                            style={{
                                backgroundImage:
                                    'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")',
                                backgroundRepeat: "repeat",
                                backgroundSize: "412px",
                            }}
                        >
                            <div className="absolute inset-0 bg-[#EFEAE2]/60" />

                            <div className="relative z-10 p-2.5 flex flex-col gap-1.5">
                                {/* Date bubble */}
                                <div className="self-center bg-white/90 text-[#54656F] text-[10px] px-2.5 py-[3px] rounded-md shadow-sm font-medium">
                                    {new Date().toLocaleDateString("en-GB", {
                                        day: "2-digit",
                                        month: "2-digit",
                                        year: "numeric",
                                    })}
                                </div>

                                {/* Encryption notice */}
                                <div className="self-center bg-[#FFEECD] text-[#54656F] text-[9.5px] px-2.5 py-1 rounded-md shadow-sm text-center font-medium max-w-[92%] leading-[1.4]">
                                    🔒 Messages and calls are end-to-end encrypted.
                                </div>

                                {/* Chat Content */}
                                {children}
                            </div>
                        </div>

                        {/* Input Bar */}
                        <div className="bg-[#F0F2F5] px-2.5 py-1.5 flex items-center gap-2 flex-shrink-0 z-20">
                            <div className="flex-1 h-[32px] bg-white rounded-full px-3 flex items-center">
                                <span className="text-[12px] text-[#8696A0]">Type a message</span>
                            </div>
                            <div className="w-[32px] h-[32px] bg-[#008069] rounded-full flex items-center justify-center flex-shrink-0">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="white">
                                    <path d="M1.101 21.757L23.8 12.028 1.101 2.3l.011 7.912 13.623 1.816-13.623 1.817-.011 7.912z" />
                                </svg>
                            </div>
                        </div>

                        {/* Home Indicator */}
                        <div className="h-[18px] bg-[#F0F2F5] flex items-center justify-center flex-shrink-0">
                            <div className="w-[100px] h-[4px] bg-black/20 rounded-full" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
