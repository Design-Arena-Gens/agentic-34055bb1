import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const requestSchema = z.object({
  prompt: z.string().min(8, 'Prompt is too short'),
  negativePrompt: z.string().optional().default(''),
  width: z
    .union([z.string(), z.number()])
    .transform((v) => Number(v) || 512)
    .pipe(z.number().int().min(256).max(1024)),
  height: z
    .union([z.string(), z.number()])
    .transform((v) => Number(v) || 512)
    .pipe(z.number().int().min(256).max(1024)),
  steps: z
    .union([z.string(), z.number()])
    .transform((v) => Number(v) || 4)
    .pipe(z.number().int().min(4).max(50)),
  guidance: z
    .union([z.string(), z.number()])
    .transform((v) => Number(v) || 3.5)
    .pipe(z.number().min(1).max(20)),
  scheduler: z.string().optional().default('DDIM'),
  model: z.string().optional(),
  provider: z.enum(['auto', 'huggingface', 'pollinations']).optional().default('auto'),
  seed: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((v) => {
      if (v === null || v === undefined || v === '') return undefined;
      const num = Number(v);
      return Number.isFinite(num) ? Math.round(num) : undefined;
    }),
});

type RequestPayload = z.infer<typeof requestSchema>;

const HUGGING_FACE_MODELS = {
  'black-forest-labs/flux-schnell': {
    label: 'FLUX Schnell (fast, SDXL quality)',
    maxSize: 1024,
  },
  'stabilityai/stable-diffusion-xl-base-1.0': {
    label: 'Stable Diffusion XL Base',
    maxSize: 1024,
  },
  'playgroundai/playground-v2.5-1024px-aesthetic': {
    label: 'Playground v2.5 Aesthetic',
    maxSize: 1024,
  },
};

class ProviderError extends Error {
  status: number;
  details?: Record<string, unknown>;

  constructor(message: string, status = 500, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = requestSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: parsed.error.format(),
        },
        { status: 400 },
      );
    }

    const payload = parsed.data;
    const provider = resolveProvider(payload.provider);

    const result =
      provider === 'huggingface'
        ? await runHuggingFace(payload)
        : await runPollinations(payload);

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ProviderError) {
      return NextResponse.json(
        {
          error: error.message,
          details: error.details,
        },
        { status: error.status },
      );
    }

    console.error('[image-generate] Unexpected error', error);

    return NextResponse.json(
      {
        error: 'Unexpected server error',
      },
      { status: 500 },
    );
  }
}

function resolveProvider(preference: RequestPayload['provider']) {
  if (preference === 'huggingface') return 'huggingface';
  if (preference === 'pollinations') return 'pollinations';

  return process.env.HUGGINGFACE_TOKEN ? 'huggingface' : 'pollinations';
}

async function runHuggingFace(payload: RequestPayload) {
  const token = process.env.HUGGINGFACE_TOKEN;

  if (!token) {
    throw new ProviderError('Hugging Face token is not configured', 422, {
      env: 'HUGGINGFACE_TOKEN',
    });
  }

  const model = selectHuggingFaceModel(payload.model);
  const maxSize = HUGGING_FACE_MODELS[model].maxSize;
  const width = Math.min(payload.width, maxSize);
  const height = Math.min(payload.height, maxSize);

  const body = {
    inputs: payload.prompt,
    parameters: {
      negative_prompt: payload.negativePrompt,
      guidance_scale: payload.guidance,
      num_inference_steps: payload.steps,
      width,
      height,
      scheduler: payload.scheduler,
      generator: payload.seed,
    },
  };

  const url = `https://api-inference.huggingface.co/models/${model}`;
  const maxTries = 6;

  for (let attempt = 0; attempt < maxTries; attempt += 1) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'image/png',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (response.status === 202) {
      await waitFor(1500 + attempt * 500);
      continue;
    }

    if (!response.ok) {
      const errorBody = await safeReadJSON(response);
      throw new ProviderError('Hugging Face generation failed', response.status, {
        provider: 'huggingface',
        model,
        body: errorBody,
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const imageBase64 = bufferToBase64(arrayBuffer);

    return {
      image: `data:image/png;base64,${imageBase64}`,
      provider: 'huggingface' as const,
      model,
      width,
      height,
    };
  }

  throw new ProviderError('Timed out waiting for Hugging Face model', 504, {
    provider: 'huggingface',
  });
}

async function runPollinations(payload: RequestPayload) {
  const width = Math.min(payload.width, 1024);
  const height = Math.min(payload.height, 1024);

  const url = new URL(`https://image.pollinations.ai/prompt/${encodeURIComponent(payload.prompt)}`);
  url.searchParams.set('width', String(width));
  url.searchParams.set('height', String(height));
  url.searchParams.set('seed', String(payload.seed ?? Date.now()));
  url.searchParams.set('nologo', 'true');
  url.searchParams.set('private', 'true');

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'image/png',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    const text = await response.text();
    throw new ProviderError('Pollinations request failed', response.status, {
      provider: 'pollinations',
      body: text.slice(0, 500),
    });
  }

  const arrayBuffer = await response.arrayBuffer();
  const contentType = response.headers.get('content-type') ?? 'image/png';
  const imageBase64 = bufferToBase64(arrayBuffer);

  return {
    image: `data:${contentType};base64,${imageBase64}`,
    provider: 'pollinations' as const,
    width,
    height,
  };
}

function selectHuggingFaceModel(model?: string) {
  if (model && model in HUGGING_FACE_MODELS) {
    return model as keyof typeof HUGGING_FACE_MODELS;
  }

  return 'black-forest-labs/flux-schnell' as const;
}

function bufferToBase64(data: ArrayBuffer) {
  return Buffer.from(data).toString('base64');
}

async function safeReadJSON(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function waitFor(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

