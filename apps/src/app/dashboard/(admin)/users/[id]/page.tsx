"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
    ArrowLeft,
    Mail,
    ShieldCheck,
    ShieldAlert,
    Trash2,
    Loader2,
    Key,
    Eye,
    EyeOff,
    UserCog,
    Building2,
    Crown,
    Smartphone,
    Save,
    AlertCircle,
    UserCircle,
    Calendar,
    Check,
    Lock,
    User,
    ChevronLeft
} from "lucide-react";
import { usersService } from "@/services/users";
import { clientsService } from "@/services/clients";
import { User as UserType, UserRole, Tenant } from "@/types";
import { useAuth } from "@/context/auth";
import { useBreadcrumb } from "@/context/breadcrumb";
import { logger } from "@/lib/utils/logger";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";
import ConfirmDialog from "@/components/common/ConfirmDialog";

const ROLE_OPTIONS: { value: UserRole; label: string; description: string; icon: any }[] = [
    { value: "SUPER_ADMIN", label: "Super Admin", description: "Full platform permissions", icon: Crown },
    { value: "AGENCY_ADMIN", label: "Agency Admin", description: "Client portfolio management", icon: Building2 },
    { value: "TENANT_ADMIN", label: "Tenant Admin", description: "Workspace administration", icon: UserCog },
    { value: "TENANT_USER", label: "Tenant User", description: "Regular system access", icon: Smartphone },
];

type DetailsTab = "overview" | "security";

