"use client";

import { useState, useEffect, useCallback } from "react";
import {

    Search,
    Trash2,
    Loader2,
    Mail,
    Edit,
    Eye,
    EyeOff,
    Check,
    ArrowLeft,
    ArrowRight,
    User,
    UserCog,
    Building2,
    Key,
    Lock,
    ShieldCheck,
    ShieldAlert,
    X,
    Crown,
    Smartphone,
    LucideIcon
} from "lucide-react";
import { usersService, UserCreateRequest } from "@/services/users";
import { clientsService } from "@/services/clients";
import { User as UserType, Tenant, UserRole } from "@/types";
import { useAuth } from "@/context/auth";
import { useRouter } from "next/navigation";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { logger } from "@/lib/utils/logger";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

type ViewMode = "list" | "create";

// Step definitions
const steps = [
    { id: 1, name: "User Details", description: "Basic info" },
    { id: 2, name: "Role & Assignment", description: "Permissions" },
];

// Role options
const ROLE_OPTIONS: { value: UserRole; label: string; description: string; icon: LucideIcon }[] = [
    { value: "SUPER_ADMIN", label: "Super Admin", description: "Full platform access", icon: Crown },
    { value: "AGENCY_ADMIN", label: "Agency Admin", description: "Manage agency clients", icon: Building2 },
    { value: "TENANT_ADMIN", label: "Tenant Admin", description: "Manage tenant workspace", icon: UserCog },
    { value: "TENANT_USER", label: "Tenant User", description: "Limited tenant access", icon: Smartphone },
];

