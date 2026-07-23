"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Megaphone, Gift, Clock, RefreshCw, Calendar, FileText, Check, LucideIcon } from "lucide-react";
import Link from "next/link";
import { campaignsService } from "@/services/campaigns";
import { logger } from "@/lib/utils/logger";

// Step definitions
const steps = [
  { id: 1, name: "Campaign Details", icon: FileText },
  { id: 2, name: "Schedule", icon: Calendar },
];

const CAMPAIGN_TYPES: { value: string; label: string; description: string; icon: LucideIcon }[] = [
  { value: "announcement", label: "Announcement", description: "Share news and updates", icon: Megaphone },
  { value: "promotional", label: "Promotional", description: "Offers and discounts", icon: Gift },
  { value: "reminder", label: "Reminder", description: "Appointment reminders", icon: Clock },
  { value: "follow_up", label: "Follow-up", description: "Post-purchase follow-ups", icon: RefreshCw },
];

export default function CreateCampaignPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    campaign_type: "announcement",
    start_date: "",
    end_date: "",
  });

  const validateStep = (step: number): boolean => {
    setError("");
    switch (step) {
      case 1:
        if (!formData.name.trim()) {
          setError("Campaign name is required");
          return false;
        }
        if (!formData.description.trim()) {
          setError("Campaign description is required");
          return false;
        }
        return true;
      case 2:
        if (!formData.start_date) {
          setError("Start date is required");
          return false;
        }
        if (!formData.end_date) {
          setError("End date is required");
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setError("");
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
    }
  };

  const prevStep = () => {
    setError("");
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(2)) return;

    setLoading(true);
    setError("");

    try {
      const campaign = await campaignsService.createCampaign({
        name: formData.name,
        description: formData.description,
        campaign_type: formData.campaign_type,
        start_date: formData.start_date,
        end_date: formData.end_date,
        target_all: true,
      });

      // Redirect to campaign details page to add messages
      router.push(`/dashboard/campaigns/${campaign.id}`);
    } catch (err: any) {
      logger.error("Failed to create campaign", err);
      setError(err.message || "Failed to create campaign");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3rem)] flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/dashboard/campaigns"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition mb-3 text-sm"
        >
          <ArrowLeft size={16} />
          Back to Campaigns
        </Link>
        <h1 className="text-2xl font-semibold text-[#0F172A] font-heading">Create New Campaign</h1>
        <p className="text-gray-500 text-sm mt-1">Set up your campaign details and schedule</p>
      </div>

      {/* Main Content with Progress and Form */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {/* Progress Steps Header */}
        <div className="px-8 py-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center justify-between max-w-lg">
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

          {/* Step 1: Campaign Details */}
          {currentStep === 1 && (
            <div className="max-w-xl space-y-5">
              <h2 className="text-lg font-semibold text-gray-900">Campaign Information</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Campaign Name *</label>
                <div className="relative">
                  <Megaphone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="New Year Sale Announcement"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                  rows={3}
                  placeholder="Describe the purpose and goals of this campaign..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Campaign Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {CAMPAIGN_TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, campaign_type: type.value })}
                      className={`flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border-2 transition-all ${formData.campaign_type === type.value
                        ? 'border-[#0059CF] bg-[#0059CF]/5'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                        }`}
                    >
                      <type.icon size={18} className={formData.campaign_type === type.value ? 'text-[#0059CF]' : 'text-gray-400'} />
                      <span className={`text-xs font-medium ${formData.campaign_type === type.value ? 'text-[#0059CF]' : 'text-gray-600'}`}>
                        {type.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Schedule */}
          {currentStep === 2 && (
            <div className="max-w-xl space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Campaign Schedule</h2>
                <p className="text-gray-500 text-sm mt-1">Set the start and end dates for your campaign</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Start Date *</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="date"
                      value={formData.start_date}
                      onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                      className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Date *</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="date"
                      value={formData.end_date}
                      onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                      className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-sm text-blue-700">
                  <strong>Next Step:</strong> After creating the campaign, you'll be able to add individual messages with specific templates and schedules.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Footer */}
        <div className="px-8 py-5 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between">
          <button
            onClick={prevStep}
            disabled={currentStep === 1}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all ${currentStep === 1
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <ArrowLeft size={16} />
            Previous
          </button>

          {currentStep < steps.length ? (
            <button
              onClick={nextStep}
              className="px-6 py-2.5 bg-[#0059CF] text-white rounded-xl font-medium text-sm transition-all hover:bg-[#004ab3] shadow-sm"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="px-6 py-2.5 bg-[#0059CF] text-white rounded-xl font-medium text-sm transition-all hover:bg-[#004ab3] shadow-sm disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating...
                </span>
              ) : (
                'Create Campaign'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
