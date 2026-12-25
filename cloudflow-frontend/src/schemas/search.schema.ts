import { z } from "zod";

export const searchQuerySchema = z.object({
  query: z.string().trim().min(1).max(200),
});

export const searchUrlQuerySchema = z
  .string()
  .trim()
  .max(200)
  .catch("");
