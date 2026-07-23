"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/auth";
import { settingsService } from "@/services/settings";
import { templatesService } from "@/services/templates";
import {
    Settings,
    User,
    Shield,
    Bell,
    Key,
    Save,
    Loader2,
    Check,
    Eye,
    EyeOff,
    Lock,
    LogOut,
    Gauge,
    RefreshCw,
    Edit,
    X
} from "lucide-react";
import { logger } from "@/lib/utils/logger";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

export default function SettingsPage() {
    const { user, isSuperAdmin, logout } = useAuth();
    const [saving, setSaving] = useState<string | null>(null);
    const [saved, setSaved] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showPasswordModal, setShowPasswordModal] = useState(false);

    const [profileData, setProfileData] = useState({
        first_name: user?.first_name || '',
        last_name: user?.last_name || '',
        email: user?.email || '',
    });

    const [passwordData, setPasswordData] = useState({
        old_password: '',
        new_password: '',
        confirm_password: '',
    });
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    });

    const [securityData, setSecurityData] = useState({
        require_2fa: false,
        session_timeout: 30,
        password_expiry_days: 90,
    });

    const [notificationData, setNotificationData] = useState({
        email_system_alerts: true,
        email_weekly_reports: false,
        email_new_user: true,
    });

    const handleSaveProfile = async () => {
        setSaving('profile');
        setError(null);
        try {
            await settingsService.updateProfile({
                first_name: profileData.first_name,
                last_name: profileData.last_name,
            });
            const updatedUser = { ...user, first_name: profileData.first_name, last_name: profileData.last_name };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setSaved('profile');
            setTimeout(() => setSaved(null), 2000);
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to update profile'));
        } finally {
            setSaving(null);
        }
    };

    const handleChangePassword = async () => {
        if (passwordData.new_password !== passwordData.confirm_password) {
            setError('Passwords do not match');
            return;
        }
        if (!user?.id) {
            setError('User ID not found');
            return;
        }
        setSaving('password');
        setError(null);
        try {
            await settingsService.changePassword(user.id, {
                old_password: passwordData.old_password,
                new_password: passwordData.new_password,
                confirm_password: passwordData.confirm_password,
            });
            setPasswordData({ old_password: '', new_password: '', confirm_password: '' });
            setSaved('password');
            setShowPasswordModal(false);
            setTimeout(() => setSaved(null), 2000);
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to change password'));
        } finally {
            setSaving(null);
        }
    };

    const handleLogoutAllDevices = async () => {
        setSaving('logout');
        try {
            await settingsService.logout();
            logout();
        } catch (err) {
            logout();
        }
    };

    const handleSave = async (section: string) => {
        setSaving(section);
        await new Promise(resolve => setTimeout(resolve, 800));
        setSaving(null);
        setSaved(section);
        setTimeout(() => setSaved(null), 2000);
    };

    // Client/Tenant Data Fetching
    const [tenantData, setTenantData] = useState<any | null>(null);
    const [tenantLoading, setTenantLoading] = useState(false);
    const [businessProfilePic, setBusinessProfilePic] = useState<string>('');

    useEffect(() => {
        const fetchTenantData = async () => {
            if (!user?.tenant) return;

            setTenantLoading(true);
            try {
                // For TENANT_ADMIN and TENANT_USER, use the my-tenant endpoint
                if (user.role === 'TENANT_ADMIN' || user.role === 'TENANT_USER') {
                    const data = await settingsService.getMyTenant();
                    setTenantData(data);
                } else if (isSuperAdmin || user.role === 'AGENCY_ADMIN') {
                    // Super Admin and Agency Admin use administrative endpoints
                    const { clientsService, agencyClientsService } = await import("@/services/clients");
                    let data;

                    if (user.role === 'AGENCY_ADMIN') {
                        data = await agencyClientsService.getClient(user.tenant);
                    } else {
                        data = await clientsService.getClient(user.tenant);
                    }

                    setTenantData(data);
                }
            } catch (err: any) {
                const status = err.response?.status || err.status;
                // Quiet 403 (Forbidden) and 404 as some roles may not have access
                if (status !== 403 && status !== 404) {
                    logger.error("Failed to fetch tenant data:", err);
                }
            } finally {
                setTenantLoading(false);
            }
        };

        fetchTenantData();
    }, [user?.tenant, user?.role, isSuperAdmin]);

    // Fetch WhatsApp Business Profile picture
    useEffect(() => {
        const fetchBusinessProfile = async () => {
            if (!user?.tenant) return;
            try {
                const res = await templatesService.getBusinessProfile();
                if (res.success && res.profile?.profile_picture_url) {
                    setBusinessProfilePic(res.profile.profile_picture_url);
                }
            } catch {
                // Silently fail - profile picture is non-critical
            }
        };
        fetchBusinessProfile();
    }, [user?.tenant]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-semibold text-[#0F172A] flex items-center gap-3 font-heading">
                    <div className="w-10 h-10 bg-[#0059CF]/10 rounded-xl flex items-center justify-center border border-[#0059CF]/20">
                        <Settings size={18} className="text-[#0059CF]" />
                    </div>
                    Settings
                </h1>
                <p className="text-[#475569] mt-1.5 text-sm ml-[52px]">Manage your account and preferences</p>
            </div>

            {/* Error Banner */}
            {error && (
                <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex items-center gap-3">
                    <X size={16} className="text-red-500" />
                    <p className="text-sm text-red-600 flex-1">{error}</p>
                    <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
                        <X size={16} />
                    </button>
                </div>
            )}
            {/* Main 2-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                {/* Left Column - Account & Client (wider) */}
                <div className="lg:col-span-3 space-y-6">
                    {/* User Profile Section */}
                    <section>
                        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Personal Profile</h2>
                        <div className="bg-white rounded-2xl border border-gray-200/60 overflow-hidden">
                            {/* Profile Row */}
                            <div className="p-5 border-b border-gray-100">
                                <div className="flex items-start gap-4">
                                    <div className="w-14 h-14 bg-[#0059CF] rounded-2xl flex items-center justify-center text-white font-semibold text-xl">
                                        {profileData.first_name?.charAt(0) || 'U'}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                                            <h3 className="font-semibold text-gray-800 text-lg">{profileData.first_name} {profileData.last_name}</h3>
                                            {tenantData?.name ? (
                                                <span className="px-2.5 py-0.5 bg-[#0059CF]/10 text-[#0059CF] text-[10px] font-semibold rounded-full uppercase">
                                                    {user?.role?.replace('_', ' ')} ~ {tenantData.name} Admin
                                                </span>
                                            ) : (
                                                <span className="px-2.5 py-0.5 bg-[#0059CF]/10 text-[#0059CF] text-[10px] font-semibold rounded-full uppercase">{user?.role?.replace('_', ' ')}</span>
                                            )}
                                        </div>
                                        <p className="text-sm text-gray-500">{profileData.email}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4 mt-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
                                        <input
                                            type="text"
                                            value={profileData.first_name}
                                            onChange={(e) => setProfileData({ ...profileData, first_name: e.target.value })}
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder="Enter your first name"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Last Name *</label>
                                        <input
                                            type="text"
                                            value={profileData.last_name}
                                            onChange={(e) => setProfileData({ ...profileData, last_name: e.target.value })}
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder="Enter your last name"
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end mt-4">
                                    <button
                                        onClick={handleSaveProfile}
                                        disabled={saving === 'profile'}
                                        className="flex items-center gap-2 px-5 py-2.5 bg-[#0059CF] text-white text-sm font-medium rounded-xl hover:bg-[#004ab3] transition-all disabled:opacity-50"
                                    >
                                        {saving === 'profile' ? <Loader2 size={14} className="animate-spin" /> : saved === 'profile' ? <Check size={14} /> : <Save size={14} />}
                                        {saved === 'profile' ? 'Saved!' : 'Save Profile'}
                                    </button>
                                </div>
                            </div>

                            {/* Security Actions */}
                            <div className="divide-y divide-gray-100">
                                <button
                                    onClick={() => setShowPasswordModal(true)}
                                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                                            <Key size={18} className="text-indigo-500" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-800">Change Password</p>
                                            <p className="text-xs text-gray-400">Update your account password</p>
                                        </div>
                                    </div>
                                    <span className="text-gray-300 text-lg">→</span>
                                </button>
                                <button
                                    onClick={handleLogoutAllDevices}
                                    disabled={saving === 'logout'}
                                    className="w-full flex items-center justify-between p-4 hover:bg-red-50/50 transition-colors text-left"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                                            <LogOut size={18} className="text-red-500" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-red-600">Logout All Devices</p>
                                            <p className="text-xs text-gray-400">Sign out from all active sessions</p>
                                        </div>
                                    </div>
                                    {saving === 'logout' && <Loader2 size={16} className="animate-spin text-red-400" />}
                                </button>
                            </div>
                        </div>
                    </section>

                    {/* Client Details Section */}
                    {user?.tenant && (
                        <section>
                            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Client Details</h2>
                            <div className="bg-white rounded-2xl border border-gray-200/60 overflow-hidden">
                                <div className="p-5">
                                    {tenantLoading ? (
                                        <div className="flex items-center justify-center py-8">
                                            <Loader2 size={24} className="animate-spin text-[#0059CF]" />
                                        </div>
                                    ) : tenantData ? (
                                        <div className="flex items-start gap-4">
                                            <div className="w-14 h-14 rounded-full flex items-center justify-center overflow-hidden shrink-0">
                                                {businessProfilePic ? (
                                                    <img
                                                        src={businessProfilePic}
                                                        alt={tenantData.name || 'Business'}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold text-xl">
                                                        {tenantData.name?.charAt(0) || 'C'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8">
                                                <div>
                                                    <label className="text-xs font-medium text-gray-500 block mb-1">Company Name</label>
                                                    <p className="font-semibold text-gray-800 text-lg">{tenantData.name}</p>
                                                </div>
                                                <div>
                                                    <label className="text-xs font-medium text-gray-500 block mb-1">Business Type</label>
                                                    <p className="font-medium text-gray-700 capitalize">{tenantData.business_type?.replace('_', ' ') || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <label className="text-xs font-medium text-gray-500 block mb-1">Current Plan</label>
                                                    <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-lg uppercase tracking-wide border border-emerald-100">
                                                        {tenantData.plan_type || 'Standard'}
                                                    </span>
                                                </div>
                                                <div>
                                                    <label className="text-xs font-medium text-gray-500 block mb-1">Account Status</label>
                                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${tenantData.status === 'ACTIVE'
                                                        ? 'bg-emerald-50 text-emerald-600'
                                                        : tenantData.status === 'SUSPENDED'
                                                            ? 'bg-red-50 text-red-600'
                                                            : 'bg-gray-50 text-gray-600'
                                                        }`}>
                                                        {tenantData.status || 'Unknown'}
                                                    </span>
                                                </div>
                                                {tenantData.domain && (
                                                    <div className="col-span-full mt-2 pt-4 border-t border-gray-50">
                                                        <label className="text-xs font-medium text-gray-500 block mb-1">Registered Domain</label>
                                                        <p className="font-mono text-sm text-gray-600 bg-gray-50 inline-block px-2 py-1 rounded-md border border-gray-200">
                                                            {tenantData.domain}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center py-6 text-gray-400 text-sm">
                                            Unable to load client details
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>
                    )}
                </div>

                {/* Right Column - Preferences + Admin */}
                <div className="lg:col-span-2 space-y-6">
                    <section>
                        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Preferences</h2>
                        <div className="bg-white rounded-2xl border border-gray-200/60 overflow-hidden">
                            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 bg-amber-50 rounded-lg flex items-center justify-center">
                                        <Bell size={16} className="text-amber-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-800">Email Notifications</p>
                                        <p className="text-xs text-gray-400">Configure what emails you receive</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleSave('notifications')}
                                    disabled={saving === 'notifications'}
                                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 text-white text-xs font-medium rounded-lg hover:bg-amber-600 transition-colors disabled:opacity-50"
                                >
                                    {saving === 'notifications' ? <Loader2 size={12} className="animate-spin" /> : saved === 'notifications' ? <Check size={12} /> : <Save size={12} />}
                                    Save
                                </button>
                            </div>
                            <div className="divide-y divide-gray-100">
                                {[
                                    { key: 'email_system_alerts', label: 'System Alerts', desc: 'Important system notifications' },
                                    { key: 'email_weekly_reports', label: 'Weekly Reports', desc: 'Summary of weekly activity' },
                                    { key: 'email_new_user', label: 'New Users', desc: 'When new users register' },
                                ].map((item) => (
                                    <div key={item.key} className="flex items-center justify-between p-4">
                                        <div>
                                            <p className="text-sm font-medium text-gray-700">{item.label}</p>
                                            <p className="text-xs text-gray-400">{item.desc}</p>
                                        </div>
                                        <ToggleSwitch
                                            enabled={notificationData[item.key as keyof typeof notificationData]}
                                            onChange={() => setNotificationData({ ...notificationData, [item.key]: !notificationData[item.key as keyof typeof notificationData] })}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>


                </div>
            </div>

            {/* Password Modal */}
            {showPasswordModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowPasswordModal(false)} />
                    <div className="relative bg-white rounded-2xl w-full max-w-md p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                                    <Key size={18} className="text-indigo-600" />
                                </div>
                                <h2 className="text-lg font-semibold text-gray-800">Change Password</h2>
                            </div>
                            <button onClick={() => setShowPasswordModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                                <X size={18} className="text-gray-400" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            {[
                                { key: 'old_password', label: 'Current Password', show: 'current' },
                                { key: 'new_password', label: 'New Password', show: 'new' },
                                { key: 'confirm_password', label: 'Confirm Password', show: 'confirm' },
                            ].map((field) => (
                                <div key={field.key}>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">{field.label}</label>
                                    <div className="relative">
                                        <input
                                            type={showPasswords[field.show as keyof typeof showPasswords] ? 'text' : 'password'}
                                            value={passwordData[field.key as keyof typeof passwordData]}
                                            onChange={(e) => setPasswordData({ ...passwordData, [field.key]: e.target.value })}
                                            className="w-full px-4 py-3 pr-10 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 outline-none text-sm"
                                            placeholder="••••••••"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPasswords({ ...showPasswords, [field.show]: !showPasswords[field.show as keyof typeof showPasswords] })}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                        >
                                            {showPasswords[field.show as keyof typeof showPasswords] ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowPasswordModal(false)}
                                className="flex-1 py-3 text-sm font-medium text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleChangePassword}
                                disabled={saving === 'password' || !passwordData.old_password || !passwordData.new_password || passwordData.new_password !== passwordData.confirm_password}
                                className="flex-1 py-3 text-sm font-medium text-white bg-indigo-500 rounded-xl hover:bg-indigo-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {saving === 'password' ? <Loader2 size={16} className="animate-spin" /> : <Key size={16} />}
                                Update Password
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Quota Edit Modal */}

        </div>
    );
}

// Clean Toggle Switch
function ToggleSwitch({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={onChange}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#0059CF] focus:ring-offset-2 ${enabled ? 'bg-[#0059CF]' : 'bg-gray-200'}`}
        >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
    );
}
