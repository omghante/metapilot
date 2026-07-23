"use client";

import { useAuth } from "@/context/auth";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { UserRole } from "@/types";
import { logger } from "@/lib/utils/logger";

interface RoleGuardProps {
    children: React.ReactNode;
    allowedRoles: readonly UserRole[];
    redirectTo?: string;
    fallback?: React.ReactNode;
}

export default function RoleGuard({
    children,
    allowedRoles,
    redirectTo = "/dashboard",
    fallback = null
}: RoleGuardProps) {
    const { user, isLoading, isAuthenticated } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (!isLoading) {
            if (!isAuthenticated) {
                if (typeof window !== 'undefined') {
                    sessionStorage.setItem('authCallbackUrl', pathname);
                }
                router.push('/auth/login');
            } else if (user?.role && !allowedRoles.includes(user.role)) {
                logger.warn(`Access denied for role: ${user.role}. Allowed: ${allowedRoles.join(', ')}`);
                router.push(redirectTo);
            }
        }
    }, [isLoading, isAuthenticated, user, allowedRoles, router, redirectTo, pathname]);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-dot-pattern">
                <div className="w-8 h-8 border-4 border-[#0059CF] border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!isAuthenticated || (user?.role && !allowedRoles.includes(user.role))) {
        return fallback;
    }

    return <>{children}</>;
}
