"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, LogOut, Settings } from "lucide-react";
import { useAuth } from "@/context/auth";
import NotificationPopup, { NotificationBell } from "@/components/common/NotificationPopup";

interface HeaderProps {
    unreadCount: number;
    setUnreadCount: (count: number) => void;
    children?: React.ReactNode;
}

export default function Header({ unreadCount, setUnreadCount, children }: HeaderProps) {
    const { user, logout } = useAuth();
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [notificationOpen, setNotificationOpen] = useState(false);

    const getRoleBadgeStyle = (role?: string) => {
        switch (role) {
            case 'SUPER_ADMIN': return 'bg-gradient-to-r from-red-500 to-rose-500 text-white';
            case 'AGENCY_ADMIN': return 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white';
            case 'TENANT_ADMIN': return 'bg-gradient-to-r from-[#0059CF] to-blue-500 text-white';
            default: return 'bg-[#F8F8F8] text-[#475569]';
        }
    };

    const getRoleLabel = (role?: string) => {
        switch (role) {
            case 'SUPER_ADMIN': return 'Super Admin';
            case 'AGENCY_ADMIN': return 'Agency Admin';
            case 'TENANT_ADMIN': return 'Admin';
            case 'TENANT_USER': return 'User';
            default: return 'User';
        }
    };

    return (
        <header className="h-12 bg-white border-b border-[#E5E7EB] px-4 flex items-center justify-between flex-shrink-0 z-30">
            {/* Left side – breadcrumbs */}
            <div className="flex items-center min-w-0">
                {children}
            </div>

            <div className="flex items-center gap-2">
                <div className="relative">
                    <NotificationBell
                        onClick={() => setNotificationOpen(!notificationOpen)}
                        unreadCount={unreadCount}
                    />
                    <NotificationPopup
                        isOpen={notificationOpen}
                        onClose={() => setNotificationOpen(false)}
                        onCountChange={setUnreadCount}
                    />
                </div>

                <div className="h-6 w-px bg-[#E5E7EB]"></div>

                <div className="relative">
                    <button
                        onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                        className="flex items-center gap-2 pl-2 py-1 pr-2 rounded-lg hover:bg-[#F8F8F8] transition"
                    >
                        <div className="w-7 h-7 rounded-md bg-[#0059CF] flex items-center justify-center text-white font-semibold text-xs font-heading">
                            {user?.first_name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || "U"}
                        </div>
                        <div className="text-left hidden sm:block">
                            <p className="text-xs font-medium text-[#0F172A]">
                                {user?.first_name || user?.email?.split('@')[0]}
                            </p>
                        </div>
                        <ChevronRight size={14} className={`text-[#94A3B8] transition-transform ${profileMenuOpen ? 'rotate-90' : ''}`} />
                    </button>

                    {profileMenuOpen && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setProfileMenuOpen(false)} />
                            <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-lg border border-[#E5E7EB] py-2 z-20">
                                <div className="px-3 py-2.5 border-b border-[#E5E7EB]">
                                    <p className="text-sm font-medium text-[#0F172A]">{user?.full_name || user?.email?.split('@')[0]}</p>
                                    <p className="text-xs text-[#94A3B8] truncate">{user?.email}</p>
                                    <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md mt-1.5 ${getRoleBadgeStyle(user?.role)}`}>
                                        {getRoleLabel(user?.role)}
                                    </span>
                                </div>
                                <div className="py-1">
                                    <Link
                                        href="/dashboard/settings"
                                        onClick={() => setProfileMenuOpen(false)}
                                        className="flex items-center gap-2.5 px-3 py-2 text-sm text-[#475569] hover:bg-[#F8F8F8] transition"
                                    >
                                        <Settings size={14} />
                                        Settings
                                    </Link>
                                </div>
                                <div className="border-t border-[#E5E7EB] py-1">
                                    <button
                                        onClick={() => { setProfileMenuOpen(false); logout(); }}
                                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition"
                                    >
                                        <LogOut size={14} />
                                        Logout
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
