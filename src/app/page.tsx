import React from "react";
import { HeroSection } from "@/components/hero/HeroSection";
import { MenuSection } from "@/components/menu/MenuSection";
import { OffersSection } from "@/components/sections/OffersSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { ContactSection } from "@/components/sections/ContactSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <MenuSection previewLimit={8} />
      <OffersSection />
      <AboutSection />
      <TestimonialsSection />
      <ContactSection />
    </>
  );
}
