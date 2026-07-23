"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth";
import { LandingNavbar } from "@/components/layout";
import GuestGuard from "@/components/auth/GuestGuard";
import { Footer } from "@/components/layout";
import Hero from "@/components/landing/Hero";
import VideoSection from "@/components/landing/VideoSection";
import Features from "@/components/landing/Features";
import HowItWorks from "@/components/landing/HowItWorks";
import UseCases from "@/components/landing/UseCases";
import Stats from "@/components/landing/Stats";
import Pricing from "@/components/landing/Pricing";
import CTA from "@/components/landing/CTA";
import { ChatbotPopup } from "@/components/common";

export default function Home() {


  return (
    <GuestGuard>
      <main className="min-h-screen bg-dot-pattern">
        <LandingNavbar />
        <Hero />
        <VideoSection />
        <Features />
        <HowItWorks />
        <UseCases />
        <Stats />
        <Pricing />
        <CTA />
        <Footer />
        <ChatbotPopup />
      </main>
    </GuestGuard>
  );
}
