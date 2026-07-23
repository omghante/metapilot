"use client";

import { usePathname, useRouter } from "next/navigation";
import {
    BarChart3,
    Building2,
    LayoutDashboard,
    Users,
    FileText,
    Send,
    Image,
    UserCog,
    LayoutTemplate,
    Bot,
    PanelLeftClose,
    PanelLeftOpen,
    Settings,
    MessageSquare,
    BookOpen,
} from "lucide-react";
import { useAuth } from "@/context/auth";
import Tooltip from "@/components/common/Tooltip";

interface NavItem {
    name: string;
    href: string;
    icon: React.ElementType;
    roles?: string[];
}

interface SidebarProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export default function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
    const { user } = useAuth();
    const pathname = usePathname();
    const router = useRouter();

    const navItems: NavItem[] = [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { name: "Agencies", href: "/dashboard/agencies", icon: Building2, roles: ['SUPER_ADMIN'] },
        { name: "All Clients", href: "/dashboard/clients", icon: Users, roles: ['SUPER_ADMIN'] },
        { name: "Templates", href: "/dashboard/templates", icon: LayoutTemplate, roles: ['TENANT_ADMIN', 'TENANT_USER'] },
        { name: "All Users", href: "/dashboard/users", icon: UserCog, roles: ['SUPER_ADMIN'] },
        { name: "Audit Logs", href: "/dashboard/audit-logs", icon: FileText, roles: ['SUPER_ADMIN'] },
        { name: "My Clients", href: "/dashboard/my-clients", icon: Users, roles: ['AGENCY_ADMIN'] },
        { name: "Campaigns", href: "/dashboard/campaigns", icon: Send, roles: ['TENANT_ADMIN', 'TENANT_USER'] },
        { name: "Contacts", href: "/dashboard/contacts", icon: Users, roles: ['TENANT_ADMIN', 'TENANT_USER'] },
        // Inbox – new real-time chat module (extension only)
        { name: "Inbox", href: "/dashboard/inbox", icon: MessageSquare, roles: ['TENANT_ADMIN', 'TENANT_USER'] },
        { name: "Chatbot Knowledge", href: "/dashboard/chatbot-knowledge", icon: Bot, roles: ['TENANT_ADMIN', 'TENANT_USER'] },
        { name: "Media", href: "/dashboard/media", icon: Image, roles: ['TENANT_ADMIN', 'TENANT_USER'] },
        { name: "Documentation", href: "/dashboard/docs", icon: BookOpen },
        { name: "Settings", href: "/dashboard/settings", icon: Settings },
    ];

    const filteredNavItems = navItems.filter(item => {
        if (!item.roles) return true;
        return user?.role && item.roles.includes(user.role);
    });

    return (
        <aside className={`${isOpen ? 'w-52' : 'w-14'} bg-white border-r border-[#E5E7EB] hidden md:flex flex-col transition-all duration-300 flex-shrink-0`}>
            {/* Logo + Collapse toggle row */}
            <div className={`h-12 flex items-center border-b border-[#E5E7EB] flex-shrink-0 ${isOpen ? 'px-3 justify-between' : 'justify-center'}`}>
                {isOpen && (
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="flex items-center gap-2 min-w-0"
                    >
                        <div className="w-7 h-7 bg-[#0059CF] rounded-md flex items-center justify-center text-white flex-shrink-0">
                            <MessageSquare size={14} fill="currentColor" />
                        </div>
                        <span className="font-bold text-sm text-[#0F172A] font-heading truncate">Metapilot</span>
                    </button>
                )}
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-[#94A3B8] hover:text-[#0059CF] hover:bg-[#F8F8F8] transition-colors flex-shrink-0"
                    title={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                >
                    {isOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
                </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-3 px-2">
                <div className="space-y-0.5">
                    {filteredNavItems.map((item) => {
                        const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'));
                        const isExactDashboard = item.href === '/dashboard' && pathname === '/dashboard';
                        const active = isActive || isExactDashboard;

                        const activeClass = isOpen
                            ? "bg-[#F0F4FF] text-[#0059CF]"
                            : "text-[#0F172A]";

                        const navButton = (
                            <button
                                onClick={() => router.push(item.href)}
                                className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-lg transition-all duration-200 group outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none ${active
                                    ? activeClass
                                    : "text-[#475569] hover:bg-[#F8F8F8] hover:text-[#0F172A]"
                                    }`}
                            >
                                <div className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${active
                                    ? "bg-[#0059CF] text-white"
                                    : "bg-[#F8F8F8] text-[#94A3B8] group-hover:bg-[#E5E7EB] group-hover:text-[#475569]"
                                    }`}>
                                    <item.icon size={14} />
                                </div>
                                {isOpen && <span>{item.name}</span>}
                            </button>
                        );

                        return isOpen ? (
                            <div key={item.href}>{navButton}</div>
                        ) : (
                            <Tooltip key={item.href} content={item.name} position="right" delay={100}>
                                {navButton}
                            </Tooltip>
                        );
                    })}
                </div>
            </nav>
        </aside>
    );
}
