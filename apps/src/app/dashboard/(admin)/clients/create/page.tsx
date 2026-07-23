"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, Building2, User, CreditCard, Check, Loader2,
  MessageSquare, Copy, CheckCircle, Mail, Lock, Phone, Key, Eye, EyeOff,
  ShoppingCart, Monitor, Briefcase, Store, HeartPulse, BookOpen, Package
} from "lucide-react";
import Link from "next/link";
import { clientsService } from "@/services/clients";
import { agenciesService } from "@/services/agencies";
import { Agency, Tenant } from "@/types";
import { logger } from "@/lib/utils/logger";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

// Step definitions
const steps = [
  { id: 1, name: "Business Details", icon: Building2 },
  { id: 2, name: "Admin Account", icon: User },
  { id: 3, name: "Plan Selection", icon: CreditCard },
  { id: 4, name: "WhatsApp Config", icon: MessageSquare },
  { id: 5, name: "Webhook Setup", icon: CheckCircle },
];

const businessTypes = [
  { value: 'ECOMMERCE', label: 'E-Commerce', icon: ShoppingCart },
  { value: 'SAAS', label: 'SaaS', icon: Monitor },
  { value: 'AGENCY', label: 'Agency', icon: Briefcase },
  { value: 'RETAIL', label: 'Retail', icon: Store },
  { value: 'HEALTHCARE', label: 'Healthcare', icon: HeartPulse },
  { value: 'EDUCATION', label: 'Education', icon: BookOpen },
  { value: 'OTHER', label: 'Other', icon: Package },
];

