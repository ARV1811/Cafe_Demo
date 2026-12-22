"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { contactFormSchema, ContactFormValues } from "@/lib/validation";
import { ScrollReveal } from "@/components/animations/MotionPrimitives";
import { Button } from "@/components/ui";
import { useUIStore } from "@/store";

export function ContactSection() {
  const pushToast = useUIStore((s) => s.pushToast);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      topic: "reservation",
    },
  });

  const onSubmit = async () => {
    await new Promise((r) => setTimeout(r, 450));
    setSubmitted(true);
    pushToast({
      title: "Message Received",
      description: "Our hospitality team will reply shortly.",
      tone: "success",
    });
    reset();
  };

  return (
    <section id="contact" className="bg-[#FFFBF7] py-12 sm:py-18 lg:py-22">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C1835]">
            Find &amp; Reach Us
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#362019] sm:text-4xl">
            Pull Up a Chair at{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Brew &amp; Bite
            </span>
          </h2>
          <p className="mt-3 text-sm text-[#6E5248] sm:text-base">
            Planning a cozy brunch, group table reservation, or private coffee
            bar catering? Send us a note anytime.
          </p>
        </ScrollReveal>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Contact Details + Stylized Map Card */}
          <ScrollReveal className="space-y-5 lg:col-span-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/60 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C1835] text-[#FFFBF7]">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-[#362019]">
                    Cafe Address
                  </p>
                  <p className="mt-0.5 text-xs text-[#6E5248]">
                    248 Heritage Courtyard Lane, Artisan Quarter, CA 94107
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/60 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C1835] text-[#FFFBF7]">
                  <Clock className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-[#362019]">
                    Opening Hours
                  </p>
                  <p className="mt-0.5 text-xs text-[#6E5248]">
                    Mon – Thu: 8:00 AM – 10:30 PM
                    <br />
                    Fri – Sun: 8:00 AM – 11:30 PM
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/60 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C1835] text-[#FFFBF7]">
                  <Phone className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-[#362019]">
                    Phone &amp; Email
                  </p>
                  <p className="mt-0.5 text-xs text-[#6E5248]">
                    +1 (555) 284-9100
                    <br />
                    hello@brewandbite.cafe
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Map Placeholder */}
            <div className="relative overflow-hidden rounded-3xl border border-[#362019]/12 bg-[#FFF0E5] p-6 shadow-card">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-35"
                style={{
                  backgroundImage:
                    "radial-gradient(#7C1835 1px, transparent 1px), linear-gradient(to right, rgba(54,32,25,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(54,32,25,0.06) 1px, transparent 1px)",
                  backgroundSize: "24px 24px, 48px 48px, 48px 48px",
                }}
              />
              <div className="relative z-10 flex items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#7C1835] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFFBF7]">
                    <MapPin className="h-3 w-3 text-[#F6D398]" />
                    Artisan Quarter
                  </span>
                  <h4 className="mt-3 font-display text-lg font-bold text-[#362019]">
                    Brew &amp; Bite Flagship Roastery
                  </h4>
                  <p className="mt-1 text-xs text-[#6E5248]">
                    2 min walk from Courtyard Square • Patio &amp; indoor seating
                  </p>
                </div>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F6D398] text-[#362019] shadow-sm">
                  <Mail className="h-5 w-5" />
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Contact Form */}
          <ScrollReveal delay={0.08} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-3xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-6 shadow-card sm:p-8 space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    {...register("name")}
                    placeholder="Alex Morgan"
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-[#FFFBF7] px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-[#7C1835]">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    {...register("email")}
                    placeholder="alex@example.com"
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-[#FFFBF7] px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-[#7C1835]">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    {...register("phone")}
                    placeholder="+1 (555) 000-1234"
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-[#FFFBF7] px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-[#7C1835]">
                      {errors.phone.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Inquiry Topic
                  </label>
                  <select
                    {...register("topic")}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-[#FFFBF7] px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
                  >
                    <option value="reservation">Table Reservation</option>
                    <option value="catering">Events &amp; Catering</option>
                    <option value="feedback">Dining Feedback</option>
                    <option value="general">General Question</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#362019]">
                  Your Message *
                </label>
                <textarea
                  rows={4}
                  {...register("message")}
                  placeholder="Tell us your preferred date, party size, or question..."
                  className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-[#FFFBF7] px-4 py-3 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-[#7C1835]">
                    {errors.message.message}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {submitted ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Thank you! Our team will be in touch soon.
                  </span>
                ) : (
                  <span className="text-xs text-[#6E5248]">
                    We reply within 2 hours during cafe hours.
                  </span>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isSubmitting}
                >
                  <Send className="h-4 w-4" />
                  {isSubmitting ? "Sending..." : "Send Note"}
                </Button>
              </div>
            </form>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
