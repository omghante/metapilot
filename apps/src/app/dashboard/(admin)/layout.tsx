"use client";

import RoleGuard from "@/components/auth/RoleGuard";

const ADMIN_ALLOWED_ROLES = ['SUPER_ADMIN'] as const;

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <RoleGuard allowedRoles={ADMIN_ALLOWED_ROLES}>
            {children}
        </RoleGuard>
    );
}