export default function CreateClientPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [createdClient, setCreatedClient] = useState<Tenant | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showAccessToken, setShowAccessToken] = useState(false);

  const [formData, setFormData] = useState({
    // Step 1: Business Details
    name: "",
    slug: "",
    business_type: "",
    agency: "" as string | null,
    // Step 2: Admin Account
    admin_first_name: "",
    admin_last_name: "",
    admin_email: "",
    admin_phone: "",
    admin_password: "",
    admin_password_confirm: "",
    // Step 3: Plan
    plan_type: "STARTER",
    // Step 4: WhatsApp (Optional)
    wa_access_token: "",
    wa_phone_number_id: "",
    wa_business_account_id: "",
    wa_app_id: "",
  });


  useEffect(() => {
    agenciesService.getAgencies()
      .then(data => setAgencies(data.results))
      .catch(err => logger.error("Failed to load agencies", err));
  }, []);

  const handleNameChange = (value: string) => {
    setFormData({
      ...formData,
      name: value,
      slug: value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    });
  };

  const validateStep = (step: number): boolean => {
    setError("");
    switch (step) {
      case 1:
        if (!formData.name || !formData.slug) {
          setError("Please fill in all required fields");
          return false;
        }
        return true;
      case 2:
        if (!formData.admin_email || !formData.admin_password) {
          setError("Please fill in all required fields");
          return false;
        }
        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.admin_email)) {
          setError("Please enter a valid email address");
          return false;
        }
        if (formData.admin_password.length < 8) {
          setError("Password must be at least 8 characters");
          return false;
        }
        if (formData.admin_password !== formData.admin_password_confirm) {
          setError("Passwords do not match");
          return false;
        }
        return true;
      case 4:
        if (!formData.wa_access_token || !formData.wa_phone_number_id || !formData.wa_business_account_id || !formData.wa_app_id) {
          setError("Please fill in all WhatsApp configuration fields");
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setError(""); // Clear any previous errors
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
    }
  };

  const prevStep = () => {
    setError(""); // Clear errors when going back
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      logger.error('Failed to copy:', err);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError("");

    try {
      const client = await clientsService.createClient({
        name: formData.name,
        slug: formData.slug,
        business_type: formData.business_type || undefined,
        agency: formData.agency || undefined,
        admin_first_name: formData.admin_first_name || undefined,
        admin_last_name: formData.admin_last_name || undefined,
        admin_email: formData.admin_email,
        admin_phone: formData.admin_phone || undefined,
        admin_password: formData.admin_password,
        plan_type: formData.plan_type,
        wa_access_token: formData.wa_access_token || undefined,
        wa_phone_number_id: formData.wa_phone_number_id || undefined,
        wa_business_account_id: formData.wa_business_account_id || undefined,
        wa_app_id: formData.wa_app_id || undefined,
      });
      // Store the created client and move to Step 5
      setCreatedClient(client);
      setCurrentStep(5);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to create client. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3rem)] flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/dashboard/clients"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition mb-3 text-sm"
        >
          <ArrowLeft size={16} />
          Back to Clients
        </Link>
        <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">Create New Client</h1>
        <p className="text-gray-500 text-sm mt-1">Set up a new client with admin account and WhatsApp configuration</p>
      </div>

      {/* Main Content with Progress and Form */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {/* Progress Steps Header */}
        <div className="px-8 py-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className={`flex items-center gap-2.5 ${currentStep >= step.id ? 'text-[#0059CF]' : 'text-gray-400'}`}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${currentStep > step.id
                    ? 'bg-emerald-500 text-white'
                    : currentStep === step.id
                      ? 'bg-[#0059CF] text-white'
                      : 'bg-gray-100 text-gray-400'
                    }`}>
                    {currentStep > step.id ? <Check size={16} strokeWidth={3} /> : <step.icon size={16} />}
                  </div>
                  <span className={`font-medium text-sm whitespace-nowrap ${currentStep >= step.id ? 'text-gray-900' : 'text-gray-400'}`}>
                    {step.name}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-4 ${currentStep > step.id ? 'bg-emerald-500' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100">
              {error}
            </div>
          )}

          {/* Step 1: Business Details */}
          {currentStep === 1 && (
            <div className="max-w-xl space-y-5">
              <h2 className="text-lg font-semibold text-gray-900">Business Information</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Business Name *</label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    value={formData.name}
                    onChange={e => handleNameChange(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="Acme Corporation"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Slug *</label>
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 text-sm whitespace-nowrap">metapilot.tech/</span>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={e => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '') })}
                    className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                    placeholder="acme-corp"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Business Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {businessTypes.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, business_type: type.value })}
                      className={`flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border-2 transition-all ${formData.business_type === type.value
                        ? 'border-[#0059CF] bg-[#0059CF]/5'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                        }`}
                    >
                      <type.icon size={18} className={formData.business_type === type.value ? 'text-[#0059CF]' : 'text-gray-400'} />
                      <span className={`text-xs font-medium ${formData.business_type === type.value ? 'text-[#0059CF]' : 'text-gray-600'}`}>
                        {type.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Parent Agency (Optional)</label>
                <select
                  value={formData.agency || ""}
                  onChange={e => setFormData({ ...formData, agency: e.target.value || null })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="">No Agency (Direct Client)</option>
                  {agencies.map(agency => (
                    <option key={agency.id} value={agency.id}>{agency.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Step 2: Admin Account */}
          {currentStep === 2 && (
            <div className="max-w-xl space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Client Admin Account</h2>
                <p className="text-gray-500 text-sm mt-1">This user will manage the client's WhatsApp campaigns</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                  <input
                    type="text"
                    value={formData.admin_first_name}
                    onChange={e => setFormData({ ...formData, admin_first_name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="John"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                  <input
                    type="text"
                    value={formData.admin_last_name}
                    onChange={e => setFormData({ ...formData, admin_last_name: e.target.value })}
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
                    value={formData.admin_email}
                    onChange={e => setFormData({ ...formData, admin_email: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="admin@acme.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="tel"
                    value={formData.admin_phone}
                    onChange={e => setFormData({ ...formData, admin_phone: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={formData.admin_password}
                      onChange={e => setFormData({ ...formData, admin_password: e.target.value })}
                      className="w-full pl-11 pr-11 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-400 mt-1.5">Minimum 8 characters</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password *</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.admin_password_confirm}
                      onChange={e => setFormData({ ...formData, admin_password_confirm: e.target.value })}
                      className="w-full pl-11 pr-11 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Plan Selection */}
          {currentStep === 3 && (
            <div className="max-w-2xl space-y-5">
              <h2 className="text-lg font-semibold text-gray-900">Select Subscription Plan</h2>

              <div className="grid grid-cols-1 gap-3">
                {[
                  { id: 'STARTER', name: 'Starter', price: '$29', desc: 'For small teams', features: ['1,000 messages/mo', '1 user', 'Basic analytics'] },
                  { id: 'PROFESSIONAL', name: 'Professional', price: '$79', desc: 'For growing businesses', features: ['10,000 messages/mo', '5 users', 'Advanced analytics'] },
                  { id: 'ENTERPRISE', name: 'Enterprise', price: '$199', desc: 'For large organizations', features: ['Unlimited messages', 'Unlimited users', 'Custom features'] },
                ].map((plan) => (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, plan_type: plan.id })}
                    className={`relative p-5 rounded-xl border-2 transition-all text-left ${formData.plan_type === plan.id
                      ? 'border-[#0059CF] bg-[#0059CF]/5'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Selection indicator */}
                      <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${formData.plan_type === plan.id
                        ? 'bg-[#0059CF] border-[#0059CF]'
                        : 'border-gray-300 bg-white'
                        }`}>
                        {formData.plan_type === plan.id && (
                          <Check size={12} className="text-white" strokeWidth={3} />
                        )}
                      </div>

                      <div className="flex-1 flex items-center justify-between">
                        <div>
                          <div className={`font-semibold ${formData.plan_type === plan.id ? 'text-[#0059CF]' : 'text-gray-900'}`}>
                            {plan.name}
                          </div>
                          <div className="text-sm text-gray-500">{plan.desc}</div>
                          <div className="flex gap-3 mt-2">
                            {plan.features.map((f, i) => (
                              <span key={i} className="text-xs text-gray-400">• {f}</span>
                            ))}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-gray-900">{plan.price}</div>
                          <div className="text-xs text-gray-400">/month</div>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 4: WhatsApp Config */}
          {currentStep === 4 && (
            <div className="max-w-xl space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">WhatsApp Business API Configuration</h2>
                <p className="text-gray-500 text-sm mt-1">Provide credentials to enable WhatsApp messaging</p>
              </div>

              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
                <MessageSquare className="text-blue-600 mt-0.5 shrink-0" size={18} />
                <p className="text-sm text-blue-700">
                  Get these credentials from Meta Business Suite → WhatsApp → API Setup
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Access Token *</label>
                <div className="relative">
                  <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type={showAccessToken ? "text" : "password"}
                    value={formData.wa_access_token}
                    onChange={e => setFormData({ ...formData, wa_access_token: e.target.value })}
                    className="w-full pl-11 pr-11 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                    placeholder="EAAxxxxxxxxx..."
                  />
                  <button
                    type="button"
                    onClick={() => setShowAccessToken(!showAccessToken)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  >
                    {showAccessToken ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number ID *</label>
                  <input
                    type="text"
                    value={formData.wa_phone_number_id}
                    onChange={e => setFormData({ ...formData, wa_phone_number_id: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                    placeholder="1234567890"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Business Account ID *</label>
                  <input
                    type="text"
                    value={formData.wa_business_account_id}
                    onChange={e => setFormData({ ...formData, wa_business_account_id: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                    placeholder="1234567890"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Meta Developer App ID *</label>
                <div className="relative">
                  <Monitor className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    value={formData.wa_app_id}
                    onChange={e => setFormData({ ...formData, wa_app_id: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-sm"
                    placeholder="1234567890"
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="mt-6 p-5 bg-gray-50 rounded-xl border border-gray-100">
                <h3 className="font-semibold text-gray-900 mb-3">Review Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Business</span><span className="font-medium text-gray-900">{formData.name}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Admin</span><span className="font-medium text-gray-900">{formData.admin_email}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Plan</span><span className="font-medium text-[#0059CF]">{formData.plan_type}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">WhatsApp</span><span className="font-medium text-emerald-600">{formData.wa_access_token ? '✓ Configured' : 'Not configured'}</span></div>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Webhook Setup - Success Page */}
          {currentStep === 5 && createdClient && (
            <div className="space-y-8">
              {/* Success Header */}
              <div className="text-center pb-6 border-b border-gray-100">
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <CheckCircle className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl font-semibold text-gray-900">Client Created Successfully!</h2>
                <p className="text-gray-500 mt-2 max-w-md mx-auto">Configure your Meta WhatsApp webhook with the credentials below</p>
              </div>

              {/* Two Column Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column - Webhook Credentials */}
                <div className="space-y-5">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Key className="w-4 h-4 text-blue-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900">Webhook Credentials</h3>
                  </div>

                  <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                    <p className="text-sm text-blue-700">
                      Copy these values to <strong>Meta Business Suite</strong> → WhatsApp → Configuration → Webhook Settings
                    </p>
                  </div>

                  {/* Webhook URL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Webhook Callback URL</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={createdClient.webhook_url || ''}
                        readOnly
                        className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl font-mono text-sm text-gray-700"
                      />
                      <button
                        type="button"
                        onClick={() => copyToClipboard(createdClient.webhook_url || '', 'url')}
                        className={`p-3 rounded-xl border transition-all ${copiedField === 'url' ? 'bg-emerald-50 border-emerald-300 text-emerald-600' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                      >
                        {copiedField === 'url' ? <Check size={18} /> : <Copy size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Verify Token */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Verify Token</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={createdClient.webhook_token || ''}
                        readOnly
                        className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl font-mono text-sm text-gray-700"
                      />
                      <button
                        type="button"
                        onClick={() => copyToClipboard(createdClient.webhook_token || '', 'token')}
                        className={`p-3 rounded-xl border transition-all ${copiedField === 'token' ? 'bg-emerald-50 border-emerald-300 text-emerald-600' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                      >
                        {copiedField === 'token' ? <Check size={18} /> : <Copy size={18} />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column - Client Details */}
                <div className="space-y-5">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-gray-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900">Client Details</h3>
                  </div>

                  <div className="bg-gray-50 rounded-xl border border-gray-100 overflow-hidden">
                    <div className="divide-y divide-gray-100">
                      <div className="flex justify-between items-center px-5 py-4">
                        <span className="text-gray-500 text-sm">Name</span>
                        <span className="font-medium text-gray-900">{createdClient.name}</span>
                      </div>
                      <div className="flex justify-between items-center px-5 py-4">
                        <span className="text-gray-500 text-sm">Slug</span>
                        <span className="font-medium text-gray-900 font-mono text-sm">{createdClient.slug}</span>
                      </div>
                      <div className="flex justify-between items-center px-5 py-4">
                        <span className="text-gray-500 text-sm">Plan</span>
                        <span className="font-medium text-[#0059CF]">{createdClient.plan_type}</span>
                      </div>
                      <div className="flex justify-between items-center px-5 py-4">
                        <span className="text-gray-500 text-sm">Status</span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                          {createdClient.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => router.push('/dashboard/clients')}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-[#0059CF] text-white font-medium rounded-xl hover:bg-[#004ab3] transition"
                    >
                      <Check size={18} />
                      Go to Clients
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-8 py-5 bg-gray-50 border-t border-gray-100 flex justify-between">
          <button
            type="button"
            onClick={prevStep}
            disabled={currentStep === 1 || currentStep === 5}
            className="flex items-center gap-2 px-5 py-2.5 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft size={18} />
            Previous
          </button>

          {currentStep === 5 ? null : currentStep < 4 ? (
            <button
              type="button"
              onClick={nextStep}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#0059CF] text-white font-medium rounded-xl hover:bg-[#004ab3] transition"
            >
              Next
              <ArrowRight size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-700 transition disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Creating...
                </>
              ) : (
                <>
                  <Check size={18} />
                  Create Client
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
