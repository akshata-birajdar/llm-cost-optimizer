"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getModel, MODELS } from "@/data/models";
import { IntakeBox } from "@/components/IntakeBox";
import { emptyLine, fieldErrors, parseWorkload } from "@/lib/schema";
import {
  clearWorkload,
  getSavedWorkloadServerSnapshot,
  getSavedWorkloadSnapshot,
  saveWorkload,
} from "@/lib/storage";
import type {
  Provider,
  QualityRequirement,
  TaskType,
  Workload,
  WorkloadLine,
} from "@/lib/types";

const MAX_LINES = 10;
const SAVE_DELAY_MS = 300;

const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq",
};

const PROVIDERS: Provider[] = (Object.keys(PROVIDER_LABELS) as Provider[]).filter(
  (provider) => MODELS.some((model) => model.provider === provider),
);

const TASK_OPTIONS: { value: TaskType; label: string }[] = [
  { value: "chat", label: "Chat" },
  { value: "classification_extraction", label: "Classification / extraction" },
  { value: "summarisation", label: "Summarisation" },
  { value: "code_generation", label: "Code generation" },
  { value: "rag_qa", label: "RAG / Q&A" },
  { value: "agentic", label: "Agentic / multi-step" },
];

const QUALITY_OPTIONS: {
  value: QualityRequirement;
  label: string;
  help: string;
}[] = [
  {
    value: "frontier",
    label: "Must stay frontier",
    help: "Keep this on a top-tier model; any drop in quality is unacceptable.",
  },
  {
    value: "good_enough",
    label: "Good enough is fine",
    help: "A cheaper model is fine if results stay close to what you get today.",
  },
  {
    value: "cheapest",
    label: "Cheapest that works",
    help: "Find the lowest price, even if quality drops a little.",
  },
];

/** Order used to find the first field with an error. */
const FIELD_ORDER = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cacheablePrefixShare",
  "batchableShare",
] as const;

const INPUT_CLASS =
  "min-h-11 w-full rounded-md border border-zinc-400 bg-white px-3 py-2 text-base text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 aria-[invalid=true]:border-red-600";
const BUTTON_CLASS =
  "min-h-11 min-w-11 rounded-md px-4 py-2 text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY_BUTTON_CLASS = `${BUTTON_CLASS} border border-zinc-400 bg-white text-zinc-900 hover:bg-zinc-100`;

function subscribeNoop(): () => void {
  return () => {};
}

function fieldId(lineId: string, field: string): string {
  return `${lineId}-${field}`;
}

