"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Clock,
  Coffee,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Send,
  Twitter,
} from "lucide-react";
import { newsletterSchema, NewsletterValues } from "@/lib/validation";
import { Button } from "@/components/ui";

export function Footer() {
  const [subscribed, setSubscribed] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
  });

  const onSubmit = () => {
    setSubscribed(true);
    reset();
    setTimeout(() => setSubscribed(false), 4000);
  };

  return (
    <footer className="border-t border-[#362019]/10 bg-[#362019] pb-24 text-[#FFF0E5] md:pb-12">
      <div className="mx-auto max-w-[1440px] px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#7C1835] text-[#FFFBF7]">
                <Coffee className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-xl font-bold text-[#FFFBF7]">
                  Brew &amp; Bite{" "}
                  <span className="font-script text-2xl font-normal text-[#F6A078]">
                    Cafe
                  </span>
                </p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6D398]">
                  Good Food. Good Mood.
                </p>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-[#FFF0E5]/75">
              Wood-fired sourdough pizzas, bronze-die pasta, seared brioche
              burgers, and single-origin espresso pours served warm every day.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="#contact"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#FFF0E5]/15 text-[#FFF0E5]/80 transition-colors hover:border-[#F6A078] hover:text-[#F6A078]"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="#contact"
                aria-label="Twitter"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#FFF0E5]/15 text-[#FFF0E5]/80 transition-colors hover:border-[#F6A078] hover:text-[#F6A078]"
              >
                <Twitter className="h-4 w-4" />
              </a>
              <a
                href="mailto:hello@brewandbite.cafe"
                aria-label="Email"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#FFF0E5]/15 text-[#FFF0E5]/80 transition-colors hover:border-[#F6A078] hover:text-[#F6A078]"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="font-display text-base font-semibold text-[#F6D398]">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FFF0E5]/80">
              <li>
                <Link href="/" className="hover:text-[#F6A078] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/menu" className="hover:text-[#F6A078] transition-colors">
                  Full Menu
                </Link>
              </li>
              <li>
                <Link
                  href="/menu?table=T12"
                  className="hover:text-[#F6A078] transition-colors"
                >
                  QR Table Ordering (Demo T12)
                </Link>
              </li>
              <li>
                <Link href="/#offers" className="hover:text-[#F6A078] transition-colors">
                  Chef Combos &amp; Offers
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-[#F6A078] transition-colors">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#F6D398] font-medium transition-colors">
                  Owner Admin Panel
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display text-base font-semibold text-[#F6D398]">
              Visit Us
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-[#FFF0E5]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F6A078]" />
                <span>248 Heritage Courtyard Lane, Artisan Quarter</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#F6A078]" />
                <span>+1 (555) 284-9100</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#F6A078]" />
                <span>Mon – Sun: 8:00 AM – 11:00 PM</span>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-display text-base font-semibold text-[#F6D398]">
              Table Notes &amp; Seasonal Drops
            </h4>
            <p className="mt-3 text-sm text-[#FFF0E5]/75">
              Receive seasonal menu previews, baker&apos;s hours, and private tasting invites.
            </p>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-2">
              <div className="flex items-center gap-2 rounded-full border border-[#FFF0E5]/20 bg-[#FFFBF7]/10 p-1.5">
                <input
                  type="email"
                  placeholder="you@example.com"
                  {...register("email")}
                  className="w-full bg-transparent px-3 text-sm text-[#FFFBF7] placeholder:text-[#FFF0E5]/50 focus:outline-none"
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  className="shrink-0 px-3.5 py-2"
                  aria-label="Subscribe"
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
              {errors.email && (
                <p className="text-xs text-[#F6A078]">{errors.email.message}</p>
              )}
              {subscribed && (
                <p className="inline-flex items-center gap-1.5 text-xs text-[#F6D398]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Welcome to the Brew &amp; Bite table list.
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#FFF0E5]/10 pt-6 text-xs text-[#FFF0E5]/60 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Brew &amp; Bite Cafe. Eat Well. Live Better.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="font-semibold text-[#F6D398] transition-colors hover:text-[#FFFBF7]"
            >
              Staff Studio Login
            </Link>
            <span>Crafted for effortless table QR &amp; online ordering.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
