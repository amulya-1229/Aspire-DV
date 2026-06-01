/**
 * Index Page - Entry point for the Analytics Dashboard application.
 * Manages the flow: Upload Data → Run Analysis → Display Dashboard.
 */
import { useState, useCallback } from "react";
import { DataUploader } from "@/components/DataUploader";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { runAnalysis, AnalysisResult } from "@/lib/analytics-engine";
import { generateSampleData } from "@/lib/sample-data";

const Index = () => {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  /** Handle raw data from CSV upload */
  const handleDataLoaded = useCallback((data: Record<string, unknown>[]) => {
    const result = runAnalysis(data);
    setAnalysis(result);
  }, []);

  /** Load the built-in sample dataset */
  const handleLoadSample = useCallback(() => {
    const data = generateSampleData();
    const result = runAnalysis(data);
    setAnalysis(result);
  }, []);

  /** Reset back to upload screen */
  const handleReset = useCallback(() => {
    setAnalysis(null);
  }, []);

  if (!analysis) {
    return <DataUploader onDataLoaded={handleDataLoaded} onLoadSample={handleLoadSample} />;
  }

  return <AnalyticsDashboard analysis={analysis} onReset={handleReset} />;
};

export default Index;
