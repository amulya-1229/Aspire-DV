/**
 * DataUploader - CSV upload component with robust error handling.
 * Validates file format, size, content, and provides clear user feedback.
 */
import { Upload, Database, FileSpreadsheet, AlertCircle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";
import { parseCSV } from "@/lib/analytics-engine";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface DataUploaderProps {
  onDataLoaded: (data: Record<string, unknown>[]) => void;
  onLoadSample: () => void;
}

/** Configurable max file size in bytes (default 10MB) */
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB — change this value to adjust the limit

export function DataUploader({ onDataLoaded, onLoadSample }: DataUploaderProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Validate and process the uploaded file */
  const processFile = (file: File) => {
    setError(null);

    // Validate file extension
    if (!file.name.toLowerCase().endsWith(".csv")) {
      const msg = "Invalid file format. Please upload a .csv file.";
      setError(msg);
      toast({ title: "Invalid Format", description: msg, variant: "destructive" });
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      const msg = "File too large. Maximum size is 10MB.";
      setError(msg);
      toast({ title: "File Too Large", description: msg, variant: "destructive" });
      return;
    }

    // Validate non-empty
    if (file.size === 0) {
      const msg = "The file is empty. Please upload a CSV with data.";
      setError(msg);
      toast({ title: "Empty File", description: msg, variant: "destructive" });
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      const msg = "Failed to read the file. Please try again.";
      setError(msg);
      toast({ title: "Read Error", description: msg, variant: "destructive" });
    };
    reader.onload = (ev) => {
      try {
        const text = ev.target?.result as string;
        if (!text.trim()) {
          const msg = "The file is empty. Please upload a CSV with data.";
          setError(msg);
          toast({ title: "Empty File", description: msg, variant: "destructive" });
          return;
        }
        const data = parseCSV(text);
        if (!data.length) {
          const msg = "No data rows found. Ensure the CSV has headers and at least one data row.";
          setError(msg);
          toast({ title: "No Data", description: msg, variant: "destructive" });
          return;
        }
        toast({ title: "Upload Successful", description: `Loaded ${data.length} records with ${Object.keys(data[0]).length} columns.` });
        onDataLoaded(data);
      } catch (e) {
        const msg = "Failed to parse CSV. Check the file format and try again.";
        setError(msg);
        toast({ title: "Parse Error", description: msg, variant: "destructive" });
      }
    };
    reader.readAsText(file);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    // Reset input so the same file can be re-uploaded
    if (fileRef.current) fileRef.current.value = "";
  };

  /** Handle drag-and-drop */
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top bar with user info */}
      <header className="h-12 border-b border-border bg-card px-4 flex items-center justify-between flex-shrink-0">
        <span className="text-sm text-muted-foreground">Signed in as <strong className="text-foreground">{user?.email}</strong></span>
        <Button variant="ghost" size="sm" onClick={signOut} className="gap-1.5 text-muted-foreground">
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </Button>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-lg w-full text-center animate-fade-in">
          <div className="mb-8">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <FileSpreadsheet className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Analytics Dashboard</h1>
            <p className="text-muted-foreground">
              Upload your CSV dataset to generate AI-powered KPI dashboards with interactive visualizations.
            </p>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-2 text-left animate-fade-in">
              <AlertCircle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            {/* Drag and drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 transition-colors cursor-pointer ${
                dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
              }`}
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                <span className="text-primary font-medium">Click to upload</span> or drag & drop
              </p>
              <p className="text-xs text-muted-foreground mt-1">CSV files up to {MAX_FILE_SIZE / (1024 * 1024)}MB (.csv, .CSV)</p>
            </div>

            <input type="file" accept=".csv,.CSV,text/csv,application/vnd.ms-excel" ref={fileRef} onChange={handleFile} className="hidden" />

            <div className="flex items-center gap-3">
              <div className="flex-1 border-t border-border" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="flex-1 border-t border-border" />
            </div>

            <Button size="lg" variant="outline" className="w-full gap-2" onClick={onLoadSample}>
              <Database className="h-5 w-5" /> Load Sample Sales Data
            </Button>
          </div>

          <p className="text-xs text-muted-foreground mt-6">
            The engine will automatically profile your data, discover KPIs, and recommend optimal visualizations.
          </p>
        </div>
      </div>
    </div>
  );
}
