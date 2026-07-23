"use client";

/**
 * TemplatePreviewModal
 *
 * Shared WhatsApp-style template preview panel.
 * Extracted from the Templates page so the same preview can be reused
 * anywhere (e.g. the Campaign "Add Message" form).
 *
 * Features:
 * - Typing animation on open (1.5 s)
 * - Variable dummy-data on hover / original `{{var}}` on hover-out
 * - Carousel left/right navigation with smooth scroll
 * - Buttons rendered as links (URL type) or plain text
 * - Optional business-profile picture in the WhatsApp header
 */

import { useState, useEffect, useRef } from "react";
import {
  ChevronLeft, ChevronRight, Globe, FileText, Video,
} from "lucide-react";
import { Template } from "@/types";

// ---------------------------------------------------------------------------
// Variable replacement helpers (identical to templates page)
// ---------------------------------------------------------------------------

const NUMBERED_VARIABLE_DEFAULTS: Record<string, string> = {
  "1": "John",
  "2": "valued customer",
  "3": "your order #1234",
  "4": "25 Feb 2026",
  "5": "₹5,000",
  "6": "10:00 AM",
  "7": "Thank you",
  "8": "our team",
};

const NAMED_VARIABLE_DEFAULTS: Record<string, string> = {
  name: "John Doe",
  first_name: "John",
  last_name: "Doe",
  email: "john@example.com",
  phone: "+91 98765 43210",
  company: "Curlshell Pvt Ltd",
  organization: "Curlshell Pvt Ltd",
  school: "Springfield Academy",
  college: "MIT University",
  address: "123 Main Street, Mumbai",
  city: "Mumbai",
  date: new Date().toLocaleDateString("en-IN"),
  time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
  amount: "₹5,000",
  order_id: "#ORD-1234",
  product: "Premium Plan",
  url: "https://curlshell.com",
  link: "https://curlshell.com",
};

function replaceVariablesWithDefaults(
  text: string,
  user: any,
  liveParams?: string[]
): { replaced: string; hasVars: boolean } {
  let hasVars = false;
  const replaced = text.replace(/\{\{([^}]+)\}\}/g, (match, varName: string) => {
    hasVars = true;
    const trimmed = varName.trim();
    if (/^\d+$/.test(trimmed)) {
      const idx = parseInt(trimmed) - 1;
      // Prefer the live value typed by the user in the form
      if (liveParams && idx >= 0 && liveParams[idx] !== undefined && liveParams[idx].trim() !== '') {
        return liveParams[idx];
      }
      if (trimmed === "1" && user?.first_name) return user.first_name;
      return NUMBERED_VARIABLE_DEFAULTS[trimmed] || `Value ${trimmed}`;
    }
    const lower = trimmed.toLowerCase();
    if ((lower === "name" || lower === "full_name") && user?.full_name) return user.full_name;
    if (lower === "first_name" && user?.first_name) return user.first_name;
    if (lower === "last_name" && user?.last_name) return user.last_name;
    if (lower === "email" && user?.email) return user.email;
    if (lower === "phone" && user?.phone) return user.phone;
    if (
      (lower === "company" || lower === "organization") &&
      (user?.tenant_name || user?.agency_name)
    ) {
      return user.tenant_name || user.agency_name;
    }
    if (NAMED_VARIABLE_DEFAULTS[lower]) return NAMED_VARIABLE_DEFAULTS[lower];
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).replace(/_/g, " ");
  });
  return { replaced, hasVars };
}

