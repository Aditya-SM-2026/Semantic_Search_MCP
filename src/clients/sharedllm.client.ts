import OpenAI from "openai";

import { env } from "../config/env";

export const sharedLLMClient = new OpenAI({
  baseURL: env.SHAREDLLM_BASE_URL,

  apiKey: env.SHAREDLLM_KEY,
});