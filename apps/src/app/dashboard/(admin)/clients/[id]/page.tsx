"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Building2, User, MessageSquare, ShieldAlert, ShieldCheck,
  Trash2, Loader2, Globe, Mail, Phone, Key, Eye, EyeOff, Check,
  ShoppingCart, Monitor, Briefcase, Store, HeartPulse, BookOpen, Package
} from "lucide-react";
import { clientsService } from "@/services/clients";
import { agenciesService } from "@/services/agencies";
import { usersService } from "@/services/users";
import { Tenant, Agency } from "@/types";
import { useAuth } from "@/context/auth";
import { useBreadcrumb } from "@/context/breadcrumb";
import { logger } from "@/lib/utils/logger";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

type DetailsTab = "overview" | "admin" | "whatsapp" | "webhook";

const businessTypes = [
  { value: 'ECOMMERCE', label: 'E-Commerce', icon: ShoppingCart },
  { value: 'SAAS', label: 'SaaS', icon: Monitor },
  { value: 'AGENCY', label: 'Agency', icon: Briefcase },
  { value: 'RETAIL', label: 'Retail', icon: Store },
  { value: 'HEALTHCARE', label: 'Healthcare', icon: HeartPulse },
  { value: 'EDUCATION', label: 'Education', icon: BookOpen },
  { value: 'OTHER', label: 'Other', icon: Package },
];