function parseNumber(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function errorMessages(lines: readonly WorkloadLine[]): string[] {
  return lines.flatMap((line, index) =>
    Object.values(fieldErrors(line))
      .filter((message): message is string => typeof message === "string")
      .map((message) => `Line ${index + 1}: ${message}`),
  );
}

function focusFirstError(lines: readonly WorkloadLine[]): void {
  for (const line of lines) {
    const errors = fieldErrors(line);
    const field = FIELD_ORDER.find((key) => errors[key] !== undefined);
    if (field) {
      const element = document.getElementById(fieldId(line.id, field));
      element?.focus();
      element?.scrollIntoView({ block: "center" });
      return;
    }
  }
}

/** Loads saved state on the client only, then hands it to the editor. */
export function WorkloadForm() {
  const saved = useSyncExternalStore(
    subscribeNoop,
    getSavedWorkloadSnapshot,
    getSavedWorkloadServerSnapshot,
  );

  if (saved.status === "pending") {
    return (
      <p role="status" className="text-zinc-600">
        Loading your workload…
      </p>
    );
  }

  return (
    <WorkloadEditor initial={saved.status === "ready" ? saved.workload : null} />
  );
}

function WorkloadEditor({ initial }: { initial: Workload | null }) {
  const router = useRouter();
  const [lines, setLines] = useState<WorkloadLine[]>(
    () => initial ?? [emptyLine()],
  );
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [summary, setSummary] = useState<string[]>([]);
  const [saved, setSaved] = useState(initial !== null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  function cancelPendingSave(): void {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }

  function commit(next: WorkloadLine[]): void {
    setLines(next);
    setSaved(false);
    cancelPendingSave();
    timer.current = setTimeout(() => {
      const result = parseWorkload(next);
      if (result.ok) {
        saveWorkload(result.data);
        setSaved(true);
      }
    }, SAVE_DELAY_MS);
  }

  function updateLine(id: string, patch: Partial<WorkloadLine>): void {
    commit(
      lines.map((line) => {
        if (line.id !== id) {
          return line;
        }
        // A manual edit means the value is no longer inferred.
        const edited = Object.keys(patch);
        const inferred = line.inferred?.filter((name) => !edited.includes(name));
        return { ...line, ...patch, inferred };
      }),
    );
  }

  function markTouched(lineId: string, field: string): void {
    setTouched((previous) => ({ ...previous, [fieldId(lineId, field)]: true }));
  }

  function addLine(): void {
    if (lines.length < MAX_LINES) {
      commit([...lines, emptyLine()]);
    }
  }

  function removeLine(id: string): void {
    if (lines.length > 1) {
      commit(lines.filter((line) => line.id !== id));
    }
  }

  function handleReset(): void {
    cancelPendingSave();
    clearWorkload();
    setLines([emptyLine()]);
    setTouched({});
    setSubmitted(false);
    setSummary([]);
    setSaved(false);
  }

  function applyIntake(next: WorkloadLine[]): void {
    commit(next);
    setTouched({});
    setSubmitted(false);
    setSummary([]);
  }

  function handleCalculate(): void {
    setSubmitted(true);
    const result = parseWorkload(lines);
    if (!result.ok) {
      const messages = errorMessages(lines);
      setSummary(messages.length > 0 ? messages : result.issues);
      focusFirstError(lines);
      return;
    }
    setSummary([]);
    cancelPendingSave();
    saveWorkload(result.data);
    router.push("/results");
  }

  return (
    <div className="flex flex-col gap-6">
    <IntakeBox onApply={applyIntake} />
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        handleCalculate();
      }}
      className="flex flex-col gap-6"
    >
      <div aria-live="assertive">
        {summary.length > 0 ? (
          <div
            role="alert"
            className="rounded-md border border-red-600 bg-red-50 p-4 text-red-900"
          >
            <p className="font-semibold">
              Fix {summary.length} {summary.length === 1 ? "problem" : "problems"}{" "}
              before calculating:
            </p>
            <ul className="mt-2 list-disc pl-5">
              {summary.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {lines.map((line, index) => (
        <LineCard
          key={line.id}
          line={line}
          index={index}
          canRemove={lines.length > 1}
          submitted={submitted}
          touched={touched}
          onChange={(patch) => updateLine(line.id, patch)}
          onTouch={(field) => markTouched(line.id, field)}
          onRemove={() => removeLine(line.id)}
        />
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={addLine}
          disabled={lines.length >= MAX_LINES}
          className={SECONDARY_BUTTON_CLASS}
        >
          Add line
        </button>
        <button
          type="submit"
          className={`${BUTTON_CLASS} bg-blue-700 text-white hover:bg-blue-800`}
        >
          Calculate savings
        </button>
        <button
          type="button"
          onClick={handleReset}
          className={SECONDARY_BUTTON_CLASS}
        >
          Reset
        </button>
      </div>

      <p role="status" className="text-sm text-zinc-600">
        {saved
          ? "Saved on this device"
          : "Changes save on this device once every field is valid."}
      </p>
    </form>
    </div>
  );
}

interface LineCardProps {
  line: WorkloadLine;
  index: number;
  canRemove: boolean;
  submitted: boolean;
  touched: Record<string, boolean>;
  onChange: (patch: Partial<WorkloadLine>) => void;
  onTouch: (field: string) => void;
  onRemove: () => void;
}

function LineCard({
  line,
  index,
  canRemove,
  submitted,
  touched,
  onChange,
  onTouch,
  onRemove,
}: LineCardProps) {
  const errors = fieldErrors(line);
  const provider = getModel(line.modelId)?.provider ?? PROVIDERS[0];
  const providerModels = MODELS.filter((model) => model.provider === provider);
  const headingId = `${line.id}-heading`;

  function errorFor(field: string): string | undefined {
    const visible = submitted || touched[fieldId(line.id, field)] === true;
    return visible ? errors[field] : undefined;
  }

  function isInferred(field: string): boolean {
    return line.inferred?.includes(field) ?? false;
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border border-zinc-300 bg-white p-4 text-zinc-900 md:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={headingId} className="text-lg font-semibold">
          Workload line {index + 1}
        </h2>
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          className={SECONDARY_BUTTON_CLASS}
          aria-label={`Remove line ${index + 1}`}
        >
          Remove line
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          id={fieldId(line.id, "provider")}
          label="Provider"
          inferred={isInferred("modelId")}
        >
          {(props) => (
            <select
              {...props}
              className={INPUT_CLASS}
              value={provider}
              onChange={(event) => {
                const next = MODELS.find(
                  (model) => model.provider === event.target.value,
                );
                if (next) {
                  onChange({ modelId: next.id });
                }
              }}
            >
              {PROVIDERS.map((id) => (
                <option key={id} value={id}>
                  {PROVIDER_LABELS[id]}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          id={fieldId(line.id, "modelId")}
          label="Model"
          error={errorFor("modelId")}
          inferred={isInferred("modelId")}
        >
          {(props) => (
            <select
              {...props}
              className={INPUT_CLASS}
              value={line.modelId}
              onChange={(event) => onChange({ modelId: event.target.value })}
              onBlur={() => onTouch("modelId")}
            >
              {providerModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.displayName}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          id={fieldId(line.id, "requestsPerMonth")}
          label="Requests per month"
          error={errorFor("requestsPerMonth")}
          inferred={isInferred("requestsPerMonth")}
        >
          {(props) => (
            <input
              {...props}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              className={INPUT_CLASS}
              value={Number.isNaN(line.requestsPerMonth) ? "" : line.requestsPerMonth}
              onChange={(event) =>
                onChange({ requestsPerMonth: parseNumber(event.target.value) })
              }
              onBlur={() => onTouch("requestsPerMonth")}
            />
          )}
        </Field>

        <Field
          id={fieldId(line.id, "taskType")}
          label="Task type"
          error={errorFor("taskType")}
          inferred={isInferred("taskType")}
        >
          {(props) => (
            <select
              {...props}
              className={INPUT_CLASS}
              value={line.taskType}
              onChange={(event) =>
                onChange({ taskType: event.target.value as TaskType })
              }
              onBlur={() => onTouch("taskType")}
            >
              {TASK_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          id={fieldId(line.id, "avgInputTokens")}
          label="Average input tokens per request"
          error={errorFor("avgInputTokens")}
          inferred={isInferred("avgInputTokens")}
        >
          {(props) => (
            <input
              {...props}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              className={INPUT_CLASS}
              value={Number.isNaN(line.avgInputTokens) ? "" : line.avgInputTokens}
              onChange={(event) =>
                onChange({ avgInputTokens: parseNumber(event.target.value) })
              }
              onBlur={() => onTouch("avgInputTokens")}
            />
          )}
        </Field>

        <Field
          id={fieldId(line.id, "avgOutputTokens")}
          label="Average output tokens per request"
          error={errorFor("avgOutputTokens")}
          inferred={isInferred("avgOutputTokens")}
        >
          {(props) => (
            <input
              {...props}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              className={INPUT_CLASS}
              value={Number.isNaN(line.avgOutputTokens) ? "" : line.avgOutputTokens}
              onChange={(event) =>
                onChange({ avgOutputTokens: parseNumber(event.target.value) })
              }
              onBlur={() => onTouch("avgOutputTokens")}
            />
          )}
        </Field>

        <fieldset className="md:col-span-2">
          <legend className="mb-2 flex items-center gap-2 font-medium">
            Quality requirement
            {isInferred("quality") ? <InferredBadge /> : null}
          </legend>
          <div className="flex flex-col gap-2">
            {QUALITY_OPTIONS.map((option) => {
              const optionId = fieldId(line.id, `quality-${option.value}`);
              return (
                <label
                  key={option.value}
                  htmlFor={optionId}
                  className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-zinc-300 p-3 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-50"
                >
                  <input
                    id={optionId}
                    type="radio"
                    name={fieldId(line.id, "quality")}
                    value={option.value}
                    checked={line.quality === option.value}
                    onChange={() => onChange({ quality: option.value })}
                    aria-describedby={`${optionId}-help`}
                    className="mt-0.5 h-5 w-5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                  />
                  <span>
                    <span className="block font-medium">{option.label}</span>
                    <span
                      id={`${optionId}-help`}
                      className="block text-sm text-zinc-600"
                    >
                      {option.help}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <ShareField
          id={fieldId(line.id, "cacheablePrefixShare")}
          label="Share of input that is a repeated prefix"
          help="The part of every prompt that never changes, such as your system prompt or shared context."
          value={line.cacheablePrefixShare}
          error={errorFor("cacheablePrefixShare")}
          inferred={isInferred("cacheablePrefixShare")}
          onChange={(value) => onChange({ cacheablePrefixShare: value })}
        />

        <ShareField
          id={fieldId(line.id, "batchableShare")}
          label="Share of requests that can wait up to 24 hours"
          help="Work nobody is waiting on live, like overnight summaries or bulk classification."
          value={line.batchableShare}
          error={errorFor("batchableShare")}
          inferred={isInferred("batchableShare")}
          onChange={(value) => onChange({ batchableShare: value })}
        />
      </div>
    </section>
  );
}

function InferredBadge() {
  return (
    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
      Inferred
    </span>
  );
}

interface ControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

interface FieldProps {
  id: string;
  label: string;
  help?: string;
  error?: string;
  inferred?: boolean;
  children: (props: ControlProps) => React.ReactNode;
}

/** Label, control, optional help text and an inline error linked by id. */
function Field({ id, label, help, error, inferred, children }: FieldProps) {
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy =
    [help ? helpId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex items-center gap-2 font-medium">
        {label}
        {inferred ? <InferredBadge /> : null}
      </label>
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
      })}
      {help ? (
        <p id={helpId} className="text-sm text-zinc-600">
          {help}
        </p>
      ) : null}
      <div aria-live="polite">
        {error ? (
          <p id={errorId} className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

interface ShareFieldProps {
  id: string;
  label: string;
  help: string;
  value: number;
  error?: string;
  inferred?: boolean;
  onChange: (value: number) => void;
}

function ShareField({
  id,
  label,
  help,
  value,
  error,
  inferred,
  onChange,
}: ShareFieldProps) {
  const percent = Math.round(value * 100);
  return (
    <Field id={id} label={`${label}: ${percent}%`} help={help} error={error} inferred={inferred}>
      {(props) => (
        <input
          {...props}
          type="range"
          min={0}
          max={100}
          step={1}
          value={percent}
          onChange={(event) => onChange(Number(event.target.value) / 100)}
          className="min-h-11 w-full rounded-md accent-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        />
      )}
    </Field>
  );
}
