import { useCallback, useEffect, useRef, useState } from "react";

import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { PreviewView } from "./components/PreviewView";
import { UploadView } from "./components/UploadView";
import { ApiError, checkHealth, generatePortfolio } from "./lib/api";
import { toUiError } from "./lib/errors";
import type { GenerateResponse, HealthState, UiError } from "./types";

export default function App() {
  const [health, setHealth] = useState<HealthState>({ status: "loading" });
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [sourceName, setSourceName] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<UiError | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    checkHealth(controller.signal)
      .then((data) => {
        if (active) {
          setHealth({ status: "online", llmConfigured: Boolean(data.llm_configured) });
        }
      })
      .catch(() => {
        if (active) {
          setHealth({ status: "offline" });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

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

  const handleGenerate = useCallback(async (file: File) => {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    setIsGenerating(true);
    setError(null);

    try {
      const data = await generatePortfolio(file);
      setHealth({ status: "online", llmConfigured: true });
      setSourceName(file.name);
      setResult(data);
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "LLM_NOT_CONFIGURED") {
        setHealth({ status: "online", llmConfigured: false });
      }
      setError(toUiError(caught));
    } finally {
      inFlight.current = false;
      setIsGenerating(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    if (inFlight.current) {
      return;
    }
    setResult(null);
    setSourceName("");
    setError(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const dismissError = useCallback(() => setError(null), []);

  return (
    <div className="flex min-h-screen flex-col">
      <Header health={health} onHome={result ? handleReset : () => undefined} />

      <main className="flex-1">
        {result ? (
          <PreviewView result={result} sourceName={sourceName} onReset={handleReset} />
        ) : (
          <UploadView
            isGenerating={isGenerating}
            error={error}
            health={health}
            onGenerate={handleGenerate}
            onValidationError={setError}
            onDismissError={dismissError}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
