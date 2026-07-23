"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, ArrowRight, Building2, User, CreditCard, Check, Loader2,
  Mail, Phone, Globe, Lock, Eye, EyeOff
} from "lucide-react";
import Link from "next/link";
import { agenciesService } from "@/services/agencies";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

// Step definitions
const steps = [
  { id: 1, name: "Agency Details", icon: Building2 },
  { id: 2, name: "Admin Account", icon: User },
  { id: 3, name: "Plan & Review", icon: CreditCard },
];

export default function CreateAgencyPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    // Step 1: Agency Details
    name: "",
    slug: "",
    contact_email: "",
    phone: "",
    website_url: "",
    // Step 2: Admin Account
    admin_first_name: "",
    admin_last_name: "",
    admin_email: "",
    admin_password: "",
    admin_password_confirm: "",
    // Step 3: Plan
    plan_type: "STARTER",
  });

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
        if (!formData.name || !formData.slug || !formData.contact_email || !formData.phone || !formData.website_url) {
          setError("Please fill in all required fields");
          return false;
        }
        if (!/^[a-z0-9-_]+$/.test(formData.slug)) {
          setError("Slug can only contain lowercase letters, numbers, hyphens, and underscores");
          return false;
        }
        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.contact_email)) {
          setError("Please enter a valid contact email address");
          return false;
        }
        return true;
      case 2:
        if (!formData.admin_first_name || !formData.admin_last_name || !formData.admin_email || !formData.admin_password) {
          setError("Please fill in all required fields");
          return false;
        }
        // Admin email format validation
        const adminEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!adminEmailRegex.test(formData.admin_email)) {
          setError("Please enter a valid admin email address");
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

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setLoading(true);
    setError("");

    try {
      await agenciesService.createAgency({
        name: formData.name,
        slug: formData.slug,
        contact_email: formData.contact_email,
        phone: formData.phone || undefined,
        website_url: formData.website_url || undefined,
        admin_first_name: formData.admin_first_name || undefined,
        admin_last_name: formData.admin_last_name || undefined,
        admin_email: formData.admin_email,
        admin_password: formData.admin_password,
        plan_type: formData.plan_type,
      });
      router.push("/dashboard/agencies?created=true");
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to create agency. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3rem)] flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/dashboard/agencies"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition mb-3 text-sm"
        >
          <ArrowLeft size={16} />
          Back to Agencies
        </Link>
        <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">Create New Agency</h1>
        <p className="text-gray-500 text-sm mt-1">Set up a new agency with an admin account</p>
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

          {/* Step 1: Agency Details */}
          {currentStep === 1 && (
            <div className="max-w-xl space-y-5">
              <h2 className="text-lg font-semibold text-gray-900">Agency Information</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Agency Name *</label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    value={formData.name}
                    onChange={e => handleNameChange(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="My Awesome Agency"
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
                    placeholder="my-agency"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Contact Email *</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="email"
                    value={formData.contact_email}
                    onChange={e => setFormData({ ...formData, contact_email: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="contact@agency.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone *</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Website *</label>
                  <div className="relative">
                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="url"
                      value={formData.website_url}
                      onChange={e => setFormData({ ...formData, website_url: e.target.value })}
                      className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      placeholder="https://example.com"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Admin Account */}
          {currentStep === 2 && (
            <div className="max-w-xl space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Agency Admin Account</h2>
                <p className="text-gray-500 text-sm mt-1">Create the primary admin user for this agency</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
                  <input
                    type="text"
                    value={formData.admin_first_name}
                    onChange={e => setFormData({ ...formData, admin_first_name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="John"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name *</label>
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
                    placeholder="admin@agency.com"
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

          {/* Step 3: Plan & Review */}
          {currentStep === 3 && (
            <div className="max-w-2xl space-y-5">
              <h2 className="text-lg font-semibold text-gray-900">Select Plan & Review</h2>

              {/* Plan Selection */}
              <div className="grid grid-cols-1 gap-3">
                {[
                  { id: 'STARTER', name: 'Starter', price: '$29', desc: 'For small agencies', features: ['5 clients', '10,000 messages/mo', 'Basic support'] },
                  { id: 'PROFESSIONAL', name: 'Professional', price: '$99', desc: 'For growing agencies', features: ['25 clients', '50,000 messages/mo', 'Priority support'] },
                  { id: 'ENTERPRISE', name: 'Enterprise', price: '$299', desc: 'For large agencies', features: ['Unlimited clients', 'Unlimited messages', 'Dedicated support'] },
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

              {/* Review Summary */}
              <div className="mt-6 p-5 bg-gray-50 rounded-xl border border-gray-100">
                <h3 className="font-semibold text-gray-900 mb-3">Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Agency Name</span><span className="font-medium text-gray-900">{formData.name || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Slug</span><span className="font-medium text-gray-900 font-mono">{formData.slug || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Contact Email</span><span className="font-medium text-gray-900">{formData.contact_email || '-'}</span></div>
                  <hr className="border-gray-200 my-2" />
                  <div className="flex justify-between"><span className="text-gray-500">Admin User</span><span className="font-medium text-gray-900">{formData.admin_email || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Plan</span><span className="font-medium text-[#0059CF]">{formData.plan_type}</span></div>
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
            disabled={currentStep === 1}
            className="flex items-center gap-2 px-5 py-2.5 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft size={18} />
            Previous
          </button>

          {currentStep < steps.length ? (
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
                  Create Agency
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
