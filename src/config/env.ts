import { config } from "dotenv";
import { z } from "zod";

config();

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().default(""),
  INDIAN_KANOON_API_KEY: z.string().default(""),
  MODEL: z.string().default("gemini-2.5-flash"),
});

export const env = EnvSchema.parse(process.env);