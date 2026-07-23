import { 
  Zap, 
  BarChart2, 
  Users, 
  ShieldCheck, 
  MessageCircle, 
  Clock 
} from "lucide-react";

export default function FeaturesSection() {
  const features = [
    {
      icon: Zap,
      title: "Instant Setup",
      description: "Get started in minutes with our intuitive onboarding process. No technical skills required."
    },
    {
      icon: MessageCircle,
      title: "Smart Automation",
      description: "Set up auto-replies, drip campaigns, and scheduled messages to keep your audience engaged 24/7."
    },
    {
      icon: Users,
      title: "Contact Management",
      description: "Organize your contacts with smart tags and segments for targeted messaging campaigns."
    },
    {
      icon: BarChart2,
      title: "Real-time Analytics",
      description: "Track delivery rates, open rates, and response times to optimize your marketing strategy."
    },
    {
      icon: ShieldCheck,
      title: "Enterprise Security",
      description: "Your data is protected with bank-grade encryption and strict access controls."
    },
    {
      icon: Clock,
      title: "24/7 Availability",
      description: "Ensure your business is always open. Automated responses handle queries while you sleep."
    }
  ];

  return (
    <section id="features" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Everything you need to grow
          </h2>
          <p className="text-gray-500 max-w-2xl mx-auto">
            Powerful features built to help you scale your WhatsApp marketing efforts without the complexity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={index}
                className="group p-8  border border-gray-100 bg-white hover:border-blue-100  hover:-blue-50 transition-all duration-300"
              >
                <div className="w-12 h-12 bg-[#0059CF]/10  flex items-center justify-center text-[#0059CF] mb-6 group-hover:scale-110 transition-transform">
                  <Icon size={24} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-500 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