export default function UsersPage() {
    const { isSuperAdmin } = useAuth();
    const router = useRouter();
    const [viewMode, setViewMode] = useState<ViewMode>("list");
    const [users, setUsers] = useState<UserType[]>([]);
    const [tenants, setTenants] = useState<Tenant[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState<UserRole | "ALL">("ALL");
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    // Form state
    const [currentStep, setCurrentStep] = useState(1);
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState("");
    const [formData, setFormData] = useState({
        email: "",
        password: "",
        password_confirm: "",
        first_name: "",
        last_name: "",
        role: "TENANT_USER" as UserRole,
        tenant: "" as string | null,
    });
    const [showPassword, setShowPassword] = useState(false);

    // Confirm dialog state for delete
    const [confirmDialog, setConfirmDialog] = useState<{
        isOpen: boolean;
        userId: string;
        userName: string;
    }>({ isOpen: false, userId: "", userName: "" });

    // Confirm dialog state for deactivate
    const [deactivateDialog, setDeactivateDialog] = useState<{
        isOpen: boolean;
        userId: string;
        userName: string;
    }>({ isOpen: false, userId: "", userName: "" });

    // Confirm dialog state for activate
    const [activateDialog, setActivateDialog] = useState<{
        isOpen: boolean;
        userId: string;
        userName: string;
    }>({ isOpen: false, userId: "", userName: "" });

    // View/Edit modal state
    const [selectedUser, setSelectedUser] = useState<UserType | null>(null);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editLoading, setEditLoading] = useState(false);
    const [editData, setEditData] = useState({
        first_name: "",
        last_name: "",
        email: "",
        role: "TENANT_USER" as UserRole,
        is_active: true,
    });

    // Change Password modal state
    const [passwordModalOpen, setPasswordModalOpen] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordData, setPasswordData] = useState({
        new_password: "",
        confirm_password: "",
    });
    const [passwordError, setPasswordError] = useState("");

    // Protect route
    useEffect(() => {
        if (!isSuperAdmin) {
            router.push("/dashboard");
        }
    }, [isSuperAdmin, router]);

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const data = await usersService.getUsers();
            setUsers(data.results || []);
        } catch (error) {
            logger.error("Failed to fetch users", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isSuperAdmin) {
            fetchUsers();
            // Also fetch tenants for assignment dropdown
            clientsService.getClients()
                .then(data => setTenants(data.results || []))
                .catch(err => logger.error("Failed to load tenants", err));
        }
    }, [fetchUsers, isSuperAdmin]);

    const handleActivate = async (id: string) => {
        setActionLoading(id);
        try {
            await usersService.activateUser(id);
            await fetchUsers();
        } catch (error) {
            logger.error("Failed to activate user", error);
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeactivate = async (id: string) => {
        setActionLoading(id);
        try {
            await usersService.deactivateUser(id);
            await fetchUsers();
        } catch (error) {
            logger.error("Failed to deactivate user", error);
        } finally {
            setActionLoading(null);
        }
    };

    const openDeleteConfirm = (user: UserType) => {
        setConfirmDialog({
            isOpen: true,
            userId: user.id,
            userName: user.full_name || user.email,
        });
    };

    const openDeactivateConfirm = (user: UserType) => {
        setDeactivateDialog({
            isOpen: true,
            userId: user.id,
            userName: user.full_name || user.email,
        });
    };

    const handleDeactivateConfirm = async () => {
        setActionLoading(deactivateDialog.userId);
        try {
            await usersService.deactivateUser(deactivateDialog.userId);
            await fetchUsers();
            setDeactivateDialog({ isOpen: false, userId: "", userName: "" });
        } catch (error) {
            logger.error("Failed to deactivate user", error);
        } finally {
            setActionLoading(null);
        }
    };

    const openActivateConfirm = (user: UserType) => {
        setActivateDialog({
            isOpen: true,
            userId: user.id,
            userName: user.full_name || user.email,
        });
    };

    const handleActivateConfirm = async () => {
        setActionLoading(activateDialog.userId);
        try {
            await usersService.activateUser(activateDialog.userId);
            await fetchUsers();
            setActivateDialog({ isOpen: false, userId: "", userName: "" });
        } catch (error) {
            logger.error("Failed to activate user", error);
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeleteConfirm = async () => {
        setActionLoading(confirmDialog.userId);
        try {
            await usersService.deleteUser(confirmDialog.userId);
            await fetchUsers();
            setConfirmDialog({ isOpen: false, userId: "", userName: "" });
        } catch (error) {
            logger.error("Failed to delete user", error);
        } finally {
            setActionLoading(null);
        }
    };

    // View user handler
    const handleViewUser = async (user: UserType) => {
        try {
            const fullUser = await usersService.getUser(user.id);
            setSelectedUser(fullUser);
            setViewModalOpen(true);
        } catch (error) {
            logger.error("Failed to fetch user details", error);
            setSelectedUser(user);
            setViewModalOpen(true);
        }
    };

    // Edit user handler
    const handleEditUser = (user: UserType) => {
        setSelectedUser(user);
        setEditData({
            first_name: user.first_name || "",
            last_name: user.last_name || "",
            email: user.email,
            role: user.role,
            is_active: user.is_active,
        });
        setEditModalOpen(true);
    };

    // Update user handler
    const handleUpdateUser = async () => {
        if (!selectedUser) return;
        setEditLoading(true);
        try {
            await usersService.updateUser(selectedUser.id, editData);
            await fetchUsers();
            setEditModalOpen(false);
            setSelectedUser(null);
        } catch (error) {
            logger.error("Failed to update user", error);
        } finally {
            setEditLoading(false);
        }
    };

    // Change password handler
    const handleOpenPasswordModal = (user: UserType) => {
        setSelectedUser(user);
        setPasswordData({ new_password: "", confirm_password: "" });
        setPasswordError("");
        setPasswordModalOpen(true);
    };

    const handleChangePassword = async () => {
        if (!selectedUser) return;

        if (!passwordData.new_password) {
            setPasswordError("Password is required");
            return;
        }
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
        try {
            await usersService.changePassword(selectedUser.id, passwordData);
            setPasswordModalOpen(false);
            setSelectedUser(null);
        } catch (error: unknown) {
            logger.error("Failed to change password", error);
            setPasswordError(getErrorMessage(error, 'Failed to change password'));
        } finally {
            setPasswordLoading(false);
        }
    };

    // Form handlers
    const validateStep = (step: number): boolean => {
        setFormError("");
        switch (step) {
            case 1:
                if (!formData.email) {
                    setFormError("Email is required");
                    return false;
                }
                if (!formData.password) {
                    setFormError("Password is required");
                    return false;
                }
                if (formData.password.length < 8) {
                    setFormError("Password must be at least 8 characters");
                    return false;
                }
                if (formData.password !== formData.password_confirm) {
                    setFormError("Passwords do not match");
                    return false;
                }
                return true;
            case 2:
                if (!formData.role) {
                    setFormError("Please select a role");
                    return false;
                }
                if ((formData.role === "TENANT_ADMIN" || formData.role === "TENANT_USER") && !formData.tenant) {
                    setFormError("Please select a tenant for this role");
                    return false;
                }
                return true;
            default:
                return true;
        }
    };

    const nextStep = () => {
        if (validateStep(currentStep)) {
            setCurrentStep(prev => Math.min(prev + 1, steps.length));
        }
    };

    const prevStep = () => {
        setCurrentStep(prev => Math.max(prev - 1, 1));
    };

    const resetForm = () => {
        setFormData({
            email: "",
            password: "",
            password_confirm: "",
            first_name: "",
            last_name: "",
            role: "TENANT_USER",
            tenant: "",
        });
        setCurrentStep(1);
        setFormError("");
    };

    const handleSubmit = async () => {
        if (!validateStep(currentStep)) return;

        setFormLoading(true);
        setFormError("");

        try {
            const createData: UserCreateRequest = {
                email: formData.email,
                password: formData.password,
                password_confirm: formData.password_confirm,
                first_name: formData.first_name || undefined,
                last_name: formData.last_name || undefined,
                role: formData.role,
                tenant: (formData.role === "TENANT_ADMIN" || formData.role === "TENANT_USER") ? formData.tenant || undefined : undefined,
            };

            await usersService.createUser(createData);
            resetForm();
            setViewMode("list");
            fetchUsers();
        } catch (err: unknown) {
            setFormError(getErrorMessage(err, 'Failed to create user. Please try again.'));
        } finally {
            setFormLoading(false);
        }
    };

    // Filter users
    const filteredUsers = users.filter(user => {
        const matchesSearch =
            user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.last_name?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesRole = roleFilter === "ALL" || user.role === roleFilter;
        return matchesSearch && matchesRole;
    });

    // Pagination calculations
    const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

    // Reset to first page when search query or filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, roleFilter]);

    const getRoleBadge = (role: UserRole) => {
        switch (role) {
            case 'SUPER_ADMIN':
                return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-red-50 text-red-600 rounded-full">Super Admin</span>;
            case 'AGENCY_ADMIN':
                return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-purple-50 text-purple-600 rounded-full">Agency Admin</span>;
            case 'TENANT_ADMIN':
                return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#0059CF]/10 text-[#0059CF] rounded-full">Tenant Admin</span>;
            case 'TENANT_USER':
                return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">Tenant User</span>;
            default:
                return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">{role}</span>;
        }
    };

    const getStatusBadge = (isActive: boolean) => {
        return isActive ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-green-50 text-green-600 rounded-full">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                Active
            </span>
        ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-red-50 text-red-600 rounded-full">
                <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                Inactive
            </span>
        );
    };

    if (!isSuperAdmin) return null;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-[#0F172A] flex items-center gap-3 font-heading">
                        <div className="w-10 h-10 bg-[#0059CF]/10 rounded-xl flex items-center justify-center border border-[#0059CF]/20">
                            <User size={18} className="text-[#0059CF]" />
                        </div>
                        All Users
                    </h1>
                    <p className="text-[#475569] text-sm">Manage all users across the platform</p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => { setViewMode("list"); resetForm(); }}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium text-sm transition-all duration-200 ${viewMode === "list"
                            ? "bg-[#F8F8F8] text-[#0F172A] border border-[#E5E7EB]"
                            : "border border-[#E5E7EB] text-[#475569] hover:bg-[#F8F8F8]"
                            }`}
                    >
                        All Users
                    </button>
                    <button
                        onClick={() => setViewMode("create")}
                        className="flex items-center gap-2 px-3 py-1.5 bg-[#0059CF] text-white rounded-lg font-medium text-sm transition-all duration-200 hover:bg-[#004ab3]"
                    >
                        Create User
                    </button>
                </div>
            </div>

            {/* LIST VIEW */}
            {viewMode === "list" && (
                <>
                    {/* Search & Filter */}
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="relative flex-1 min-w-[200px] max-w-md">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search users..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            {["ALL", "SUPER_ADMIN", "AGENCY_ADMIN", "TENANT_ADMIN", "TENANT_USER"].map((role) => (
                                <button
                                    key={role}
                                    onClick={() => setRoleFilter(role as UserRole | "ALL")}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${roleFilter === role
                                        ? "bg-[#0059CF] text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                        }`}
                                >
                                    {role === "ALL" ? "All Roles" : role.replace("_", " ")}
                                </button>
                            ))}
                        </div>
                    </div>

                    {loading ? (
                        <div className="bg-white rounded-xl border border-gray-100 p-12 flex flex-col items-center justify-center min-h-[400px]">
                            <Loader2 className="animate-spin text-[#0059CF] mb-4" size={40} />
                            <p className="text-gray-500 text-sm font-medium">Crunching user data...</p>
                        </div>
                    ) : (
                        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-gray-50/50 border-b border-gray-100">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                                        <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[180px]">Role</th>
                                        <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[140px]">Status</th>
                                        <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[160px]">Created</th>
                                        <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-[100px]">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50 bg-white">
                                    {paginatedUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-4">
                                                    <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
                                                        <UserCog size={32} className="text-gray-300" />
                                                    </div>
                                                    <div>
                                                        <p className="text-gray-900 font-medium">No users found</p>
                                                        <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters</p>
                                                    </div>
                                                    {!searchQuery && roleFilter === "ALL" && (
                                                        <button
                                                            onClick={() => setViewMode("create")}
                                                            className="px-3 py-1.5 bg-[#0059CF] text-white rounded-lg text-sm font-medium mt-2 transition-transform active:scale-95"
                                                        >
                                                            Create your first user
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedUsers.map((user) => (
                                            <tr
                                                key={user.id}
                                                onClick={() => router.push(`/dashboard/users/${user.id}`)}
                                                className="hover:bg-gray-50/80 transition-all cursor-pointer group"
                                            >
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 bg-[#0059CF]/10 rounded-xl flex items-center justify-center text-[#0059CF] font-semibold text-sm uppercase group-hover:bg-[#0059CF] group-hover:text-white transition-colors duration-300">
                                                            {user.first_name?.charAt(0) || user.email.charAt(0)}
                                                        </div>
                                                        <div className="flex flex-col gap-0.5">
                                                            <div className="font-medium text-gray-900 text-sm group-hover:text-[#0059CF] transition-colors">
                                                                {user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'No Name'}
                                                            </div>
                                                            <div className="text-xs text-gray-400 font-normal">{user.email}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">{getRoleBadge(user.role)}</td>
                                                <td className="px-6 py-4 text-center">{getStatusBadge(user.is_active)}</td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="text-sm font-normal text-gray-500">
                                                        {new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            router.push(`/dashboard/users/${user.id}`);
                                                        }}
                                                        className="px-3 py-1.5 text-xs font-medium text-[#0059CF] bg-[#0059CF]/5 hover:bg-[#0059CF]/10 rounded-lg transition-colors border border-[#0059CF]/10"
                                                    >
                                                        Manage
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>

                            {/* Pagination Footer */}
                            {filteredUsers.length > ITEMS_PER_PAGE && (
                                <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                                    <p className="text-xs text-gray-400">
                                        Showing <span className="font-medium text-gray-600">{startIndex + 1}</span> - <span className="font-medium text-gray-600">{Math.min(endIndex, filteredUsers.length)}</span> of <span className="font-medium text-gray-600">{filteredUsers.length}</span> users
                                    </p>
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                            disabled={currentPage === 1}
                                            className="px-3 py-1.5 text-xs font-medium text-gray-500 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Previous
                                        </button>
                                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                            let pageNum = i + 1;
                                            if (totalPages > 5) {
                                                if (currentPage <= 3) pageNum = i + 1;
                                                else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                else pageNum = currentPage - 2 + i;
                                            }
                                            return (
                                                <button
                                                    key={pageNum}
                                                    onClick={() => setCurrentPage(pageNum)}
                                                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${currentPage === pageNum
                                                        ? 'text-white bg-[#0059CF]'
                                                        : 'text-gray-500 bg-white border border-gray-200 hover:bg-gray-50'
                                                        }`}
                                                >
                                                    {pageNum}
                                                </button>
                                            );
                                        })}
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                            disabled={currentPage === totalPages}
                                            className="px-3 py-1.5 text-xs font-medium text-gray-500 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* CREATE VIEW */}
            {viewMode === "create" && (
                <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                    {/* Journey Progress Header */}
                    <div className="px-8 py-6 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100">
                        <div className="flex items-center justify-between max-w-xl mx-auto">
                            {steps.map((step, index) => (
                                <div key={step.id} className="flex items-center flex-1">
                                    {/* Step Circle */}
                                    <div className="flex flex-col items-center">
                                        <div className={`w-11 h-11 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 ${currentStep > step.id
                                            ? 'bg-emerald-500 text-white'
                                            : currentStep === step.id
                                                ? 'bg-[#0059CF] text-white ring-4 ring-blue-100'
                                                : 'bg-gray-100 text-gray-400'
                                            }`}>
                                            {currentStep > step.id ? (
                                                <Check size={18} strokeWidth={3} />
                                            ) : (
                                                step.id
                                            )}
                                        </div>
                                        <div className="mt-2.5 text-center">
                                            <div className={`text-sm font-medium ${currentStep >= step.id ? 'text-gray-900' : 'text-gray-400'}`}>
                                                {step.name}
                                            </div>
                                            <div className={`text-xs mt-0.5 ${currentStep >= step.id ? 'text-gray-500' : 'text-gray-300'}`}>
                                                {step.description}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Connector Line */}
                                    {index < steps.length - 1 && (
                                        <div className="flex-1 mx-6 mt-[-20px]">
                                            <div className={`h-1 rounded-full transition-all duration-300 ${currentStep > step.id ? 'bg-emerald-500' : 'bg-gray-200'
                                                }`} />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Form Content */}
                    <div className="p-8">
                        {formError && (
                            <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 whitespace-pre-line">
                                {formError}
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            {/* Left: Form Fields */}
                            <div>
                                {/* Step 1: User Details */}
                                {currentStep === 1 && (
                                    <div className="space-y-6">
                                        <div>
                                            <h2 className="text-xl font-semibold text-gray-900">User Details</h2>
                                            <p className="text-gray-500 text-sm mt-1">Enter the user's account information</p>
                                        </div>

                                        <div className="space-y-5">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                                                    <input
                                                        type="text"
                                                        value={formData.first_name}
                                                        onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                                        placeholder="John"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                                                    <input
                                                        type="text"
                                                        value={formData.last_name}
                                                        onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                                        placeholder="Doe"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
                                                <div className="relative">
                                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                                    <input
                                                        type="email"
                                                        value={formData.email}
                                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                                        className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                                        placeholder="john@example.com"
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
                                                    <div className="relative">
                                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                                        <input
                                                            type={showPassword ? "text" : "password"}
                                                            value={formData.password}
                                                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                                                            className="w-full pl-11 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                                            placeholder="••••••••"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPassword(!showPassword)}
                                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                        >
                                                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                        </button>
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password *</label>
                                                    <div className="relative">
                                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                                        <input
                                                            type={showPassword ? "text" : "password"}
                                                            value={formData.password_confirm}
                                                            onChange={e => setFormData({ ...formData, password_confirm: e.target.value })}
                                                            className="w-full pl-11 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                                            placeholder="••••••••"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPassword(!showPassword)}
                                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                        >
                                                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Step 2: Role & Assignment */}
                                {currentStep === 2 && (
                                    <div className="space-y-6">
                                        <div>
                                            <h2 className="text-xl font-semibold text-gray-900">Role & Assignment</h2>
                                            <p className="text-gray-500 text-sm mt-1">Set the user's role and permissions</p>
                                        </div>

                                        <div className="space-y-5">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-3">Select Role *</label>
                                                <div className="grid grid-cols-2 gap-3">
                                                    {ROLE_OPTIONS.map((role) => (
                                                        <button
                                                            key={role.value}
                                                            type="button"
                                                            onClick={() => setFormData({ ...formData, role: role.value, tenant: role.value === "SUPER_ADMIN" || role.value === "AGENCY_ADMIN" ? "" : formData.tenant })}
                                                            className={`relative p-4 rounded-xl border-2 transition-all duration-200 text-left ${formData.role === role.value
                                                                ? 'border-blue-500 bg-[#0059CF]/10/50'
                                                                : 'border-gray-200 hover:border-gray-300 bg-white'
                                                                }`}
                                                        >
                                                            {formData.role === role.value && (
                                                                <div className="absolute top-3 right-3 w-5 h-5 bg-[#0059CF] rounded-full flex items-center justify-center">
                                                                    <Check size={12} className="text-white" strokeWidth={3} />
                                                                </div>
                                                            )}
                                                            <role.icon size={20} className={formData.role === role.value ? 'text-[#0059CF]' : 'text-gray-500'} />
                                                            <div className={`font-semibold text-sm ${formData.role === role.value ? 'text-[#0059CF]' : 'text-gray-900'}`}>
                                                                {role.label}
                                                            </div>
                                                            <div className="text-xs text-gray-500 mt-0.5">{role.description}</div>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {(formData.role === "TENANT_ADMIN" || formData.role === "TENANT_USER") && (
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">Assign to Tenant *</label>
                                                    <div className="relative">
                                                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                                        <select
                                                            value={formData.tenant || ""}
                                                            onChange={e => setFormData({ ...formData, tenant: e.target.value || null })}
                                                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all appearance-none"
                                                        >
                                                            <option value="">Select a tenant...</option>
                                                            {tenants.map(tenant => (
                                                                <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <p className="text-xs text-gray-400 mt-1.5">This user will have access to the selected tenant's workspace</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right: Preview / Summary Card */}
                            <div className="hidden lg:block">
                                <div className="sticky top-6">
                                    <div className="bg-gradient-to-br from-indigo-50 to-purple-100 border border-indigo-100 rounded-2xl p-6">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
                                                <User size={24} />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-lg text-gray-900">New User</h3>
                                                <p className="text-gray-500 text-sm">Preview</p>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="bg-white border border-gray-100 rounded-xl p-4">
                                                <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">Name</div>
                                                <div className="font-medium text-gray-900">
                                                    {formData.first_name || formData.last_name
                                                        ? `${formData.first_name} ${formData.last_name}`.trim()
                                                        : "Not set"}
                                                </div>
                                            </div>

                                            <div className="bg-white border border-gray-100 rounded-xl p-4">
                                                <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">Email</div>
                                                <div className="font-medium text-gray-900">{formData.email || "Not set"}</div>
                                            </div>

                                            <div className="bg-white border border-gray-100 rounded-xl p-4">
                                                <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">Role</div>
                                                <div className="font-medium text-gray-900 flex items-center gap-2">
                                                    {(() => {
                                                        const RoleIcon = ROLE_OPTIONS.find(r => r.value === formData.role)?.icon;
                                                        return RoleIcon ? <RoleIcon size={16} /> : null;
                                                    })()}
                                                    {ROLE_OPTIONS.find(r => r.value === formData.role)?.label}
                                                </div>
                                            </div>

                                            {formData.tenant && (formData.role === "TENANT_ADMIN" || formData.role === "TENANT_USER") && (
                                                <div className="bg-white border border-gray-100 rounded-xl p-4">
                                                    <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">Tenant</div>
                                                    <div className="font-medium text-gray-900">
                                                        {tenants.find(t => t.id === formData.tenant)?.name || "Not selected"}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Navigation Buttons */}
                        <div className="flex items-center justify-between pt-8 mt-8 border-t border-gray-100">
                            <button
                                onClick={() => { resetForm(); setViewMode("list"); }}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                            >
                                Cancel
                            </button>
                            <div className="flex gap-3">
                                {currentStep > 1 && (
                                    <button
                                        onClick={prevStep}
                                        className="flex items-center gap-2 px-3 py-1.5 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                                    >
                                        <ArrowLeft size={16} />
                                        Back
                                    </button>
                                )}
                                {currentStep < steps.length ? (
                                    <button
                                        onClick={nextStep}
                                        className="flex items-center gap-2 px-3 py-1.5 text-white bg-[#0059CF] rounded-lg hover:bg-[#004ab3] transition"
                                    >
                                        Continue
                                        <ArrowRight size={16} />
                                    </button>
                                ) : (
                                    <button
                                        onClick={handleSubmit}
                                        disabled={formLoading}
                                        className="flex items-center gap-2 px-3 py-1.5 text-white bg-[#0059CF] rounded-lg hover:bg-[#004ab3] transition disabled:opacity-70"
                                    >
                                        {formLoading ? (
                                            <>
                                                <Loader2 className="animate-spin" size={16} />
                                                Creating...
                                            </>
                                        ) : (
                                            <>
                                                <Check size={16} />
                                                Create User
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Dialog for Delete */}
            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                onClose={() => setConfirmDialog({ isOpen: false, userId: "", userName: "" })}
                onConfirm={handleDeleteConfirm}
                title="Delete User"
                icon={Trash2}
                message={`This action cannot be undone. All data associated with "${confirmDialog.userName}" will be permanently removed.`}
                confirmText="Delete"
                variant="danger"
                confirmationPhrase={`Delete ${confirmDialog.userName}`}
                loading={actionLoading === confirmDialog.userId}
            />

            {/* Confirm Dialog for Deactivate */}
            <ConfirmDialog
                isOpen={deactivateDialog.isOpen}
                onClose={() => setDeactivateDialog({ isOpen: false, userId: "", userName: "" })}
                onConfirm={handleDeactivateConfirm}
                title="Suspend User"
                icon={ShieldAlert}
                message={`This will suspend "${deactivateDialog.userName}" and disable their access to the platform.`}
                confirmText="Suspend"
                variant="warning"
                confirmationPhrase={`Suspend ${deactivateDialog.userName}`}
                loading={actionLoading === deactivateDialog.userId}
            />

            {/* Confirm Dialog for Activate */}
            <ConfirmDialog
                isOpen={activateDialog.isOpen}
                onClose={() => setActivateDialog({ isOpen: false, userId: "", userName: "" })}
                onConfirm={handleActivateConfirm}
                title="Activate User"
                icon={ShieldCheck}
                message={`Are you sure you want to reactivate "${activateDialog.userName}"? They will regain access to the platform.`}
                confirmText="Activate"
                variant="info"
                loading={actionLoading === activateDialog.userId}
            />
        </div>
    );
}
