/* eslint-disable @next/next/no-img-element */
"use client";

import { useMemo, useState } from "react";

const providerOptions: ProviderOption[] = [
  { value: "auto", label: "Auto (лучший доступный)" },
  { value: "huggingface", label: "Hugging Face" },
  { value: "pollinations", label: "Pollinations (публичный)" },
];

const providerLabels: Record<string, string> = {
  auto: "Auto",
  huggingface: "Hugging Face",
  pollinations: "Pollinations",
};

const huggingFaceModels = [
  { value: "black-forest-labs/flux-schnell", label: "FLUX Schnell · Быстрый SDXL" },
  { value: "stabilityai/stable-diffusion-xl-base-1.0", label: "Stable Diffusion XL Base 1.0" },
  { value: "playgroundai/playground-v2.5-1024px-aesthetic", label: "Playground v2.5 Aesthetic" },
];

const schedulerOptions = [
  { value: "DDIM", label: "DDIM" },
  { value: "DPMSolverMultistep", label: "DPM Solver++" },
  { value: "EulerAncestralDiscrete", label: "Euler Ancestral" },
  { value: "PNDMScheduler", label: "PNDM" },
];

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [width, setWidth] = useState(768);
  const [height, setHeight] = useState(768);
  const [steps, setSteps] = useState(24);
  const [guidance, setGuidance] = useState(4.5);
  const [scheduler, setScheduler] = useState("DDIM");
  const [provider, setProvider] = useState<ProviderOption["value"]>("auto");
  const [model, setModel] = useState(huggingFaceModels[0]?.value ?? "");
  const [seed, setSeed] = useState<string>("");
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<GeneratedImage | null>(null);
  const [history, setHistory] = useState<GeneratedImage[]>([]);

  const canGenerate = useMemo(() => prompt.trim().length >= 8 && !isGenerating, [prompt, isGenerating]);

  const handleGenerate = async () => {
    if (!canGenerate) return;

    setIsGenerating(true);
    setError(null);

    const payload = {
      prompt,
      negativePrompt,
      width,
      height,
      steps,
      guidance,
      scheduler,
      provider,
      model: provider === "huggingface" || provider === "auto" ? model : undefined,
      seed: seed || undefined,
    };

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "Generation failed");
      }

      const data = (await response.json()) as ProviderResponse;
      const image: GeneratedImage = {
        src: data.image,
        prompt,
        negativePrompt,
        width: data.width,
        height: data.height,
        provider: data.provider,
        model: data.model,
        createdAt: Date.now(),
      };

      setCurrentImage(image);
      setHistory((prev) => [image, ...prev].slice(0, 12));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error";
      setError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!currentImage) return;
    const link = document.createElement("a");
    const timestamp = new Date(currentImage.createdAt).toISOString().replace(/[:.]/g, "-");
    link.href = currentImage.src;
    link.download = `dream-forge-${timestamp}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUseHistory = (item: GeneratedImage) => {
    setCurrentImage(item);
    setPrompt(item.prompt);
    setNegativePrompt(item.negativePrompt ?? "");
    setWidth(item.width);
    setHeight(item.height);
    if (item.model) setModel(item.model);
    setProvider(item.provider as ProviderOption["value"]);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />
      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 pb-16 pt-12 lg:flex-row lg:pt-14">
        <section className="w-full space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl backdrop-blur lg:w-[420px]">
          <header>
            <h1 className="text-3xl font-semibold text-white">Dream Forge</h1>
            <p className="mt-2 text-sm text-slate-300/80">
              Генератор изображений на базе открытых моделей. Выбери источник, настрой пайплайн и получи результат.
            </p>
          </header>

          <div className="space-y-4">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-100">Описание (минимум 8 символов)</span>
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                rows={4}
                placeholder="Например: гиперреалистичный портрет робота-бариста в футуристическом кафе"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-slate-400/70 focus:border-sky-400 focus:outline-none focus:ring focus:ring-sky-500/40"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-100">Негативный промпт (опционально)</span>
              <textarea
                value={negativePrompt}
                onChange={(event) => setNegativePrompt(event.target.value)}
                rows={2}
                placeholder="Например: размытый, низкое качество, артефакты"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-slate-400/70 focus:border-sky-400 focus:outline-none focus:ring focus:ring-sky-500/40"
              />
            </label>

            <div className="space-y-2">
              <span className="text-sm font-medium text-slate-100">Провайдер</span>
              <select
                value={provider}
                onChange={(event) => setProvider(event.target.value as ProviderOption["value"])}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none focus:ring focus:ring-sky-500/40"
              >
                {providerOptions.map((option) => (
                  <option key={option.value} value={option.value} className="bg-slate-900">
                    {option.label}
                  </option>
                ))}
              </select>
              {provider !== "pollinations" && (
                <select
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none focus:ring focus:ring-sky-500/40"
                >
                  {huggingFaceModels.map((item) => (
                    <option key={item.value} value={item.value} className="bg-slate-900">
                      {item.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsAdvancedOpen((value) => !value)}
              className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200/80 transition hover:bg-white/10"
            >
              Расширенные настройки
              <span className={`transition-transform ${isAdvancedOpen ? "rotate-180" : "rotate-0"}`}>⌄</span>
            </button>

            {isAdvancedOpen && (
              <div className="space-y-4 rounded-2xl border border-white/5 bg-white/5 p-4">
                <SliderField label="Ширина" min={256} max={1024} step={64} value={width} onChange={setWidth} />
                <SliderField label="Высота" min={256} max={1024} step={64} value={height} onChange={setHeight} />
                <SliderField label="Шаги" min={4} max={40} step={1} value={steps} onChange={setSteps} />
                <SliderField
                  label="Guidance scale"
                  min={1}
                  max={12}
                  step={0.1}
                  value={guidance}
                  onChange={(value) => setGuidance(Number(value.toFixed(1)))}
                />
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-2 text-sm">
                    <span className="font-medium text-slate-100">Сэмплер</span>
                    <select
                      value={scheduler}
                      onChange={(event) => setScheduler(event.target.value)}
                      className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none focus:ring focus:ring-sky-500/40"
                    >
                      {schedulerOptions.map((item) => (
                        <option key={item.value} value={item.value} className="bg-slate-900">
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    <span className="font-medium text-slate-100">Seed (опционально)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={seed}
                      onChange={(event) => setSeed(event.target.value)}
                      className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-slate-400/70 focus:border-sky-400 focus:outline-none focus:ring focus:ring-sky-500/40"
                      placeholder="Случайный"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!canGenerate}
              className={`flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold uppercase tracking-wide text-white transition hover:bg-sky-400 focus:outline-none focus:ring focus:ring-sky-500/40 ${
                !canGenerate ? "cursor-not-allowed bg-white/10 text-slate-400 hover:bg-white/10" : ""
              }`}
            >
              {isGenerating ? (
                <>
                  <LoadingDots /> Генерация...
                </>
              ) : (
                "Сгенерировать"
              )}
            </button>
            {error && <p className="text-sm text-rose-300">{error}</p>}
            <p className="text-xs text-slate-400/80">
              Auto сначала пробует Hugging Face (если задан токен), затем переключается на публичный Pollinations.
            </p>
          </div>
        </section>

        <section className="flex w-full flex-1 flex-col gap-6">
          <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-white/10 bg-black/40 shadow-lg">
            <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Результат</h2>
                <p className="text-xs text-slate-400">Правый клик или кнопка ниже — чтобы сохранить изображение.</p>
              </div>
              {currentImage && (
                <div className="flex items-center gap-3 text-xs text-slate-300">
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
                    {providerLabels[currentImage.provider] ?? currentImage.provider}
                  </span>
                  {currentImage.model && (
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
                      {shortenModel(currentImage.model)}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-1 items-center justify-center bg-slate-950/60 p-6">
              {currentImage ? (
                <figure className="flex flex-col items-center gap-4">
                  <img
                    src={currentImage.src}
                    alt={currentImage.prompt}
                    className="max-h-[520px] max-w-full rounded-2xl border border-white/5 object-contain shadow-2xl"
                  />
                  <figcaption className="max-w-xl text-center text-xs text-slate-300">
                    {currentImage.prompt}
                    {currentImage.negativePrompt ? (
                      <span className="block text-[10px] text-slate-400">
                        − {currentImage.negativePrompt.slice(0, 200)}
                      </span>
                    ) : null}
                  </figcaption>
                </figure>
              ) : (
                <div className="flex flex-col items-center gap-3 text-center text-sm text-slate-400">
                  <div className="flex size-16 items-center justify-center rounded-full border border-white/10 bg-white/5">
                    🎨
                  </div>
                  <p>Добавь описание и нажми «Сгенерировать», чтобы получить изображение.</p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-white/5 px-6 py-4">
              <div className="text-xs text-slate-400">
                {currentImage ? (
                  <>
                    {Math.round(currentImage.width)}×{Math.round(currentImage.height)} px ·{" "}
                    {new Date(currentImage.createdAt).toLocaleTimeString()}
                  </>
                ) : (
                  "В ожидании нового изображения"
                )}
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!currentImage}
                  className={`rounded-lg border border-sky-500/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-sky-300 transition hover:bg-sky-500/10 ${
                    !currentImage ? "cursor-not-allowed border-white/10 text-slate-500 hover:bg-transparent" : ""
                  }`}
                >
                  Скачать
                </button>
              </div>
            </div>
          </div>

          {history.length > 0 && (
            <aside className="space-y-4 rounded-3xl border border-white/10 bg-black/40 p-5 shadow-inner">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">История</h3>
                <span className="text-xs text-slate-400">{history.length} / 12</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {history.map((item) => (
                  <button
                    type="button"
                    key={item.createdAt}
                    onClick={() => handleUseHistory(item)}
                    className="group flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-2 text-left transition hover:border-sky-400/70 hover:bg-sky-500/10"
                  >
                    <div className="relative aspect-square overflow-hidden rounded-xl border border-white/10">
                      <img
                        src={item.src}
                        alt={item.prompt}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                      <div className="absolute right-2 top-2 rounded-full border border-white/10 bg-black/50 px-2 py-0.5 text-[10px] uppercase text-slate-200">
                        {providerLabels[item.provider] ?? item.provider}
                      </div>
                    </div>
                    <p
                      className="text-xs text-slate-200"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </aside>
          )}
        </section>
      </div>
    </main>
  );
}

type ProviderResponse = {
  image: string;
  provider: "huggingface" | "pollinations";
  model?: string;
  width: number;
  height: number;
};

type GeneratedImage = {
  src: string;
  prompt: string;
  negativePrompt?: string;
  provider: ProviderResponse["provider"];
  model?: string;
  width: number;
  height: number;
  createdAt: number;
};

type ProviderOption = {
  value: "auto" | "huggingface" | "pollinations";
  label: string;
};

type SliderFieldProps = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
};

function SliderField({ label, min, max, step, value, onChange }: SliderFieldProps) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="flex items-center justify-between">
        <span className="font-medium text-slate-100">{label}</span>
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] uppercase text-slate-300/80">
          {value}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-sky-400"
      />
    </label>
  );
}

function shortenModel(model: string) {
  if (model.length <= 32) return model;
  const parts = model.split("/");
  if (parts.length === 2) {
    return `${parts[0]}/${parts[1].slice(0, 14)}…`;
  }
  return `${model.slice(0, 28)}…`;
}

function LoadingDots() {
  return (
    <span className="flex items-center gap-1">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/90 [animation-delay:-0.2s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/90 [animation-delay:-0.1s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/90" />
    </span>
  );
}
