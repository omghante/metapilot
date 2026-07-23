"use client";

import { useState, useEffect } from "react";
import { Loader2, X, ChevronDown, ChevronUp } from "lucide-react";
import { clientsService, ClientCreateRequest } from "@/services/clients";
import { agenciesService } from "@/services/agencies";
import { Agency } from "@/types";
import { logger } from "@/lib/utils/logger";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

interface CreateClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateClientModal({ isOpen, onClose, onSuccess }: CreateClientModalProps) {
  const [formData, setFormData] = useState({
    // Required
    name: "",
    slug: "",
    admin_email: "",
    admin_password: "",
    // Optional
    admin_first_name: "",
    admin_last_name: "",
    admin_phone: "",
    agency: "" as string | null,
    business_type: "",
    plan_type: "STARTER",
    monthly_message_limit: 1000,
    // WhatsApp Config (Optional)
    wa_access_token: "",
    wa_phone_number_id: "",
    wa_business_account_id: "",
    wa_webhook_verify_token: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loadingAgencies, setLoadingAgencies] = useState(true);
  const [showWhatsAppConfig, setShowWhatsAppConfig] = useState(false);

  // Fetch agencies for dropdown
  useEffect(() => {
    if (isOpen) {
      setLoadingAgencies(true);
      agenciesService.getAgencies()
        .then(data => setAgencies(data.results))
        .catch(err => logger.error("Failed to load agencies", err))
        .finally(() => setLoadingAgencies(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Auto-generate slug from name
  const handleNameChange = (value: string) => {
    setFormData({
      ...formData,
      name: value,
      slug: value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const requestData: ClientCreateRequest = {
        name: formData.name,
        slug: formData.slug,
        admin_email: formData.admin_email,
        admin_password: formData.admin_password,
        admin_first_name: formData.admin_first_name || undefined,
        admin_last_name: formData.admin_last_name || undefined,
        admin_phone: formData.admin_phone || undefined,
        plan_type: formData.plan_type,
        agency: formData.agency || undefined,
        business_type: formData.business_type || undefined,
      };

      // Add WhatsApp config if provided
      if (formData.wa_access_token) {
        requestData.wa_access_token = formData.wa_access_token;
        requestData.wa_phone_number_id = formData.wa_phone_number_id || undefined;
        requestData.wa_business_account_id = formData.wa_business_account_id || undefined;
        requestData.wa_webhook_verify_token = formData.wa_webhook_verify_token || undefined;
      }

      await clientsService.createClient(requestData);
      onSuccess();
      onClose();
      // Reset form
      setFormData({
        name: "",
        slug: "",
        admin_email: "",
        admin_password: "",
        admin_first_name: "",
        admin_last_name: "",
        admin_phone: "",
        agency: "",
        business_type: "",
        plan_type: "STARTER",
        monthly_message_limit: 1000,
        wa_access_token: "",
        wa_phone_number_id: "",
        wa_business_account_id: "",
        wa_webhook_verify_token: "",
      });
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to create client. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Create New Client</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <X size={24} />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200 whitespace-pre-wrap">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Business Info */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => handleNameChange(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
              placeholder="Acme Corp"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slug *</label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={e => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '') })}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
                placeholder="acme-corp"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Type</label>
              <select
                value={formData.business_type}
                onChange={e => setFormData({ ...formData, business_type: e.target.value })}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white transition"
              >
                <option value="">Select Type</option>
                <option value="ECOMMERCE">E-Commerce</option>
                <option value="SAAS">SaaS</option>
                <option value="AGENCY">Agency</option>
                <option value="RETAIL">Retail</option>
                <option value="HEALTHCARE">Healthcare</option>
                <option value="EDUCATION">Education</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          {/* Agency Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Parent Agency (Optional)</label>
            <select
              value={formData.agency || ""}
              onChange={e => setFormData({ ...formData, agency: e.target.value || null })}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white transition"
              disabled={loadingAgencies}
            >
              <option value="">No Agency (Direct Client)</option>
              {agencies.map(agency => (
                <option key={agency.id} value={agency.id}>{agency.name}</option>
              ))}
            </select>
          </div>

          {/* Admin User Section */}
          <div className="pt-4 border-t border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Client Admin Account</h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input
                  type="text"
                  value={formData.admin_first_name}
                  onChange={e => setFormData({ ...formData, admin_first_name: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
                  placeholder="John"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input
                  type="text"
                  value={formData.admin_last_name}
                  onChange={e => setFormData({ ...formData, admin_last_name: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
                  placeholder="Doe"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Admin Email *</label>
                <input
                  type="email"
                  required
                  value={formData.admin_email}
                  onChange={e => setFormData({ ...formData, admin_email: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
                  placeholder="admin@company.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={formData.admin_password}
                  onChange={e => setFormData({ ...formData, admin_password: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone (Optional)</label>
              <input
                type="tel"
                value={formData.admin_phone}
                onChange={e => setFormData({ ...formData, admin_phone: e.target.value })}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
                placeholder="+1 234 567 8900"
              />
            </div>
          </div>

          {/* Plan Selection */}
          <div className="pt-4 border-t border-gray-100">
            <label className="block text-sm font-medium text-gray-700 mb-1">Subscription Plan</label>
            <select
              value={formData.plan_type}
              onChange={e => setFormData({ ...formData, plan_type: e.target.value })}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white transition"
            >
              <option value="STARTER">Starter</option>
              <option value="PROFESSIONAL">Professional</option>
              <option value="ENTERPRISE">Enterprise</option>
            </select>
          </div>

          {/* WhatsApp Config (Collapsible) */}
          <div className="pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setShowWhatsAppConfig(!showWhatsAppConfig)}
              className="flex items-center justify-between w-full text-sm font-semibold text-gray-700 hover:text-gray-900 transition"
            >
              <span>WhatsApp API Configuration (Optional)</span>
              {showWhatsAppConfig ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {showWhatsAppConfig && (
              <div className="mt-3 space-y-3 p-4 bg-gray-50 rounded-xl">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Access Token</label>
                  <input
                    type="password"
                    value={formData.wa_access_token}
                    onChange={e => setFormData({ ...formData, wa_access_token: e.target.value })}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition bg-white"
                    placeholder="EAAxxxxxxxxx..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number ID</label>
                    <input
                      type="text"
                      value={formData.wa_phone_number_id}
                      onChange={e => setFormData({ ...formData, wa_phone_number_id: e.target.value })}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition bg-white"
                      placeholder="1234567890"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Business Account ID</label>
                    <input
                      type="text"
                      value={formData.wa_business_account_id}
                      onChange={e => setFormData({ ...formData, wa_business_account_id: e.target.value })}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition bg-white"
                      placeholder="1234567890"
                    />
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* Actions */}
          <div className="pt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-gray-700 font-medium hover:bg-gray-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-[#0059CF] text-white font-medium rounded-xl hover:bg-[#004ab3] transition flex items-center shadow-lg shadow-blue-500/20 disabled:opacity-70"
            >
              {loading && <Loader2 className="animate-spin mr-2 h-4 w-4" />}
              Create Client
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
