"use client";

import { useState, useEffect, useRef } from "react";
import {
    Bell,
    Check,
    CheckCheck,
    Info,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    X,
    Trash2
} from "lucide-react";
import Link from "next/link";
import {
    notificationService,
    Notification,
    NotificationType,
    formatTimeAgo,
    getNotificationColor
} from "@/services/notifications";
import { logger } from "@/lib/utils/logger";

interface NotificationPopupProps {
    isOpen: boolean;
    onClose: () => void;
    onCountChange?: (count: number) => void;
}

const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
        case 'info':
            return Info;
        case 'success':
            return CheckCircle2;
        case 'warning':
            return AlertTriangle;
        case 'error':
            return XCircle;
        default:
            return Info;
    }
};

export default function NotificationPopup({ isOpen, onClose, onCountChange }: NotificationPopupProps) {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const popupRef = useRef<HTMLDivElement>(null);

    // Fetch notifications on mount and when opened
    useEffect(() => {
        if (isOpen) {
            fetchNotifications();
        }
    }, [isOpen]);

    // Update count when notifications change
    useEffect(() => {
        const unreadCount = notifications.filter(n => !n.read).length;
        onCountChange?.(unreadCount);
    }, [notifications, onCountChange]);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen, onClose]);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const data = await notificationService.getNotifications();
            setNotifications(data);
        } catch (error) {
            logger.error("Failed to fetch notifications:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsRead = async (id: string) => {
        await notificationService.markAsRead(id);
        // Remove from list instead of just marking as read
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    const handleMarkAllAsRead = async () => {
        await notificationService.markAllAsRead();
        // Clear all notifications from the dropdown
        setNotifications([]);
    };

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        await notificationService.deleteNotification(id);
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    if (!isOpen) return null;

    // Only show unread notifications
    const unreadNotifications = notifications.filter(n => !n.read);
    const unreadCount = unreadNotifications.length;

    return (
        <div
            ref={popupRef}
            className="absolute right-0 top-full mt-2 w-96 bg-white rounded-2xl border border-gray-100 overflow-hidden z-50 animate-in slide-in-from-top-2 fade-in duration-200"
        >
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-slate-50 to-gray-50 border-b border-gray-100">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-[#0059CF]/15 rounded-lg flex items-center justify-center">
                            <Bell size={16} className="text-[#0059CF]" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900">Notifications</h3>
                            {unreadCount > 0 && (
                                <p className="text-xs text-gray-500">{unreadCount} unread</p>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                            <button
                                onClick={handleMarkAllAsRead}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0059CF] hover:bg-[#0059CF]/10 rounded-lg transition"
                            >
                                <CheckCheck size={14} />
                                Mark all read
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Notification List - Custom Scrollbar */}
            <div className="max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400" style={{ scrollbarWidth: 'thin', scrollbarColor: '#d1d5db transparent' }}>
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="w-6 h-6 border-2 border-[#0059CF] border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : unreadNotifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 px-6">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <Bell size={24} className="text-gray-400" />
                        </div>
                        <p className="text-gray-600 font-medium">No notifications</p>
                        <p className="text-sm text-gray-400 text-center mt-1">
                            You're all caught up! Check back later.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-50">
                        {unreadNotifications.map((notification) => {
                            const colors = getNotificationColor(notification.type);
                            const Icon = getNotificationIcon(notification.type);

                            const NotificationContent = (
                                <div
                                    className={`group relative px-5 py-4 hover:bg-gray-50 transition cursor-pointer ${!notification.read ? 'bg-[#0059CF]/10/30' : ''
                                        }`}
                                    onClick={() => !notification.read && handleMarkAsRead(notification.id)}
                                >
                                    {/* Unread indicator */}
                                    {!notification.read && (
                                        <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-[#0059CF]/100 rounded-full" />
                                    )}

                                    <div className="flex gap-3">
                                        {/* Icon */}
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${colors.bg}`}>
                                            <Icon size={18} className={colors.text} />
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className={`text-sm font-medium text-gray-900 truncate ${notification.read ? 'text-gray-600' : ''
                                                    }`}>
                                                    {notification.title}
                                                </p>
                                                <span className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0">
                                                    {formatTimeAgo(notification.time)}
                                                </span>
                                            </div>
                                            <p className={`text-sm mt-0.5 line-clamp-2 ${notification.read ? 'text-gray-400' : 'text-gray-600'
                                                }`}>
                                                {notification.message}
                                            </p>
                                        </div>

                                        {/* Delete button */}
                                        <button
                                            onClick={(e) => handleDelete(notification.id, e)}
                                            className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition flex-shrink-0"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            );

                            if (notification.link) {
                                return (
                                    <Link
                                        key={notification.id}
                                        href={notification.link}
                                        onClick={() => {
                                            handleMarkAsRead(notification.id);
                                            onClose();
                                        }}
                                    >
                                        {NotificationContent}
                                    </Link>
                                );
                            }

                            return <div key={notification.id}>{NotificationContent}</div>;
                        })}
                    </div>
                )}
            </div>

            {/* Footer */}
            {unreadNotifications.length > 0 && (
                <div className="px-5 py-3 bg-gray-50 border-t border-gray-100">
                    <Link
                        href="/dashboard/settings?tab=notifications"
                        onClick={onClose}
                        className="block w-full text-center text-sm font-medium text-[#0059CF] hover:text-[#004ab3] transition"
                    >
                        Notification Settings
                    </Link>
                </div>
            )}
        </div>
    );
}

// Notification Bell Button with Badge
interface NotificationBellProps {
    onClick: () => void;
    unreadCount: number;
}

export function NotificationBell({ onClick, unreadCount }: NotificationBellProps) {
    return (
        <button
            onClick={onClick}
            className="relative p-2 hover:bg-gray-100 rounded-xl transition group"
        >
            <Bell size={20} className="text-gray-500 group-hover:text-gray-700 transition" />
            {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-in zoom-in duration-200">
                    {unreadCount > 99 ? '99+' : unreadCount}
                </span>
            )}
        </button>
    );
}