export default function ClientDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { isSuperAdmin } = useAuth();
  const router = useRouter();
  const { setCustomSegments, clearCustomSegments } = useBreadcrumb();

  const [client, setClient] = useState<Tenant | null>(null);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [detailsTab, setDetailsTab] = useState<DetailsTab>("overview");
  const [detailsError, setDetailsError] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [clientAdminId, setClientAdminId] = useState<string | null>(null);
  const [showAccessToken, setShowAccessToken] = useState(false);

  const [editData, setEditData] = useState({
    name: "",
    plan_type: "STARTER",
    business_type: "",
    domain: "",
    agency: "" as string | null,
    admin_first_name: "",
    admin_last_name: "",
    admin_email: "",
    admin_phone: "",
    wa_access_token: "",
    wa_phone_number_id: "",
    wa_business_account_id: "",
    wa_webhook_verify_token: "",
    configuredKeys: [] as string[],
  });

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    action: "delete" | "suspend" | "activate" | null;
    confirmPhrase: string;
    inputValue: string;
  }>({ isOpen: false, action: null, confirmPhrase: "", inputValue: "" });

  // Protect route
  useEffect(() => {
    if (!isSuperAdmin) {
      router.push("/dashboard");
    }
  }, [isSuperAdmin, router]);

  // Update breadcrumb
  useEffect(() => {
    if (client) {
      setCustomSegments([{ name: client.name }]);
    }
    return () => {
      clearCustomSegments();
    };
  }, [client, setCustomSegments, clearCustomSegments]);

  // Fetch client data
  useEffect(() => {
    const fetchClientDetails = async () => {
      try {
        const resolvedParams = await params;
        const clientId = resolvedParams.id;

        // Load agencies
        agenciesService.getAgencies()
          .then(data => setAgencies(data.results))
          .catch(err => logger.error("Failed to load agencies", err));

        // Fetch client details
        const [clientData, usersData, configs] = await Promise.all([
          clientsService.getClient(clientId),
          clientsService.getClientUsers(clientId),
          clientsService.getClientConfigs(clientId)
        ]);

        setClient(clientData);

        // Prepare edit data
        const newEditData = {
          name: clientData.name,
          plan_type: clientData.plan_type || "STARTER",
          business_type: (clientData as any).business_type || "",
          domain: clientData.domain || "",
          agency: (clientData as any).agency || null,
          admin_first_name: "",
          admin_last_name: "",
          admin_email: "",
          admin_phone: "",
          wa_access_token: "",
          wa_phone_number_id: "",
          wa_business_account_id: "",
          wa_webhook_verify_token: "",
          configuredKeys: [] as string[],
        };

        // Admin user data
        if (usersData && usersData.length > 0) {
          const adminUser = usersData.find((u: any) => u.role === 'TENANT_ADMIN') || usersData[0];
          if (adminUser) {
            setClientAdminId(adminUser.id);
            newEditData.admin_first_name = adminUser.first_name || "";
            newEditData.admin_last_name = adminUser.last_name || "";
            newEditData.admin_email = adminUser.email || "";
            newEditData.admin_phone = (adminUser as any).phone || "";
          }
        }

        // WhatsApp config - SuperAdmin gets plaintext values from backend
        if (configs && configs.length > 0) {
          const configMap: Record<string, string> = {};
          configs.forEach((cfg: any) => {
            if (cfg.key_name && cfg.masked_value !== undefined) {
              configMap[cfg.key_name] = cfg.masked_value;
            }
          });

          if (configMap.access_token) newEditData.wa_access_token = configMap.access_token;
          if (configMap.phone_number_id) newEditData.wa_phone_number_id = configMap.phone_number_id;
          if (configMap.business_account_id) newEditData.wa_business_account_id = configMap.business_account_id;
          newEditData.configuredKeys = Object.keys(configMap);
        }

        setEditData(newEditData);
      } catch (error: any) {
        if (error.response?.status === 403) {
          setDetailsError("Permission denied: You do not have access to view this client's details.");
        } else {
          logger.error("Failed to fetch client details", error);
          setDetailsError("Failed to load client details. The resource may not exist.");
        }
      } finally {
        setLoading(false);
      }
    };

    if (isSuperAdmin) {
      fetchClientDetails();
    }
  }, [params, isSuperAdmin]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
            Active
          </span>
        );
      case 'SUSPENDED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-red-50 text-red-600 rounded-full">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
            Suspended
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
            {status}
          </span>
        );
    }
  };

  // Confirm dialog handlers
  const openSuspendConfirm = () => {
    if (!client) return;
    setConfirmDialog({
      isOpen: true,
      action: "suspend",
      confirmPhrase: `Suspend ${client.name}`,
      inputValue: "",
    });
  };

  const openActivateConfirm = () => {
    if (!client) return;
    setConfirmDialog({
      isOpen: true,
      action: "activate",
      confirmPhrase: `Activate ${client.name}`,
      inputValue: "",
    });
  };

  const openDeleteConfirm = () => {
    if (!client) return;
    setConfirmDialog({
      isOpen: true,
      action: "delete",
      confirmPhrase: `Delete ${client.name}`,
      inputValue: "",
    });
  };

  const closeConfirmDialog = () => {
    setConfirmDialog({ isOpen: false, action: null, confirmPhrase: "", inputValue: "" });
  };

  const handleConfirmAction = async () => {
    if (!client || confirmDialog.inputValue !== confirmDialog.confirmPhrase) return;

    setActionLoading(true);
    try {
      if (confirmDialog.action === "delete") {
        await clientsService.deleteClient(client.id);
        router.push("/dashboard/clients");
        return;
      } else if (confirmDialog.action === "suspend") {
        await clientsService.suspendClient(client.id);
        setClient({ ...client, status: "SUSPENDED" });
      } else if (confirmDialog.action === "activate") {
        await clientsService.activateClient(client.id);
        setClient({ ...client, status: "ACTIVE" });
      }
      closeConfirmDialog();
    } catch (error) {
      logger.error(`Failed to ${confirmDialog.action} client`, error);
    } finally {
      setActionLoading(false);
    }
  };

  // Update client handler
  const handleUpdateClient = async () => {
    if (!client) return;
    setLoading(true);
    setDetailsError("");

    try {
      // Update client details
      await clientsService.updateClient(client.id, {
        name: editData.name,
        plan_type: editData.plan_type,
        business_type: editData.business_type,
        domain: editData.domain,
        agency: editData.agency || undefined,
      });

      // Update admin user if we have admin ID
      if (clientAdminId) {
        try {
          await usersService.updateUser(clientAdminId, {
            first_name: editData.admin_first_name,
            last_name: editData.admin_last_name,
            phone: editData.admin_phone,
          });
        } catch (err) {
          // User update failed silently
        }
      }

      // Update WhatsApp config - each key must be sent separately
      // IMPORTANT: Skip masked values (containing ●) to avoid saving masked display values
      const configUpdates = [
        { key_name: 'access_token', value: editData.wa_access_token },
        { key_name: 'phone_number_id', value: editData.wa_phone_number_id },
        { key_name: 'business_account_id', value: editData.wa_business_account_id },
        { key_name: 'webhook_verify_token', value: editData.wa_webhook_verify_token },
      ];

      for (const config of configUpdates) {
        // Skip if empty or contains masked characters (●) from the display
        if (config.value && config.value.trim() && !config.value.includes('●')) {
          try {
            await clientsService.addClientConfig(client.id, {
              provider: 'META_WHATSAPP',
              key_name: config.key_name,
              value: config.value,
            });
          } catch (err) {
            logger.error(`Failed to update ${config.key_name}`, err);
          }
        }
      }

      router.push("/dashboard/clients");
    } catch (error: unknown) {
      setDetailsError(getErrorMessage(error, 'Failed to update client'));
    } finally {
      setLoading(false);
    }
  };

  if (!isSuperAdmin) return null;

  if (loading && !client) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-[#0059CF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Client not found</p>
        <Link href="/dashboard/clients" className="text-[#0059CF] hover:underline mt-2 inline-block">
          Back to Clients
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
            href="/dashboard/clients"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-all group mb-4"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
            Back to Clients
          </Link>
          <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">
            {client.name}
          </h1>
        </div>
      </div>

      {/* Client Info Card */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {/* Status & Meta Bar */}
        <div className="px-8 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center gap-4">
            {getStatusBadge(client.status)}
            <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
              {client.plan_type}
            </span>
            <span className="text-sm text-gray-500">
              Created {new Date(client.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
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
                { id: "whatsapp" as DetailsTab, label: "WhatsApp API", icon: MessageSquare },
                { id: "webhook" as DetailsTab, label: "Webhook", icon: Globe },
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
              {client.status === 'SUSPENDED' ? (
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
                {/* Business Information */}
                <div className="space-y-5">
                  <h3 className="text-lg font-semibold text-gray-900">Business Information</h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Client Name</label>
                    <input
                      type="text"
                      value={editData.name}
                      onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      placeholder="Client name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Domain</label>
                    <div className="relative">
                      <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input
                        type="text"
                        value={editData.domain}
                        onChange={(e) => setEditData({ ...editData, domain: e.target.value })}
                        className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        placeholder="client.example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Business Type</label>
                    <div className="grid grid-cols-4 gap-2">
                      {businessTypes.map((type) => (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => setEditData({ ...editData, business_type: type.value })}
                          className={`flex flex-col items-center gap-1 px-3 py-3 rounded-xl border-2 transition-all ${editData.business_type === type.value
                            ? 'border-blue-500 bg-[#0059CF]/10'
                            : 'border-gray-200 hover:border-gray-300 bg-white'
                            }`}
                        >
                          <type.icon size={20} className={editData.business_type === type.value ? 'text-[#0059CF]' : 'text-gray-500'} />
                          <span className={`text-xs font-medium ${editData.business_type === type.value ? 'text-[#0059CF]' : 'text-gray-600'}`}>
                            {type.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Parent Agency</label>
                    <select
                      value={editData.agency || ""}
                      onChange={(e) => setEditData({ ...editData, agency: e.target.value || null })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    >
                      <option value="">No Agency (Direct Client)</option>
                      {agencies.map(agency => (
                        <option key={agency.id} value={agency.id}>{agency.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Subscription Plan */}
                <div className="space-y-5">
                  <h3 className="text-lg font-semibold text-gray-900">Subscription Plan</h3>

                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { id: 'STARTER', name: 'Starter', price: '$29', desc: 'Small teams', features: ['1K msgs/mo', '1 user'] },
                      { id: 'PROFESSIONAL', name: 'Professional', price: '$79', desc: 'Growing biz', features: ['10K msgs/mo', '5 users'] },
                      { id: 'ENTERPRISE', name: 'Enterprise', price: '$199', desc: 'Large orgs', features: ['Unlimited', 'Custom'] },
                    ].map((plan) => (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setEditData({ ...editData, plan_type: plan.id })}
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="tel"
                    value={editData.admin_phone}
                    onChange={(e) => setEditData({ ...editData, admin_phone: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              {!clientAdminId && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
                  <p className="text-sm text-amber-700">
                    No admin user found for this client. Admin details cannot be edited.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* WhatsApp Config Tab */}
          {detailsTab === "whatsapp" && (
            <div className="space-y-6 max-w-2xl">
              <h3 className="text-lg font-semibold text-gray-900">WhatsApp API Configuration</h3>

              <div className="p-4 bg-green-50 rounded-xl border border-green-100 flex items-start gap-3">
                <MessageSquare className="text-green-600 mt-0.5" size={18} />
                <p className="text-sm text-green-700">
                  Get these credentials from Meta Business Suite → WhatsApp → API Setup
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Access Token
                  {editData.configuredKeys?.includes('access_token') && (
                    <span className="ml-2 text-xs text-emerald-600 font-normal">✓ Configured</span>
                  )}
                </label>
                <textarea
                  value={editData.wa_access_token}
                  onChange={(e) => setEditData({ ...editData, wa_access_token: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm resize-none"
                  placeholder="EAAxxxxxxxxx..."
                  rows={4}
                />
                <p className="mt-1 text-xs text-gray-500">Meta WhatsApp Business API access token (200+ characters)</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Business Account ID
                    {editData.configuredKeys?.includes('business_account_id') && (
                      <span className="ml-2 text-xs text-emerald-600 font-normal">✓ Configured</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={editData.wa_business_account_id}
                    onChange={(e) => setEditData({ ...editData, wa_business_account_id: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                    placeholder="1234567890"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number ID
                    {editData.configuredKeys?.includes('phone_number_id') && (
                      <span className="ml-2 text-xs text-emerald-600 font-normal">✓ Configured</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={editData.wa_phone_number_id}
                    onChange={(e) => setEditData({ ...editData, wa_phone_number_id: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                    placeholder="1234567890"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Webhook Tab */}
          {detailsTab === "webhook" && (
            <div className="space-y-6 max-w-2xl">
              <h3 className="text-lg font-semibold text-gray-900">Webhook Configuration</h3>

              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 space-y-4">
                <div className="flex items-center gap-2 text-blue-700 font-medium text-sm">
                  <Check size={16} />
                  Webhook Auto-Generated
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-2">Callback URL</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-sm bg-white px-4 py-3 rounded-lg border font-mono text-gray-700 break-all">
                      {client?.webhook_url || 'Auto-generated on save'}
                    </code>
                    {client?.webhook_url && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(client.webhook_url || '');
                          setCopiedField('url');
                          setTimeout(() => setCopiedField(null), 2000);
                        }}
                        className={`px-4 py-3 rounded-lg text-sm font-medium transition whitespace-nowrap ${copiedField === 'url' ? 'text-emerald-600 bg-emerald-50' : 'text-blue-600 hover:bg-blue-100'}`}
                      >
                        {copiedField === 'url' ? 'Copied!' : 'Copy'}
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-2">Verify Token</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-sm bg-white px-4 py-3 rounded-lg border font-mono text-gray-700 break-all">
                      {client?.webhook_token || 'Auto-generated on save'}
                    </code>
                    {client?.webhook_token && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(client.webhook_token || '');
                          setCopiedField('token');
                          setTimeout(() => setCopiedField(null), 2000);
                        }}
                        className={`px-4 py-3 rounded-lg text-sm font-medium transition whitespace-nowrap ${copiedField === 'token' ? 'text-emerald-600 bg-emerald-50' : 'text-blue-600 hover:bg-blue-100'}`}
                      >
                        {copiedField === 'token' ? 'Copied!' : 'Copy'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                <h4 className="font-medium text-gray-900 mb-2">How to Configure</h4>
                <ol className="text-sm text-gray-600 space-y-2 list-decimal list-inside">
                  <li>Go to Meta Business Suite → WhatsApp → Configuration</li>
                  <li>Click "Edit" under Webhook section</li>
                  <li>Paste the Callback URL above</li>
                  <li>Paste the Verify Token above</li>
                  <li>Click "Verify and Save"</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* Footer with Save Button */}
        <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <Link
            href="/dashboard/clients"
            className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 text-sm font-medium rounded-xl transition"
          >
            Cancel
          </Link>
          <button
            onClick={handleUpdateClient}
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
                {confirmDialog.action === "delete" ? "Delete Client" :
                  confirmDialog.action === "suspend" ? "Suspend Client" : "Activate Client"}
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-600 text-sm">
                {confirmDialog.action === "delete"
                  ? `This action cannot be undone. All data associated with "${client.name}" will be permanently removed.`
                  : confirmDialog.action === "suspend"
                    ? `This will suspend "${client.name}" and prevent access to the platform.`
                    : `This will reactivate "${client.name}" and restore access to the platform.`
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
