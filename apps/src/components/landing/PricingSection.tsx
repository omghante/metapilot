import { Check, ArrowRight } from "lucide-react";
import Link from "next/link";
import { scrollToId } from "@/lib/utils";

const plans = [
  {
    name: "Starter",
    price: "$29",
    description: "Perfect for small teams getting started.",
    features: [
      "Up to 1,000 messages/month",
      "Basic Workflow Builder",
      "Email Support",
      "1 User Account",
      "Analytics Dashboard"
    ],
    highlight: false
  },
  {
    name: "Professional",
    price: "$99",
    description: "Ideal for growing businesses at scale.",
    features: [
      "Up to 10,000 messages/month",
      "Advanced AI Workflows",
      "Priority Support",
      "5 User Accounts",
      "Advanced Analytics",
      "Custom Hubs"
    ],
    highlight: true
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "Tailored solutions for large operations.",
    features: [
      "Unlimited messages",
      "Dedicated Manager",
      "24/7 Phone Support",
      "Unlimited Users",
      "SSO Security",
      "SLA Guarantee"
    ],
    highlight: false
  }
];

export default function PricingSection() {
  return (
    <section id="pricing" className="py-24 lg:py-32 bg-gray-50/50">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 rounded-lg text-xs font-bold text-emerald-600 uppercase tracking-widest mb-6">
            Pricing
          </span>
          <h2 className="text-4xl lg:text-5xl font-bold text-[#0F172A] mb-6 leading-[1.1]">
            Scale your business with <br />
            <span className="text-[#0059CF]">predictable pricing.</span>
          </h2>
          <p className="text-[#64748B] text-lg leading-relaxed">
            Choose the perfect plan for your business needs. No hidden fees or surprise costs.
          </p>
        </div>

        {/* Pricing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative flex flex-col p-8 lg:p-10 rounded-[2.5rem] bg-white transition-all duration-500 hover:-translate-y-2  ${plan.highlight
                ? "ring-2 ring-[#0059CF] z-10"
                : "border border-gray-100"
                }`}
            >
              {plan.highlight && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#0059CF] text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                  Recommended
                </div>
              )}

              <div className="mb-8">
                <h3 className="text-xl font-bold text-[#0F172A] mb-2">{plan.name}</h3>
                <p className="text-[#64748B] text-sm leading-relaxed">{plan.description}</p>
              </div>

              <div className="flex items-baseline mb-10">
                <span className="text-5xl font-bold text-[#0F172A]">{plan.price}</span>
                {plan.price !== "Custom" && <span className="text-[#64748B] text-sm font-medium ml-2">/month</span>}
              </div>

              <div className="flex-1">
                <ul className="space-y-4 mb-10">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <div className="p-0.5 bg-emerald-100 rounded-full">
                        <Check size={14} className="text-emerald-600" />
                      </div>
                      <span className="text-[#475569] text-sm font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                className={`w-full py-4 px-6 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${plan.highlight
                  ? "bg-[#0059CF] text-white hover:bg-[#004ab3]"
                  : "bg-[#0F172A] text-white hover:bg-black"
                  }`}
              >
                Get Started
                <ArrowRight size={18} />
              </button>
            </div>
          ))}
        </div>

        {/* Support Link */}
        <div className="mt-16 text-center">
          <p className="text-gray-500 text-sm">
            Need a custom plan for massive volume?{" "}
            <Link
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                scrollToId("#contact");
              }}
              className="text-[#0059CF] font-bold underline underline-offset-4 decoration-[#0059CF]/30 hover:decoration-[#0059CF]"
            >
              Talk to Sales
            </Link>
          </p>
        </div>

      </div>
    </section>
  );
}
