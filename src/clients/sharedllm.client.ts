import OpenAI from "openai";

import { env } from "../config/env";

export const sharedLLMClient = env.SHAREDLLM_KEY
  ? new OpenAI({
      baseURL: env.SHAREDLLM_BASE_URL,
      // The provider's own Authorization header is optional; SharedLLM injects
      // a pooled key if omitted. The virtual key that identifies this account is
      // sent via the X-SharedLLM-Key header instead.
      apiKey: "unused",
      defaultHeaders: {
        "X-SharedLLM-Key": env.SHAREDLLM_KEY,
      },
    })
  : null;