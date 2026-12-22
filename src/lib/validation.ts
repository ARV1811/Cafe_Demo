import { z } from "zod";

export const checkoutFormSchema = z
  .object({
    diningMode: z.enum(["dine_in", "takeaway", "delivery"]),
    tableNumber: z.string().trim().optional(),
    customerName: z
      .string()
      .trim()
      .min(2, "Please enter your full name before payment")
      .max(60, "Name must be 60 characters or less"),
    phone: z
      .string()
      .trim()
      .min(7, "Please enter a valid mobile / WhatsApp number")
      .max(20, "Phone number is too long")
      .regex(/^[+\d\s()-]+$/, "Use digits, spaces, +, or - only"),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .optional()
      .or(z.literal("")),
    address: z.string().trim().optional(),
    orderInstructions: z
      .string()
      .trim()
      .max(240, "Instructions must be under 240 characters")
      .optional(),
    paymentMethod: z.enum(["cash", "upi", "card"]),
  })
  .superRefine((data, ctx) => {
    if (data.diningMode === "dine_in" && !data.tableNumber?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tableNumber"],
        message: "Please select or enter your table number (e.g. T12)",
      });
    }
    if (
      data.diningMode === "delivery" &&
      (!data.address || data.address.trim().length < 6)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["address"],
        message: "Please enter a delivery address",
      });
    }
  });

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name"),
  email: z.string().trim().email("Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^[+\d\s()-]{7,20}$/.test(val), {
      message: "Enter a valid phone number",
    }),
  topic: z.enum(["reservation", "catering", "feedback", "general"]),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters)"),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export type NewsletterValues = z.infer<typeof newsletterSchema>;
