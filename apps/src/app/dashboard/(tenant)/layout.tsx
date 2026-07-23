"use client";

import RoleGuard from "@/components/auth/RoleGuard";

const TENANT_ALLOWED_ROLES = ['TENANT_ADMIN', 'TENANT_USER', 'SUPER_ADMIN'] as const;

export default function TenantLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <RoleGuard allowedRoles={TENANT_ALLOWED_ROLES}>
            {children}
        </RoleGuard>
    );
}
