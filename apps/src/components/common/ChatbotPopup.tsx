"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
    MessageSquare,
    Send,
    X,
    ChevronRight,
    Sparkles,
    ArrowUp,
} from "lucide-react";
import {
    chatbotService,
    ChatbotMessage,
    quickActions,
} from "@/services/chatbot";
import { logger } from "@/lib/utils/logger";

interface ChatbotPopupProps {
    className?: string;
}

// Corner positions
type Corner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';

const cornerPositions: Record<Corner, { x: string; y: string }> = {
    'bottom-left': { x: 'left-6', y: 'bottom-6' },
    'bottom-right': { x: 'right-6', y: 'bottom-6' },
    'top-left': { x: 'left-6', y: 'top-6' },
    'top-right': { x: 'right-6', y: 'top-6' },
};

export default function ChatbotPopup({ className = "" }: ChatbotPopupProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatbotMessage[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);
    const [corner, setCorner] = useState<Corner>('bottom-left');
    const [isDragging, setIsDragging] = useState(false);
    const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    // Load saved corner preference
    useEffect(() => {
        const savedCorner = localStorage.getItem('chatbot-corner') as Corner;
        if (savedCorner && cornerPositions[savedCorner]) {
            setCorner(savedCorner);
        }
    }, []);

    // Save corner preference
    const saveCorner = useCallback((newCorner: Corner) => {
        setCorner(newCorner);
        localStorage.setItem('chatbot-corner', newCorner);
    }, []);

    // Calculate nearest corner based on position
    const getNearestCorner = useCallback((x: number, y: number): Corner => {
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;

        const isLeft = x < windowWidth / 2;
        const isTop = y < windowHeight / 2;

        if (isTop && isLeft) return 'top-left';
        if (isTop && !isLeft) return 'top-right';
        if (!isTop && isLeft) return 'bottom-left';
        return 'bottom-right';
    }, []);

    // Handle drag start
    const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        if (isOpen) return;

        setIsDragging(true);
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
        setDragPosition({ x: clientX, y: clientY });
    }, [isOpen]);

    // Handle drag move
    const handleDragMove = useCallback((e: MouseEvent | TouchEvent) => {
        if (!isDragging) return;

        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
        setDragPosition({ x: clientX, y: clientY });
    }, [isDragging]);

    // Handle drag end
    const handleDragEnd = useCallback(() => {
        if (!isDragging || !dragPosition) return;

        const newCorner = getNearestCorner(dragPosition.x, dragPosition.y);
        saveCorner(newCorner);
        setIsDragging(false);
        setDragPosition(null);
    }, [isDragging, dragPosition, getNearestCorner, saveCorner]);

    // Add global event listeners for drag
    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleDragMove);
            window.addEventListener('mouseup', handleDragEnd);
            window.addEventListener('touchmove', handleDragMove);
            window.addEventListener('touchend', handleDragEnd);

            return () => {
                window.removeEventListener('mousemove', handleDragMove);
                window.removeEventListener('mouseup', handleDragEnd);
                window.removeEventListener('touchmove', handleDragMove);
                window.removeEventListener('touchend', handleDragEnd);
            };
        }
    }, [isDragging, handleDragMove, handleDragEnd]);

    // Scroll to bottom when new messages arrive
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages]);

    // Focus input when popup opens
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    const handleSendMessage = async (messageText?: string) => {
        const text = messageText || inputValue.trim();
        if (!text || isLoading) return;

        setHasInteracted(true);
        setInputValue("");

        // Add user message
        const userMessage = chatbotService.createUserMessage(text);
        setMessages((prev) => [...prev, userMessage]);
        setIsLoading(true);

        try {
            const response = await chatbotService.sendMessage(text);
            const assistantMessage = chatbotService.createAssistantMessage(
                response.answer
            );
            setMessages((prev) => [...prev, assistantMessage]);
        } catch (error) {
            logger.error("Failed to get response:", error);
            const errorMessage = chatbotService.createAssistantMessage(
                "I'm sorry, I couldn't process your request. Please try again."
            );
            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleQuickAction = (message: string) => {
        handleSendMessage(message);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const toggleOpen = () => {
        if (!isDragging) {
            setIsOpen(!isOpen);
        }
    };

    const handleClose = () => {
        setIsOpen(false);
    };

    // Get button style based on dragging state
    const getButtonStyle = () => {
        if (isDragging && dragPosition) {
            return {
                position: 'fixed' as const,
                left: `${dragPosition.x - 28}px`,
                top: `${dragPosition.y - 28}px`,
                transform: 'none',
                cursor: 'grabbing',
            };
        }
        return {};
    };

    // Get popup position class based on corner
    const getPopupPositionClass = () => {
        const pos = cornerPositions[corner];
        return `${pos.x} ${pos.y}`;
    };

    return (
        <>
            {/* Floating Button - Icon Only, Draggable to Corners */}
            <button
                ref={buttonRef}
                onClick={toggleOpen}
                onMouseDown={handleDragStart}
                onTouchStart={handleDragStart}
                style={getButtonStyle()}
                className={`fixed ${!isDragging ? `${cornerPositions[corner].x} ${cornerPositions[corner].y}` : ''} z-50 w-14 h-14 bg-[#0059CF] text-white rounded-full hover:bg-[#004ab3] hover:scale-105 transition-all duration-300 flex items-center justify-center ${isDragging ? 'scale-110 opacity-90' : ''} ${isOpen ? "scale-0 opacity-0 pointer-events-none" : "scale-100 opacity-100"
                    } ${className}`}
                aria-label="Open chat assistant"
                title="Drag to move, click to open"
            >
                <Sparkles size={24} className="text-white" />
            </button>


            {/* Chat Popup */}
            {isOpen && (
                <div
                    ref={popupRef}
                    className={`fixed ${cornerPositions[corner].x} ${cornerPositions[corner].y} z-50 w-[360px] max-w-[calc(100vw-48px)] bg-white rounded-2xl border border-blue-200 overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-300`}
                    style={{
                        maxHeight: "min(480px, calc(100vh - 100px))",
                    }}
                >
                    {/* Header */}
                    <div className="px-4 py-3 bg-white border-b border-blue-200">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 bg-[#0059CF]/15 rounded-lg flex items-center justify-center">
                                    <MessageSquare size={16} className="text-[#0059CF]" />
                                </div>
                                <div>
                                    <h3 className="font-medium text-sm text-gray-900">Metapilot AI</h3>
                                    <p className="text-xs text-gray-500">Platform Assistant</p>
                                </div>
                            </div>
                            <button
                                onClick={handleClose}
                                className="p-1.5 hover:bg-gray-100 rounded-lg transition text-gray-400 hover:text-gray-600"
                                aria-label="Close chat"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Chat Body */}
                    <div
                        className="flex flex-col overflow-hidden"
                        style={{ height: "calc(min(480px, calc(100vh - 100px)) - 60px)" }}
                    >
                        {/* Messages Area */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-4">
                            {!hasInteracted ? (
                                /* Welcome Screen */
                                <div className="text-center py-6">
                                    {/* Bot Avatar */}
                                    <div className="w-16 h-16 mx-auto mb-4 bg-[#0059CF] rounded-2xl flex items-center justify-center border border-[#0059CF]/20">
                                        <Sparkles size={28} className="text-white" />
                                    </div>

                                    {/* Greeting */}
                                    <h2 className="text-xl font-semibold text-gray-900 mb-1">
                                        Hello!
                                    </h2>
                                    <p className="text-gray-500 text-sm mb-6">
                                        How can I help you today?
                                    </p>

                                    {/* Quick Actions */}
                                    <div className="space-y-2">
                                        {quickActions.map((action) => (
                                            <button
                                                key={action.id}
                                                onClick={() => handleQuickAction(action.message)}
                                                className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-xl transition group"
                                            >
                                                <ChevronRight
                                                    size={16}
                                                    className="text-blue-500 flex-shrink-0 group-hover:translate-x-0.5 transition-transform"
                                                />
                                                <span>{action.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                /* Message History */
                                <>
                                    {messages.map((message) => (
                                        <div
                                            key={message.id}
                                            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"
                                                }`}
                                        >
                                            <div
                                                className={`max-w-[85%] ${message.role === "user"
                                                    ? "bg-[#0059CF] text-white rounded-2xl rounded-br-md"
                                                    : "bg-gray-100 text-gray-800 rounded-2xl rounded-bl-md"
                                                    } px-4 py-3 text-sm leading-relaxed`}
                                            >
                                                {message.role === "assistant" && (
                                                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-200">
                                                        <div className="w-5 h-5 bg-[#0059CF] rounded-md flex items-center justify-center">
                                                            <Sparkles size={10} className="text-white" />
                                                        </div>
                                                        <span className="text-xs font-medium text-gray-500">
                                                            Metapilot AI
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="whitespace-pre-wrap">{message.content}</div>
                                            </div>
                                        </div>
                                    ))}

                                    {/* Typing Indicator */}
                                    {isLoading && (
                                        <div className="flex justify-start">
                                            <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-5 h-5 bg-[#0059CF] rounded-md flex items-center justify-center">
                                                        <Sparkles size={10} className="text-white" />
                                                    </div>
                                                    <div className="flex gap-1">
                                                        <span className="w-2 h-2 bg-gray-400 rounded-full typing-dot" />
                                                        <span className="w-2 h-2 bg-gray-400 rounded-full typing-dot" />
                                                        <span className="w-2 h-2 bg-gray-400 rounded-full typing-dot" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div ref={messagesEndRef} />
                                </>
                            )}
                        </div>

                        {/* Input Area */}
                        <div className="flex-shrink-0 p-4 border-t border-gray-100 bg-white">
                            <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                    <input
                                        ref={inputRef}
                                        type="text"
                                        value={inputValue}
                                        onChange={(e) => setInputValue(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Ask AI anything..."
                                        className="w-full px-4 py-3 pr-12 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition placeholder:text-gray-400"
                                        disabled={isLoading}
                                    />
                                    <button
                                        onClick={() => handleSendMessage()}
                                        disabled={!inputValue.trim() || isLoading}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-[#0059CF] text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#004ab3] transition"
                                        aria-label="Send message"
                                    >
                                        <ArrowUp size={16} />
                                    </button>
                                </div>
                            </div>
                            <p className="text-[10px] text-gray-400 text-center mt-2">
                                Metapilot AI can make mistakes. Double-check important info.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
