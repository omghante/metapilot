"use client";

import { useState, useRef, useEffect, ReactNode } from "react";
import { createPortal } from "react-dom";

interface TooltipProps {
    children: ReactNode;
    content: string;
    position?: "top" | "bottom" | "left" | "right";
    delay?: number;
    disabled?: boolean;
}

export default function Tooltip({
    children,
    content,
    position = "right",
    delay = 300,
    disabled = false
}: TooltipProps) {
    const [visible, setVisible] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const triggerRef = useRef<HTMLDivElement>(null);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        return () => setMounted(false);
    }, []);

    const showTooltip = () => {
        if (disabled) return;
        timeoutRef.current = setTimeout(() => {
            if (triggerRef.current) {
                const rect = triggerRef.current.getBoundingClientRect();
                let top = 0, left = 0;

                switch (position) {
                    case "top":
                        top = rect.top - 8;
                        left = rect.left + rect.width / 2;
                        break;
                    case "bottom":
                        top = rect.bottom + 8;
                        left = rect.left + rect.width / 2;
                        break;
                    case "left":
                        top = rect.top + rect.height / 2;
                        left = rect.left - 8;
                        break;
                    case "right":
                        top = rect.top + rect.height / 2;
                        left = rect.right + 12;
                        break;
                }

                setCoords({ top, left });
                setVisible(true);
            }
        }, delay);
    };

    const hideTooltip = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        setVisible(false);
    };

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    const getTransformClasses = () => {
        switch (position) {
            case "top":
                return "-translate-x-1/2 -translate-y-full";
            case "bottom":
                return "-translate-x-1/2";
            case "left":
                return "-translate-x-full -translate-y-1/2";
            case "right":
                return "-translate-y-1/2";
        }
    };

    const tooltipContent = visible && content && mounted && (
        createPortal(
            <div
                className={`fixed z-[9999] px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg whitespace-nowrap pointer-events-none ${getTransformClasses()}`}
                style={{
                    top: coords.top,
                    left: coords.left,
                }}
                role="tooltip"
            >
                {content}
                {/* Arrow */}
                <div
                    className={`absolute w-2 h-2 bg-gray-900 rotate-45 ${position === "right" ? "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2" :
                        position === "left" ? "right-0 top-1/2 translate-x-1/2 -translate-y-1/2" :
                            position === "top" ? "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2" :
                                "top-0 left-1/2 -translate-x-1/2 -translate-y-1/2"
                        }`}
                />
            </div>,
            document.body
        )
    );

    return (
        <>
            <div
                ref={triggerRef}
                className="inline-flex"
                onMouseEnter={showTooltip}
                onMouseLeave={hideTooltip}
            >
                {children}
            </div>
            {tooltipContent}
        </>
    );
}
