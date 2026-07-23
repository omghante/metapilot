"use client";

import { Template } from "@/types";
import { FileText, Image, Video, Type, Zap } from "lucide-react";

interface TemplatePreviewCardProps {
    template: Template;
}

export default function TemplatePreviewCard({ template }: TemplatePreviewCardProps) {
    const previewUrl = template.preview_image_with_vars || template.preview_image_without_vars;

    const typeBadge = (() => {
        const map: Record<string, { label: string; color: string }> = {
            marketing: { label: "Marketing", color: "bg-purple-100 text-purple-600" },
            utility: { label: "Utility", color: "bg-[#0059CF]/15 text-[#0059CF]" },
            authentication: { label: "Authentication", color: "bg-green-100 text-green-600" },
        };
        return map[template.template_type] || map.marketing;
    })();

    const mediaIcon = (() => {
        const t = (template.header_media_type || "none").toLowerCase();
        if (t === "image") return <Image size={12} />;
        if (t === "video") return <Video size={12} />;
        return null;
    })();

    return (
        <div className="mt-3 border border-gray-200 rounded-xl overflow-hidden bg-white animate-in fade-in duration-200">
            {/* Preview Image */}
            {previewUrl ? (
                <div className="relative bg-gray-50">
                    <img
                        src={previewUrl}
                        alt={`Preview of ${template.template_name}`}
                        className="w-full max-h-64 object-contain"
                        onError={(e) => {
                            (e.target as HTMLImageElement).style.display = "none";
                            const fallback = (e.target as HTMLImageElement).nextElementSibling;
                            if (fallback) (fallback as HTMLElement).style.display = "flex";
                        }}
                    />
                    {/* Hidden fallback shown on img error */}
                    <div className="hidden items-center justify-center py-8 text-gray-400">
                        <div className="text-center">
                            <FileText size={32} className="mx-auto mb-2 opacity-50" />
                            <p className="text-xs">Preview image unavailable</p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex items-center justify-center py-8 bg-gray-50 text-gray-400">
                    <div className="text-center">
                        <FileText size={32} className="mx-auto mb-2 opacity-50" />
                        <p className="text-xs">No preview available</p>
                    </div>
                </div>
            )}

            {/* Template Info Bar */}
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                    <span className={`shrink-0 inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-full ${typeBadge.color}`}>
                        {typeBadge.label}
                    </span>
                    <span className="text-xs text-gray-500 truncate">{template.language || "en"}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {mediaIcon && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                            {mediaIcon}
                        </span>
                    )}
                    {template.has_variables && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                            <Type size={10} /> Vars
                        </span>
                    )}
                    {template.has_buttons && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                            <Zap size={10} /> Btns
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