function TemplateText({
  text,
  user,
  liveParams,
  className,
}: {
  text: string;
  user: any;
  liveParams?: string[];
  className?: string;
}) {
  const { replaced, hasVars } = replaceVariablesWithDefaults(text, user, liveParams);
  if (!hasVars) return <span className={className}>{text}</span>;

  const originalSegments: React.ReactNode[] = [];
  let lastIndex = 0;
  const regex = /\{\{([^}]+)\}\}/g;
  let m;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > lastIndex) originalSegments.push(text.slice(lastIndex, m.index));
    originalSegments.push(
      <span
        key={m.index}
        className="bg-[#E1F5FE] text-[#0288D1] rounded px-0.5 font-medium text-[13px]"
      >
        {`{{${m[1]}}}`}
      </span>
    );
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < text.length) originalSegments.push(text.slice(lastIndex));

  return (
    <span className={`group/var relative cursor-default ${className || ""}`}>
      <span className="group-hover/var:hidden">{replaced}</span>
      <span className="hidden group-hover/var:inline">{originalSegments}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface TemplatePreviewModalProps {
  /** The template to preview. Pass null to keep the modal closed. */
  template: Template | null;
  /** Close callback */
  onClose: () => void;
  /** Current user (for personalised variable defaults) */
  user: any;
  /** Optional business profile (for the WA header avatar + name) */
  businessProfile?: { profile_picture_url?: string; display_name?: string } | null;
  /** Live header media URL from the Add Message form */
  liveHeaderUrl?: string;
  /** Live body variable values (index 0 = {{1}}) from the Add Message form */
  liveBodyParams?: string[];
  /** Live carousel card data from the Add Message form */
  liveCardsJson?: Array<{ header?: { type?: string; url?: string }; bodyParams?: string[] }>;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function TemplatePreviewModal({
  template,
  onClose,
  user,
  businessProfile,
  liveHeaderUrl,
  liveBodyParams,
  liveCardsJson,
}: TemplatePreviewModalProps) {
  const [isTyping, setIsTyping] = useState(false);
  const [carouselCardIndex, setCarouselCardIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  // Trigger typing animation every time a new template is shown
  useEffect(() => {
    if (!template) return;
    setIsTyping(true);
    setCarouselCardIndex(0);
    const t = setTimeout(() => setIsTyping(false), 1500);
    return () => clearTimeout(t);
  }, [template]);

  if (!template) return null;

  const components: any[] = template.components || [];
  const header = components.find((c) => c.type === "HEADER");
  const body = components.find((c) => c.type === "BODY");
  const footer = components.find((c) => c.type === "FOOTER");
  const buttons = components.find((c) => c.type === "BUTTONS");
  const carousel = components.find((c) => c.type === "CAROUSEL");

  const displayName =
    businessProfile?.display_name ||
    user?.tenant_name ||
    user?.agency_name ||
    "Business Name";

  const scrollToCard = (index: number) => {
    const cards = (carousel as any)?.cards || [];
    const clamped = Math.max(0, Math.min(index, cards.length - 1));
    setCarouselCardIndex(clamped);
    if (carouselRef.current) {
      const cardWidth = 260;
      const gap = 8;
      carouselRef.current.scrollTo({
        left: clamped * (cardWidth + gap),
        behavior: "smooth",
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-end bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#EFEAE2] h-full shadow-2xl flex flex-col relative animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* WhatsApp Header */}
        <div className="bg-[#F0F2F5] px-4 py-3 flex items-center gap-3 border-l border-gray-200 z-10">
          <button
            onClick={onClose}
            className="text-[#54656F] hover:text-[#111B21] transition-colors"
          >
            <ChevronLeft size={24} />
          </button>
          <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
            {businessProfile?.profile_picture_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={businessProfile.profile_picture_url}
                alt="Business"
                className="w-full h-full object-cover"
              />
            ) : (
              <FileText size={20} className="text-white" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-[16px] font-normal text-[#111B21] truncate">{displayName}</h3>
            <p className="text-[13px] text-[#667781] truncate">
              {(template.template_name || "")
                .replace(/_/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase())}
            </p>
          </div>
        </div>

        {/* WhatsApp Wallpaper */}
        <div
          className="absolute inset-0 top-[64px] z-0 opacity-40 pointer-events-none"
          style={{
            backgroundImage:
              'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")',
            backgroundRepeat: "repeat",
            backgroundSize: "400px",
          }}
        />

        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 z-10 flex flex-col items-center gap-1.5">
          {/* Date bubble */}
          <div className="bg-white/90 text-[#54656F] text-[11px] px-3 py-1 rounded-lg uppercase tracking-wide shadow-sm font-medium mt-2">
            {new Date().toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })}
          </div>

          {/* E2E encryption bubble */}
          <div className="bg-[#FFEECD] text-[#54656F] text-[11.5px] px-4 py-2.5 rounded-lg shadow-sm flex items-center gap-2 text-center leading-[1.4] font-medium max-w-[95%]">
            <svg
              viewBox="0 0 10 12"
              height="12"
              width="10"
              preserveAspectRatio="xMidYMid meet"
              className="flex-shrink-0 text-[#8696A0]"
            >
              <path
                d="M5.00847986,1.6 C6.38255462,1.6 7.50937014,2.67435859 7.5940156,4.02703389 L7.59911976,4.1906399 L7.599,5.462 L7.75719976,5.46214385 C8.34167974,5.46214385 8.81591972,5.94158383 8.81591972,6.53126381 L8.81591972,9.8834238 C8.81591972,10.4731038 8.34167974,10.9525438 7.75719976,10.9525438 L2.25767996,10.9525438 C1.67527998,10.9525438 1.2,10.4731038 1.2,9.8834238 L1.2,6.53126381 C1.2,5.94158383 1.67423998,5.46214385 2.25767996,5.46214385 L2.416,5.462 L2.41679995,4.1906399 C2.41679995,2.81636129 3.49135449,1.68973395 4.84478101,1.60510326 L5.00847986,1.6 Z M5.00847986,2.84799995 C4.31163824,2.84799995 3.73624912,3.38200845 3.6709675,4.06160439 L3.6647999,4.1906399 L3.663,5.462 L6.35,5.462 L6.35111981,4.1906399 C6.35111981,3.53817142 5.88169076,2.99180999 5.26310845,2.87228506 L5.13749818,2.85416626 L5.00847986,2.84799995 Z"
                fill="currentColor"
              />
            </svg>
            <span>
              Messages and calls are end-to-end encrypted. Only people in this chat can read,
              listen to, or share them. Click to learn more.
            </span>
          </div>

          {/* Metapilot branding bubble */}
          <div className="bg-[#FFEECD] text-[#54656F] text-[11.5px] px-4 py-2.5 rounded-lg shadow-sm text-center leading-[1.4] font-medium max-w-[95%] mb-0.5">
            <span>Metapilot — A reliable platform to send WhatsApp messages.</span>
          </div>

          {/* Dynamic Message Bubble */}
          <div className="w-full flex justify-start pl-2">
            <div className="relative bg-white rounded-[7.5px] rounded-tl-none shadow-[0_1px_0.5px_rgba(11,20,26,.13)] max-w-[85%] mb-0.5">
              {/* Left arrow tail */}
              <svg
                viewBox="0 0 8 13"
                width="8"
                height="13"
                className="absolute top-0 -left-[8px] text-white"
              >
                <path fill="currentColor" d="M0 0 L8 0 L8 13 Z" />
              </svg>

              {isTyping ? (
                <div className="px-[14px] py-[14px] flex items-center justify-center gap-[4px] min-w-[56px] h-[40px]">
                  <style
                    dangerouslySetInnerHTML={{
                      __html: `
                        @keyframes typing_horizontal_wave {
                          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
                          30% { transform: translateY(-4px); opacity: 1; }
                        }
                        .dot-wave { animation: typing_horizontal_wave 1.4s infinite ease-in-out; }
                        .dot-wave:nth-child(1) { animation-delay: 0s; }
                        .dot-wave:nth-child(2) { animation-delay: 0.2s; }
                        .dot-wave:nth-child(3) { animation-delay: 0.4s; }
                      `,
                    }}
                  />
                  <div className="w-[6.5px] h-[6.5px] bg-[#8696A0] rounded-full dot-wave" />
                  <div className="w-[6.5px] h-[6.5px] bg-[#8696A0] rounded-full dot-wave" />
                  <div className="w-[6.5px] h-[6.5px] bg-[#8696A0] rounded-full dot-wave" />
                </div>
              ) : (
                <>
                  {/* Header: image — prefer live URL from form, fall back to Meta example */}
                  {header?.format === "IMAGE" && (liveHeaderUrl || header.example?.header_handle?.[0]) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={liveHeaderUrl || header.example.header_handle[0]}
                      alt="Header"
                      className="w-full h-auto rounded-tr-[7.5px]"
                    />
                  )}
                  {/* Header: video — show player if live URL provided, otherwise placeholder */}
                  {header?.format === "VIDEO" && (
                    liveHeaderUrl ? (
                      <video
                        src={liveHeaderUrl}
                        controls
                        className="w-full h-[180px] rounded-tr-[7.5px] object-cover bg-black"
                      />
                    ) : (
                      <div className="w-full h-[180px] bg-gray-200 rounded-tr-[7.5px] flex items-center justify-center text-gray-400">
                        <Video size={32} />
                      </div>
                    )
                  )}

                  {/* Text content */}
                  <div className="px-[9px] pt-[6px] pb-[8px] pl-[10px] relative flex flex-col min-w-[120px]">
                    {header?.format === "TEXT" && header.text && (
                      <div className="text-[#111B21] text-[15px] font-bold mb-[2px] leading-[21px] break-words pr-2">
                        <TemplateText text={header.text} user={user} />
                      </div>
                    )}
                    {body?.text && (
                      <div className="text-[#111B21] text-[15px] leading-[20px] font-normal whitespace-pre-wrap break-words mt-0.5">
                        <TemplateText text={body.text} user={user} liveParams={liveBodyParams} />
                        <span className="inline-block w-[40px]" />
                      </div>
                    )}
                    {footer?.text && (
                      <div className="text-[#8696A0] text-[13px] font-normal mt-[3px] leading-[18px] break-words">
                        <TemplateText text={footer.text} user={user} />
                        <span className="inline-block w-[40px]" />
                      </div>
                    )}
                    <div className="text-[#8696A0] text-[11px] font-medium leading-[15px] absolute bottom-[4px] right-[7px]">
                      {new Date().toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>

                  {/* Buttons */}
                  {buttons?.buttons && buttons.buttons.length > 0 && (
                    <div className="border-t border-gray-200 flex flex-col mt-0.5">
                      {buttons.buttons.map((btn: any, idx: number) => {
                        const baseClass =
                          "w-full text-center py-[10px] text-[#00A884] font-medium text-[14.5px] border-b border-gray-200 last:border-b-0 px-4 hover:bg-gray-50/50 transition-colors cursor-pointer truncate flex items-center justify-center gap-1.5";
                        if (btn.type === "URL" && btn.url) {
                          return (
                            <a
                              key={idx}
                              href={btn.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={baseClass}
                            >
                              <Globe size={14} className="opacity-70" />
                              {btn.text}
                            </a>
                          );
                        }
                        return (
                          <div key={idx} className={baseClass}>
                            {btn.text}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Carousel cards */}
          {!isTyping && carousel && Array.isArray((carousel as any).cards) && (carousel as any).cards.length > 0 && (() => {
            const cards = (carousel as any).cards;
            const cardWidth = 260;

            return (
              <div className="w-full pl-2 relative mt-1">
                {carouselCardIndex > 0 && (
                  <button
                    onClick={() => scrollToCard(carouselCardIndex - 1)}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-gray-50 transition-colors border border-gray-200"
                  >
                    <ChevronLeft size={16} className="text-[#54656F]" />
                  </button>
                )}
                {carouselCardIndex < cards.length - 1 && (
                  <button
                    onClick={() => scrollToCard(carouselCardIndex + 1)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-gray-50 transition-colors border border-gray-200"
                  >
                    <ChevronRight size={16} className="text-[#54656F]" />
                  </button>
                )}

                <div
                  ref={carouselRef}
                  className="flex gap-2 overflow-x-hidden scroll-smooth pb-2"
                  style={{ scrollSnapType: "x mandatory" }}
                >
                  {cards.map((card: any, cardIdx: number) => {
                    const cardHeader = card.components?.find((c: any) => c.type === "HEADER");
                    const cardBody = card.components?.find((c: any) => c.type === "BODY");
                    const cardButtons = card.components?.find((c: any) => c.type === "BUTTONS");

                    return (
                      <div
                        key={cardIdx}
                        className="flex-shrink-0 bg-white rounded-[7.5px] shadow-[0_1px_0.5px_rgba(11,20,26,.13)] flex flex-col overflow-hidden"
                        style={{ width: `${cardWidth}px`, scrollSnapAlign: "start" }}
                      >
                        {cardHeader?.format === "IMAGE" && (liveCardsJson?.[cardIdx]?.header?.url || cardHeader.example?.header_handle?.[0]) && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={liveCardsJson?.[cardIdx]?.header?.url || cardHeader.example.header_handle[0]}
                            alt={`Card ${cardIdx + 1}`}
                            className="w-full h-[160px] object-cover"
                          />
                        )}
                        {cardHeader?.format === "VIDEO" && (
                          liveCardsJson?.[cardIdx]?.header?.url ? (
                            <video
                              src={liveCardsJson[cardIdx].header!.url}
                              controls
                              className="w-full h-[160px] object-cover bg-black"
                            />
                          ) : (
                            <div className="w-full h-[160px] bg-gray-200 flex items-center justify-center text-gray-400">
                              <Video size={28} />
                            </div>
                          )
                        )}
                        {cardBody?.text && (
                          <div className="px-[9px] py-[7px] text-[#111B21] text-[14.5px] leading-[19px] font-normal break-words flex-1">
                            <TemplateText text={cardBody.text} user={user} liveParams={liveCardsJson?.[cardIdx]?.bodyParams} />
                          </div>
                        )}
                        {cardButtons?.buttons && cardButtons.buttons.length > 0 && (
                          <div className="border-t border-gray-200 mt-auto">
                            {cardButtons.buttons.map((btn: any, btnIdx: number) => {
                              if (btn.type === "URL" && btn.url) {
                                return (
                                  <a
                                    key={btnIdx}
                                    href={btn.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full text-center py-[9px] text-[#00A884] font-medium text-[14px] flex items-center justify-center gap-1.5 hover:bg-gray-50/50 transition-colors cursor-pointer"
                                  >
                                    <Globe size={12} className="opacity-70" />
                                    {btn.text}
                                  </a>
                                );
                              }
                              return (
                                <div
                                  key={btnIdx}
                                  className="w-full text-center py-[9px] text-[#00A884] font-medium text-[14px] flex items-center justify-center gap-1.5"
                                >
                                  {btn.text}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