export default function UserDetailsPage() {
    const params = useParams();
    const userId = params.id as string;

    const { isSuperAdmin } = useAuth();
    const router = useRouter();
    const { setCustomSegments, clearCustomSegments } = useBreadcrumb();

    const [user, setUser] = useState<UserType | null>(null);
    const [tenants, setTenants] = useState<Tenant[]>([]);
    const [loading, setLoading] = useState(true);
    const [saveLoading, setSaveLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [detailsTab, setDetailsTab] = useState<DetailsTab>("overview");

    const [editData, setEditData] = useState({
        first_name: "",
        last_name: "",
        email: "",
        role: "TENANT_USER" as UserRole,
        is_active: true,
        tenant: "" as string | undefined,
    });

    // Password state
    const [passwordData, setPasswordData] = useState({
        new_password: "",
        confirm_password: "",
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordError, setPasswordError] = useState("");
    const [passwordSuccess, setPasswordSuccess] = useState("");

    // Action states
    const [confirmDialog, setConfirmDialog] = useState<{
        isOpen: boolean;
        action: "delete" | "deactivate" | "activate" | null;
    }>({ isOpen: false, action: null });

    // Protect route
    useEffect(() => {
        if (!isSuperAdmin) {
            router.push("/dashboard");
        }
    }, [isSuperAdmin, router]);

    // Fetch data
    const fetchUser = useCallback(async () => {
        setLoading(true);
        try {
            const userData = await usersService.getUser(userId);
            setUser(userData);
            setEditData({
                first_name: userData.first_name || "",
                last_name: userData.last_name || "",
                email: userData.email,
                role: userData.role,
                is_active: userData.is_active,
                tenant: (userData as any).tenant_id || "",
            });

            // Update breadcrumb
            setCustomSegments([{ name: userData.full_name || userData.email }]);

            // Fetch tenants for dropdown
            const tenantsData = await clientsService.getClients();
            setTenants(tenantsData.results || []);
        } catch (err) {
            logger.error("Failed to fetch user details", err);
            setError("Failed to load user details.");
        } finally {
            setLoading(false);
        }
    }, [userId, setCustomSegments]);

    useEffect(() => {
        if (isSuperAdmin) {
            fetchUser();
        }
        return () => clearCustomSegments();
    }, [fetchUser, isSuperAdmin, clearCustomSegments]);

    const handleUpdateUser = async () => {
        setSaveLoading(true);
        setError("");
        setSuccess("");
        try {
            const payload: any = {
                first_name: editData.first_name,
                last_name: editData.last_name,
                role: editData.role,
                is_active: editData.is_active,
            };

            if (editData.role === "TENANT_ADMIN" || editData.role === "TENANT_USER") {
                payload.tenant = editData.tenant || undefined;
            }

            await usersService.updateUser(userId, payload);
            setSuccess("User profile updated successfully");
            setTimeout(() => setSuccess(""), 4000);
            await fetchUser();
        } catch (err) {
            setError(getErrorMessage(err, "Failed to update user"));
        } finally {
            setSaveLoading(false);
        }
    };

    const handleChangePassword = async () => {
        if (passwordData.new_password.length < 8) {
            setPasswordError("Password must be at least 8 characters");
            return;
        }
        if (passwordData.new_password !== passwordData.confirm_password) {
            setPasswordError("Passwords do not match");
            return;
        }

        setPasswordLoading(true);
        setPasswordError("");
        setPasswordSuccess("");
        try {
            await usersService.changePassword(userId, passwordData);
            setPasswordSuccess("Password updated successfully");
            setPasswordData({ new_password: "", confirm_password: "" });
            setTimeout(() => setPasswordSuccess(""), 4000);
        } catch (err) {
            setPasswordError(getErrorMessage(err, "Failed to change password"));
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleAction = async () => {
        if (!confirmDialog.action) return;

        setSaveLoading(true);
        try {
            if (confirmDialog.action === "delete") {
                await usersService.deleteUser(userId);
                router.push("/dashboard/users");
                return;
            } else if (confirmDialog.action === "deactivate") {
                await usersService.deactivateUser(userId);
            } else if (confirmDialog.action === "activate") {
                await usersService.activateUser(userId);
            }
            await fetchUser();
            setConfirmDialog({ isOpen: false, action: null });
        } catch (err) {
            setError(getErrorMessage(err, `Failed to ${confirmDialog.action} user`));
        } finally {
            setSaveLoading(false);
        }
    };

    if (loading && !user) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="animate-spin text-[#0059CF]" size={32} />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="text-center py-16">
                <p className="text-gray-500 font-medium">User not found</p>
                <Link href="/dashboard/users" className="text-[#0059CF] hover:underline mt-2 inline-flex items-center gap-2">
                    <ArrowLeft size={16} /> Back to Users
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header - Agency Style */}
            <div className="space-y-4">
                <Link
                    href="/dashboard/users"
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-all group"
                >
                    <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
                    Back to Users
                </Link>
                <h1 className="text-3xl font-bold text-[#0F172A] font-heading">
                    {user.full_name || user.email}
                </h1>
            </div>

            {/* Profile Info Card */}
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                {/* Meta Bar */}
                <div className="px-8 py-3 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${user.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${user.is_active ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                            {user.is_active ? 'Active' : 'Suspended'}
                        </div>
                        <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full uppercase tracking-wider">
                            {user.role?.replace('_', ' ')}
                        </span>
                        <span className="text-sm text-gray-500">
                            Created {new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        {user.is_active ? (
                            <button
                                onClick={() => setConfirmDialog({ isOpen: true, action: "deactivate" })}
                                className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 rounded-xl font-medium text-sm hover:bg-amber-100 transition border border-amber-100"
                            >
                                <ShieldAlert size={16} />
                                Suspend
                            </button>
                        ) : (
                            <button
                                onClick={() => setConfirmDialog({ isOpen: true, action: "activate" })}
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl font-medium text-sm hover:bg-emerald-100 transition border border-emerald-100"
                            >
                                <ShieldCheck size={16} />
                                Activate
                            </button>
                        )}
                        <button
                            onClick={() => setConfirmDialog({ isOpen: true, action: "delete" })}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl font-medium text-sm hover:bg-red-100 transition border border-red-100"
                        >
                            <Trash2 size={16} />
                            Delete
                        </button>
                    </div>
                </div>

                <div className="p-8">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-8">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-6">Profile Information</h3>
                                {error && (
                                    <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-center gap-2">
                                        <AlertCircle size={18} />
                                        {error}
                                    </div>
                                )}
                                {success && (
                                    <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 text-sm rounded-xl border border-emerald-100 flex items-center gap-2">
                                        <Check size={18} />
                                        {success}
                                    </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                                        <input
                                            type="text"
                                            value={editData.first_name}
                                            onChange={(e) => setEditData({ ...editData, first_name: e.target.value })}
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder="First name"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                                        <input
                                            type="text"
                                            value={editData.last_name}
                                            onChange={(e) => setEditData({ ...editData, last_name: e.target.value })}
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder="Last name"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                                        <div className="relative">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="email"
                                                value={editData.email}
                                                disabled
                                                className="w-full pl-12 pr-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed font-medium text-sm"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-end pt-6 mt-6 border-t border-gray-100">
                                        <button
                                            onClick={handleUpdateUser}
                                            disabled={saveLoading}
                                            className="px-8 py-2.5 bg-[#0059CF] text-white rounded-xl font-bold hover:bg-[#004ab3] transition flex items-center gap-2 disabled:opacity-50 active:scale-95 text-sm"
                                        >
                                            {saveLoading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                                            Update Profile
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Sidebar Security */}
                        <div className="space-y-6">
                            <div className="bg-white rounded-2xl p-6 border border-gray-100">
                                <div className="flex items-center gap-2 mb-6">
                                    <div className="w-8 h-8 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center">
                                        <ShieldCheck size={18} />
                                    </div>
                                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Security</h3>
                                </div>

                                {passwordSuccess && (
                                    <div className="mb-4 p-3 bg-emerald-50 text-emerald-700 text-[11px] rounded-xl border border-emerald-100 flex items-center gap-2">
                                        <Check size={14} /> {passwordSuccess}
                                    </div>
                                )}
                                {passwordError && (
                                    <div className="mb-4 p-3 bg-red-50 text-red-700 text-[11px] rounded-xl border border-red-100 flex items-center gap-2">
                                        <AlertCircle size={14} /> {passwordError}
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">New Password</label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                value={passwordData.new_password}
                                                onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                                                className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 border-transparent outline-none transition-all text-sm"
                                                placeholder="••••••••"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            >
                                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Confirm Password</label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                            <input
                                                type={showConfirmPassword ? "text" : "password"}
                                                value={passwordData.confirm_password}
                                                onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                                                className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 border-transparent outline-none transition-all text-sm"
                                                placeholder="••••••••"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            >
                                                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleChangePassword}
                                        disabled={passwordLoading || !passwordData.new_password}
                                        className="w-full py-3 bg-[#0059CF] text-white rounded-xl font-bold hover:bg-[#004ab3] transition flex items-center justify-center gap-2 text-xs disabled:opacity-50 mt-2"
                                    >
                                        {passwordLoading && <Loader2 className="animate-spin" size={14} />}
                                        Update Password
                                    </button>
                                </div>
                            </div>

                            {/* Organization Info - only for non-super-admin users */}
                            {user.role !== 'SUPER_ADMIN' && (
                                <div className="bg-white rounded-2xl p-6 border border-gray-100">
                                    <div className="flex items-center gap-2 mb-6">
                                        <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                                            <Building2 size={18} />
                                        </div>
                                        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Organization</h3>
                                    </div>

                                    <div className="space-y-4">
                                        {/* Agency Info — for AGENCY_ADMIN */}
                                        {user.role === 'AGENCY_ADMIN' && (
                                            <div>
                                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Agency</p>
                                                {user.agency_name ? (
                                                    <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl border border-blue-100">
                                                        <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">
                                                            {user.agency_name.substring(0, 2).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-semibold text-gray-900">{user.agency_name}</p>
                                                            <p className="text-[11px] text-gray-500">Agency Admin</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <p className="text-sm text-gray-400 italic">No agency assigned</p>
                                                )}
                                            </div>
                                        )}

                                        {/* Tenant/Client Info — for TENANT_ADMIN and TENANT_USER */}
                                        {(user.role === 'TENANT_ADMIN' || user.role === 'TENANT_USER') && (
                                            <div>
                                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Client</p>
                                                {user.tenant_name ? (
                                                    <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                                                        <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">
                                                            {user.tenant_name.substring(0, 2).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-semibold text-gray-900">{user.tenant_name}</p>
                                                            <p className="text-[11px] text-gray-500">
                                                                {user.role === 'TENANT_ADMIN' ? 'Workspace Admin' : 'Team Member'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <p className="text-sm text-gray-400 italic">No client assigned</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                </div>
            </div>

            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                onClose={() => setConfirmDialog({ isOpen: false, action: null })}
                onConfirm={handleAction}
                title={
                    confirmDialog.action === "delete" ? "Delete User" :
                        confirmDialog.action === "deactivate" ? "Suspend User" : "Activate User"
                }
                icon={
                    confirmDialog.action === "delete" ? Trash2 :
                        confirmDialog.action === "deactivate" ? ShieldAlert : ShieldCheck
                }
                message={
                    confirmDialog.action === "delete"
                        ? `This action cannot be undone. All data associated with "${user.email}" will be permanently removed.` :
                        confirmDialog.action === "deactivate"
                            ? `This will suspend "${user.email}" and disable their access to the platform.`
                            : `This will restore access for "${user.email}".`
                }
                variant={confirmDialog.action === "delete" ? "danger" : confirmDialog.action === "deactivate" ? "warning" : "info"}
                confirmText={confirmDialog.action === "delete" ? "Delete" : confirmDialog.action === "deactivate" ? "Suspend" : "Activate"}
                confirmationPhrase={
                    confirmDialog.action === "delete" ? `Delete ${user.email}` :
                        confirmDialog.action === "deactivate" ? `Suspend ${user.email}` : undefined
                }
                loading={saveLoading}
            />
        </div>
    );
}
