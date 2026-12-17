import { useCallback, useEffect, useRef, useState } from "react";

import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { PreviewView } from "./components/PreviewView";
import { ReviewView } from "./components/ReviewView";
import { StepIndicator } from "./components/StepIndicator";
import { UploadView } from "./components/UploadView";
import {
  ApiError,
  checkHealth,
  extractResume,
  fetchSampleProfile,
  renderPortfolio,
} from "./lib/api";
import { toUiError } from "./lib/errors";
import type {
  AccentId,
  GenerateResponse,
  HealthState,
  Profile,
  StudioStep,
  TemplateId,
  UiError,
} from "./types";

export default function App() {
  const [health, setHealth] = useState<HealthState>({ status: "loading" });
  const [step, setStep] = useState<StudioStep>("upload");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [sourceName, setSourceName] = useState("");
  const [isSample, setIsSample] = useState(false);
  const [template, setTemplate] = useState<TemplateId>("modern");
  const [accent, setAccent] = useState<AccentId>("teal");
  const [isExtracting, setIsExtracting] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState<UiError | null>(null);
  const inFlight = useRef(false);

  const healthAbortRef = useRef<AbortController | null>(null);

  const runHealthCheck = useCallback((retryOnColdStart = false) => {
    healthAbortRef.current?.abort();
    const controller = new AbortController();
    healthAbortRef.current = controller;
    setHealth({ status: "loading" });

    checkHealth(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setHealth({ status: "online", llmConfigured: Boolean(data.llm_configured) });
        }
      })
      .catch((caught) => {
        if (controller.signal.aborted || (caught instanceof DOMException && caught.name === "AbortError")) {
          return;
        }
        if (retryOnColdStart) {
          window.setTimeout(() => {
            if (!controller.signal.aborted) {
              runHealthCheck(false);
            }
          }, 3500);
          return;
        }
        setHealth({ status: "offline" });
      });
  }, []);

  useEffect(() => {
    runHealthCheck(true);
    return () => {
      healthAbortRef.current?.abort();
    };
  }, [runHealthCheck]);

  // Dropping a file outside the drop zone should never navigate away from the app.
  useEffect(() => {
    function preventFileDrop(event: DragEvent) {
      if (event.dataTransfer?.types?.includes("Files")) {
        event.preventDefault();
      }
    }

    window.addEventListener("dragover", preventFileDrop);
    window.addEventListener("drop", preventFileDrop);
    return () => {
      window.removeEventListener("dragover", preventFileDrop);
      window.removeEventListener("drop", preventFileDrop);
    };
  }, []);

  const handleExtract = useCallback(async (file: File) => {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    setIsExtracting(true);
    setError(null);

    try {
      const data = await extractResume(file);
      setHealth({ status: "online", llmConfigured: true });
      setSourceName(data.filename || file.name);
      setIsSample(false);
      setProfile(data.profile);
      setResult(null);
      setStep("review");
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "LLM_NOT_CONFIGURED") {
        setHealth({ status: "online", llmConfigured: false });
      }
      setError(toUiError(caught));
    } finally {
      inFlight.current = false;
      setIsExtracting(false);
    }
  }, []);

  const handleTrySample = useCallback(async () => {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    setIsLoadingSample(true);
    setError(null);

    try {
      const data = await fetchSampleProfile();
      setSourceName(data.filename);
      setIsSample(true);
      setProfile(data.profile);
      setResult(null);
      setStep("review");
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (caught) {
      setError(toUiError(caught));
    } finally {
      inFlight.current = false;
      setIsLoadingSample(false);
    }
  }, []);

  const runRender = useCallback(
    async (nextProfile: Profile, nextTemplate: TemplateId, nextAccent: AccentId) => {
      if (inFlight.current) {
        return;
      }

      inFlight.current = true;
      setIsRendering(true);
      setError(null);

      try {
        const rendered = await renderPortfolio({
          profile: nextProfile,
          template: nextTemplate,
          accent: nextAccent,
        });
        setProfile(rendered.profile);
        setTemplate(rendered.template);
        setAccent(rendered.accent);
        setResult(rendered);
        setStep("preview");
        window.scrollTo({ top: 0, behavior: "auto" });
      } catch (caught) {
        setError(toUiError(caught));
      } finally {
        inFlight.current = false;
        setIsRendering(false);
      }
    },
    [],
  );

  const handleGenerateFromReview = useCallback(() => {
    if (profile) {
      void runRender(profile, template, accent);
    }
  }, [accent, profile, runRender, template]);

  const handlePreviewTemplateChange = useCallback(
    (nextTemplate: TemplateId) => {
      setTemplate(nextTemplate);
      if (profile) {
        void runRender(profile, nextTemplate, accent);
      }
    },
    [accent, profile, runRender],
  );

  const handlePreviewAccentChange = useCallback(
    (nextAccent: AccentId) => {
      setAccent(nextAccent);
      if (profile) {
        void runRender(profile, template, nextAccent);
      }
    },
    [profile, runRender, template],
  );

  const handleReset = useCallback(() => {
    if (inFlight.current) {
      return;
    }
    setStep("upload");
    setProfile(null);
    setResult(null);
    setSourceName("");
    setIsSample(false);
    setError(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const handleStepSelect = useCallback(
    (nextStep: StudioStep) => {
      if (inFlight.current) {
        return;
      }
      setError(null);
      if (nextStep === "upload") {
        setStep("upload");
      } else if (nextStep === "review" && profile) {
        setStep("review");
      } else if (nextStep === "preview" && result) {
        setStep("preview");
      }
      window.scrollTo({ top: 0, behavior: "auto" });
    },
    [profile, result],
  );

  const dismissError = useCallback(() => setError(null), []);

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        health={health}
        onHome={step !== "upload" ? handleReset : () => undefined}
        onRetryHealth={() => runHealthCheck(false)}
      />
      <StepIndicator
        current={step}
        canReview={profile !== null}
        canPreview={result !== null}
        disabled={isExtracting || isLoadingSample || isRendering}
        onSelectStep={handleStepSelect}
      />

      <main className="flex-1">
        {step === "preview" && result ? (
          <PreviewView
            result={result}
            sourceName={sourceName}
            template={template}
            accent={accent}
            isRendering={isRendering}
            error={error}
            onTemplateChange={handlePreviewTemplateChange}
            onAccentChange={handlePreviewAccentChange}
            onEditDetails={() => handleStepSelect("review")}
            onRegenerate={handleGenerateFromReview}
            onReset={handleReset}
            onDismissError={dismissError}
          />
        ) : step === "review" && profile ? (
          <ReviewView
            profile={profile}
            sourceName={sourceName}
            isSample={isSample}
            template={template}
            accent={accent}
            isRendering={isRendering}
            error={error}
            onChange={setProfile}
            onTemplateChange={setTemplate}
            onAccentChange={setAccent}
            onGenerate={handleGenerateFromReview}
            onBack={handleReset}
            onDismissError={dismissError}
          />
        ) : (
          <UploadView
            isGenerating={isExtracting}
            isLoadingSample={isLoadingSample}
            error={error}
            health={health}
            onGenerate={handleExtract}
            onTrySample={handleTrySample}
            onValidationError={setError}
            onDismissError={dismissError}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
