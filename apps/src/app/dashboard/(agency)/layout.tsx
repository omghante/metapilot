"use client";

import RoleGuard from "@/components/auth/RoleGuard";

const AGENCY_ALLOWED_ROLES = ['AGENCY_ADMIN', 'SUPER_ADMIN'] as const;

export default function AgencyLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <RoleGuard allowedRoles={AGENCY_ALLOWED_ROLES}>
            {children}
        </RoleGuard>
    );
}
