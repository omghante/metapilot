"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Building2, User, ShieldAlert, ShieldCheck,
  Trash2, Loader2, Globe, Mail, Phone, Check
} from "lucide-react";
import { agenciesService } from "@/services/agencies";
import { usersService } from "@/services/users";
import { Agency } from "@/types";
import { useBreadcrumb } from "@/context/breadcrumb";
import { logger } from "@/lib/utils/logger";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

type DetailsTab = "overview" | "admin";

export default function AgencyDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { setCustomSegments, clearCustomSegments } = useBreadcrumb();

  const [agency, setAgency] = useState<Agency | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [detailsTab, setDetailsTab] = useState<DetailsTab>("overview");
  const [detailsError, setDetailsError] = useState("");
  const [agencyAdminId, setAgencyAdminId] = useState<string | null>(null);

  const [editData, setEditData] = useState({
    name: "",
    website_url: "",
    plan_type: "STARTER" as "STARTER" | "PROFESSIONAL" | "ENTERPRISE",
    contact_email: "",
    phone: "",
    admin_first_name: "",
    admin_last_name: "",
    admin_email: "",
  });

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    action: "delete" | "suspend" | "activate" | null;
    confirmPhrase: string;
    inputValue: string;
  }>({ isOpen: false, action: null, confirmPhrase: "", inputValue: "" });

  // Update breadcrumb
  useEffect(() => {
    if (agency) {
      setCustomSegments([{ name: agency.name }]);
    }
    return () => {
      clearCustomSegments();
    };
  }, [agency, setCustomSegments, clearCustomSegments]);

  // Fetch agency data
  useEffect(() => {
    const fetchAgencyDetails = async () => {
      try {
        const resolvedParams = await params;
        const agencyId = resolvedParams.id;

        // Fetch agency details
        const agencyData = await agenciesService.getAgency(agencyId);
        setAgency(agencyData);

        // Prepare edit data
        const newEditData = {
          name: agencyData.name || "",
          website_url: agencyData.website_url || "",
          plan_type: (agencyData.plan_type || "STARTER") as "STARTER" | "PROFESSIONAL" | "ENTERPRISE",
          contact_email: agencyData.contact_email || "",
          phone: agencyData.phone || "",
          admin_first_name: "",
          admin_last_name: "",
          admin_email: agencyData.owner_email || agencyData.contact_email || "",
        };

        // Users fetch removed to avoid 404 on unsupported endpoint
        setEditData(newEditData);
      } catch (error) {
        logger.error("Failed to fetch agency details", error);
        setDetailsError("Failed to load agency details");
      } finally {
        setLoading(false);
      }
    };

    fetchAgencyDetails();
  }, [params]);

  // Confirm dialog handlers
  const openSuspendConfirm = () => {
    if (!agency) return;
    setConfirmDialog({
      isOpen: true,
      action: "suspend",
      confirmPhrase: `Suspend ${agency.name}`,
      inputValue: "",
    });
  };

  const openActivateConfirm = () => {
    if (!agency) return;
    setConfirmDialog({
      isOpen: true,
      action: "activate",
      confirmPhrase: `Activate ${agency.name}`,
      inputValue: "",
    });
  };

  const openDeleteConfirm = () => {
    if (!agency) return;
    setConfirmDialog({
      isOpen: true,
      action: "delete",
      confirmPhrase: `Delete ${agency.name}`,
      inputValue: "",
    });
  };

  const closeConfirmDialog = () => {
    setConfirmDialog({ isOpen: false, action: null, confirmPhrase: "", inputValue: "" });
  };

  const handleConfirmAction = async () => {
    if (!agency || confirmDialog.inputValue !== confirmDialog.confirmPhrase) return;

    setActionLoading(true);
    try {
      if (confirmDialog.action === "delete") {
        await agenciesService.deleteAgency(agency.id);
        router.push("/dashboard/agencies");
        return;
      } else if (confirmDialog.action === "suspend") {
        await agenciesService.suspendAgency(agency.id);
        setAgency({ ...agency, is_suspended: true });
      } else if (confirmDialog.action === "activate") {
        await agenciesService.activateAgency(agency.id);
        setAgency({ ...agency, is_suspended: false });
      }
      closeConfirmDialog();
    } catch (error) {
      logger.error(`Failed to ${confirmDialog.action} agency`, error);
    } finally {
      setActionLoading(false);
    }
  };

  // Update agency handler
  const handleUpdateAgency = async () => {
    if (!agency) return;
    setLoading(true);
    setDetailsError("");

    try {
      // Update agency details
      await agenciesService.updateAgency(agency.id, {
        name: editData.name,
        website_url: editData.website_url,
        plan_type: editData.plan_type,
        contact_email: editData.contact_email,
        phone: editData.phone,
      });

      // Update admin user if we have admin ID
      if (agencyAdminId) {
        try {
          await usersService.updateUser(agencyAdminId, {
            first_name: editData.admin_first_name,
            last_name: editData.admin_last_name,
          });
        } catch (err) {
          // User update failed silently
        }
      }

      router.push("/dashboard/agencies");
    } catch (error: unknown) {
      setDetailsError(getErrorMessage(error, 'Failed to update agency'));
    } finally {
      setLoading(false);
    }
  };

  if (loading && !agency) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-[#0059CF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!agency) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Agency not found</p>
        <Link href="/dashboard/agencies" className="text-[#0059CF] hover:underline mt-2 inline-block">
          Back to Agencies
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/dashboard/agencies"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-gray-600 transition mb-2 text-sm font-medium"
          >
            <ArrowLeft size={16} />
            Back to Agencies
          </Link>
          <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">
            {agency.name}
          </h1>
        </div>
      </div>

      {/* Agency Info Card */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {/* Status & Meta Bar */}
        <div className="px-8 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center gap-4">
            {agency.is_suspended ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-red-50 text-red-600 rounded-full">
                <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                Suspended
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                Active
              </span>
            )}
            <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
              {agency.plan_type || 'STARTER'}
            </span>
            <span className="text-sm text-gray-500">
              Created {new Date(agency.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>

        {/* Tab Navigation with Actions */}
        <div className="px-8 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex gap-1">
              {[
                { id: "overview" as DetailsTab, label: "Overview", icon: Building2 },
                { id: "admin" as DetailsTab, label: "Admin Account", icon: User },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setDetailsTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-4 text-sm font-medium border-b-2 transition ${detailsTab === tab.id
                    ? "border-[#0059CF] text-[#0059CF]"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {agency.is_suspended ? (
                <button
                  onClick={openActivateConfirm}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl font-medium text-sm hover:bg-emerald-100 transition border border-emerald-100"
                >
                  <ShieldCheck size={16} />
                  Activate
                </button>
              ) : (
                <button
                  onClick={openSuspendConfirm}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 rounded-xl font-medium text-sm hover:bg-amber-100 transition border border-amber-100"
                >
                  <ShieldAlert size={16} />
                  Suspend
                </button>
              )}
              <button
                onClick={openDeleteConfirm}
                className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl font-medium text-sm hover:bg-red-100 transition border border-red-100"
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-8 relative">
          {/* Loading Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
              <Loader2 className="animate-spin text-[#0059CF]" size={32} />
            </div>
          )}

          {detailsError && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100">
              {detailsError}
            </div>
          )}

          {/* Overview Tab */}
          {detailsTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Agency Information */}
                <div className="space-y-5">
                  <h3 className="text-lg font-semibold text-gray-900">Agency Information</h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Agency Name</label>
                    <input
                      type="text"
                      value={editData.name}
                      onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      placeholder="Agency name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Website URL</label>
                    <div className="relative">
                      <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input
                        type="url"
                        value={editData.website_url}
                        onChange={(e) => setEditData({ ...editData, website_url: e.target.value })}
                        className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contact Email</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input
                        type="email"
                        value={editData.contact_email}
                        onChange={(e) => setEditData({ ...editData, contact_email: e.target.value })}
                        className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        placeholder="contact@agency.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input
                        type="tel"
                        value={editData.phone}
                        onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                        className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>
                </div>

                {/* Subscription Plan */}
                <div className="space-y-5">
                  <h3 className="text-lg font-semibold text-gray-900">Subscription Plan</h3>

                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { id: 'STARTER', name: 'Starter', price: '$29', desc: 'Small teams' },
                      { id: 'PROFESSIONAL', name: 'Professional', price: '$79', desc: 'Growing biz' },
                      { id: 'ENTERPRISE', name: 'Enterprise', price: '$199', desc: 'Large orgs' },
                    ].map((plan) => (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setEditData({ ...editData, plan_type: plan.id as "STARTER" | "PROFESSIONAL" | "ENTERPRISE" })}
                        className={`relative p-4 rounded-xl border-2 transition-all text-left ${editData.plan_type === plan.id
                          ? 'border-[#0059CF] bg-[#0059CF]/5'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                          }`}
                      >
                        <div className="flex items-start gap-4">
                          {/* Selection indicator on the left */}
                          <div className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${editData.plan_type === plan.id
                            ? 'bg-[#0059CF] border-[#0059CF]'
                            : 'border-gray-200 bg-white'
                            }`}>
                            {editData.plan_type === plan.id && (
                              <Check size={12} className="text-white" strokeWidth={3} />
                            )}
                          </div>

                          <div className="flex-1 flex items-center justify-between">
                            <div>
                              <div className={`font-semibold ${editData.plan_type === plan.id ? 'text-[#0059CF]' : 'text-gray-900'}`}>
                                {plan.name}
                              </div>
                              <div className="text-sm text-gray-500">{plan.desc}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-gray-900">{plan.price}</div>
                              <div className="text-xs text-gray-400">/month</div>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Admin Account Tab */}
          {detailsTab === "admin" && (
            <div className="space-y-6 max-w-xl">
              <h3 className="text-lg font-semibold text-gray-900">Admin Account Details</h3>

              <div className="p-3 bg-[#0059CF]/10 rounded-xl border border-blue-100">
                <p className="text-sm text-[#004ab3]">
                  <strong>Note:</strong> Email cannot be changed. To change admin email, create a new admin user.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                  <input
                    type="text"
                    value={editData.admin_first_name}
                    onChange={(e) => setEditData({ ...editData, admin_first_name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="First name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                  <input
                    type="text"
                    value={editData.admin_last_name}
                    onChange={(e) => setEditData({ ...editData, admin_last_name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="Last name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="email"
                    value={editData.admin_email}
                    disabled
                    className="w-full pl-11 pr-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed"
                    placeholder="admin@example.com"
                  />
                </div>
              </div>

              {!agencyAdminId && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
                  <p className="text-sm text-amber-700">
                    No admin user found for this agency. Admin details cannot be edited.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with Save Button */}
        <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <Link
            href="/dashboard/agencies"
            className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 text-sm font-medium rounded-xl transition"
          >
            Cancel
          </Link>
          <button
            onClick={handleUpdateAgency}
            disabled={loading || !editData.name.trim()}
            className="px-5 py-2.5 bg-[#0059CF] text-white text-sm font-medium rounded-xl hover:bg-[#004ab3] transition disabled:opacity-50 flex items-center gap-2"
          >
            {loading && <Loader2 className="animate-spin" size={16} />}
            Save Changes
          </button>
        </div>
      </div>

      {/* Confirm Dialog */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                {confirmDialog.action === "delete" && <Trash2 className="text-red-500" size={20} />}
                {confirmDialog.action === "suspend" && <ShieldAlert className="text-amber-500" size={20} />}
                {confirmDialog.action === "activate" && <ShieldCheck className="text-emerald-500" size={20} />}
                {confirmDialog.action === "delete" ? "Delete Agency" :
                  confirmDialog.action === "suspend" ? "Suspend Agency" : "Activate Agency"}
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-600 text-sm">
                {confirmDialog.action === "delete"
                  ? `This action cannot be undone. All data associated with "${agency.name}" will be permanently removed.`
                  : confirmDialog.action === "suspend"
                    ? `This will suspend "${agency.name}" and disable their access.`
                    : `This will activate "${agency.name}" and restore their access.`
                }
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-900">{confirmDialog.confirmPhrase}</span> to confirm:
                </label>
                <input
                  type="text"
                  value={confirmDialog.inputValue}
                  onChange={(e) => setConfirmDialog({ ...confirmDialog, inputValue: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="Type the phrase to confirm"
                  autoFocus
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={closeConfirmDialog}
                className="px-5 py-2.5 text-gray-600 font-medium rounded-xl hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                disabled={confirmDialog.inputValue !== confirmDialog.confirmPhrase || actionLoading}
                className={`px-5 py-2.5 font-medium rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 ${confirmDialog.action === "delete"
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : confirmDialog.action === "suspend"
                    ? "bg-amber-500 text-white hover:bg-amber-600"
                    : "bg-emerald-500 text-white hover:bg-emerald-600"
                  }`}
              >
                {actionLoading && <Loader2 className="animate-spin" size={16} />}
                {confirmDialog.action === "delete" ? "Delete" :
                  confirmDialog.action === "suspend" ? "Suspend" : "Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
