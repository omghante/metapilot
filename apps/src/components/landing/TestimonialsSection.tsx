export default function TestimonialsSection() {
    const brandLogos = [
        "Airbnb", "Google", "Uber", "Amazon", "Stripe", "Zoom"
    ];

  return (
    <section className="py-20 bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-6 text-center">
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-widest mb-8">
          Trusted by innovative teams worldwide
        </p>

        <div className="flex flex-wrap justify-center items-center gap-12 md:gap-20 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
            {/* Using simple text placeholders for logos to avoid image dependencies, 
                in a real app these would be SVGs */}
            {brandLogos.map((brand, i) => (
                <span key={i} className="text-2xl font-bold text-gray-400 hover:text-gray-800 transition-colors cursor-default">
                    {brand}
                </span>
            ))}
        </div>
      </div>
    </section>
  );
}
