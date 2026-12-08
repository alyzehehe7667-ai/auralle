import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Please enter a valid email.").max(254);
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.")
  .regex(/[A-Za-z]/, "Password needs at least one letter.")
  .regex(/[0-9]/, "Password needs at least one number.");

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(80),
  email: emailSchema,
  password: passwordSchema,
});
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Please enter your password.").max(128) });

const tag = z.string().trim().min(1).max(40);
export const profileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  skin_type: z.enum(["oily", "dry", "combination", "normal", "sensitive"]).nullable().optional(),
  skin_concerns: z.array(tag).max(12).optional(),
  sensitivity: z.enum(["low", "medium", "high"]).nullable().optional(),
  hair_type: z.enum(["straight", "wavy", "curly", "coily"]).nullable().optional(),
  hair_concerns: z.array(tag).max(12).optional(),
  makeup_style: z.enum(["natural", "soft-glam", "bold", "minimal"]).nullable().optional(),
  makeup_preferences: z.array(tag).max(12).optional(),
  budget: z.enum(["low", "mid", "high"]).nullable().optional(),
  photo_consent: z.boolean().optional(),
});

const score = z.number().int().min(0).max(100);
export const scanSchema = z.object({
  skin_type: z.enum(["oily", "dry", "combination", "normal", "sensitive"]),
  oiliness: score,
  dryness: score,
  redness: score.nullable(),
  unevenness: score.nullable(),
  tone_hex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
  lab_l: z.number().min(0).max(100).nullable(),
  lab_a: z.number().min(-128).max(128).nullable(),
  lab_b: z.number().min(-128).max(128).nullable(),
  ita: z.number().min(-90).max(90).nullable(),
  undertone: z.enum(["warm", "cool", "neutral", "olive"]).nullable(),
  face_shape: z.enum(["Oval", "Round", "Square", "Heart", "Oblong", "Diamond"]).nullable(),
  concerns: z.array(z.object({ key: tag, label: z.string().max(60), level: z.enum(["low", "moderate", "high"]), source: z.string().max(60) })).max(12),
  questionnaire: z.record(z.string().max(30), z.string().max(30)).default({}),
  quality: z.object({ ok: z.boolean(), brightness: z.number(), issues: z.array(z.string().max(200)).max(10) }).partial().default({}),
});

export const journalSchema = z.object({
  entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  skin_feel: z.enum(["great", "good", "okay", "irritated", "breakout", "dry", "oily"]).nullable().optional(),
  notes: z.string().trim().min(1, "Write a short note.").max(2000),
});

export const checklistSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  step_key: z.string().regex(/^[a-z0-9-]{2,40}$/),
  done: z.boolean(),
});

export const savedSchema = z.object({
  kind: z.enum(["product", "look", "wishlist", "routine"]),
  source: z.enum(["products", "pakistani_products", "look", "routine"]),
  ref_id: z.number().int().positive().nullable().optional(),
  label: z.string().trim().min(1).max(160),
  data: z.record(z.string().max(40), z.union([z.string().max(1200), z.number(), z.boolean(), z.null()])).default({}),
});

export const chatSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(20),
});
