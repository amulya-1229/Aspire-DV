/**
 * AnalyticsDashboard - Main dashboard page combining KPI cards, charts, control panel, and chatbot.
 * This is the visualization-first primary view of the application.
 */
import { useState, useCallback, useMemo } from "react";
import { BarChart3, Table2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { KPICard } from "@/components/KPICard";
import { ChartRenderer } from "@/components/ChartRenderer";
import { ControlPanel } from "@/components/ControlPanel";
import { ChatPanel } from "@/components/ChatPanel";
import { AnalysisResult, ChartType } from "@/lib/analytics-engine";

interface AnalyticsDashboardProps {
  analysis: AnalysisResult;
  onReset: () => void;
}

export function AnalyticsDashboard({ analysis, onReset }: AnalyticsDashboardProps) {
  const { schema, kpis } = analysis;

  // State: which KPIs are enabled/visible
  const [enabledKpis, setEnabledKpis] = useState<Set<string>>(
    () => new Set(kpis.map(k => k.id))
  );

  // State: chart type overrides per KPI
  const [chartOverrides, setChartOverrides] = useState<Map<string, ChartType>>(new Map());

  // State: selected/highlighted KPI
  const [selectedKpi, setSelectedKpi] = useState<string | null>(null);

  // State: chatbot
  const [chatOpen, setChatOpen] = useState(false);

  // Visible KPIs based on enabled set
  const visibleKpis = useMemo(
    () => kpis.filter(k => enabledKpis.has(k.id)),
    [kpis, enabledKpis]
  );

  // KPI cards (top-level summary KPIs: totals, averages, trends)
  const summaryKpis = useMemo(
    () => visibleKpis.filter(k => ["total", "average", "trend"].includes(k.category)),
    [visibleKpis]
  );

  // Chart KPIs (all visible KPIs)
  const chartKpis = useMemo(
    () => visibleKpis,
    [visibleKpis]
  );

  const handleToggleKpi = useCallback((id: string) => {
    setEnabledKpis(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const handleChangeChart = useCallback((id: string, chart: ChartType) => {
    setChartOverrides(prev => new Map(prev).set(id, chart));
  }, []);

  const handleReset = useCallback(() => {
    setEnabledKpis(new Set(kpis.map(k => k.id)));
    setChartOverrides(new Map());
    setSelectedKpi(null);
  }, [kpis]);


  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 border-b border-border bg-card px-6 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <BarChart3 className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-semibold text-foreground">Analytics Dashboard</h1>
            <span className="text-xs bg-secondary px-2 py-0.5 rounded-full text-muted-foreground">
              {schema.rowCount} rows · {schema.columns.length} cols
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={onReset} className="gap-2">
            <Upload className="h-3.5 w-3.5" /> New Dataset
          </Button>
        </header>

        {/* Dashboard Content */}
        <ScrollArea className="flex-1">
          <div className="p-6 space-y-6">
            {/* KPI Summary Cards */}
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Key Performance Indicators</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {summaryKpis.slice(0, 10).map(kpi => (
                  <KPICard
                    key={kpi.id}
                    kpi={kpi}
                    isActive={selectedKpi === kpi.id}
                    onClick={() => setSelectedKpi(selectedKpi === kpi.id ? null : kpi.id)}
                  />
                ))}
              </div>
            </section>

            {/* Charts & Graphs - Primary View */}
            <Tabs defaultValue="charts">
              <TabsList>
                <TabsTrigger value="charts" className="gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5" /> Charts & Graphs
                </TabsTrigger>
                <TabsTrigger value="analysis" className="gap-1.5">
                  <Table2 className="h-3.5 w-3.5" /> Analysis Summary
                </TabsTrigger>
              </TabsList>

              <TabsContent value="charts" className="mt-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {chartKpis.map(kpi => (
                    <ChartRenderer
                      key={kpi.id}
                      data={kpi.chartData as Record<string, unknown>[]}
                      chartType={chartOverrides.get(kpi.id) || kpi.recommendedChart}
                      title={kpi.name}
                      height={280}
                    />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="analysis" className="mt-4">
                <div className="chart-container">
                  <h3 className="text-sm font-semibold mb-4 text-foreground">Dataset Analysis Summary</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="p-3 bg-secondary rounded-lg">
                      <p className="text-xs text-muted-foreground">Total Records</p>
                      <p className="text-xl font-bold text-foreground">{schema.rowCount}</p>
                    </div>
                    <div className="p-3 bg-secondary rounded-lg">
                      <p className="text-xs text-muted-foreground">Columns</p>
                      <p className="text-xl font-bold text-foreground">{schema.columns.length}</p>
                    </div>
                    <div className="p-3 bg-secondary rounded-lg">
                      <p className="text-xs text-muted-foreground">KPIs Discovered</p>
                      <p className="text-xl font-bold text-foreground">{kpis.length}</p>
                    </div>
                  </div>
                  {/* Column details */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left p-2 text-muted-foreground font-medium">Column</th>
                          <th className="text-left p-2 text-muted-foreground font-medium">Type</th>
                          <th className="text-left p-2 text-muted-foreground font-medium">Unique</th>
                          <th className="text-left p-2 text-muted-foreground font-medium">Missing</th>
                          <th className="text-left p-2 text-muted-foreground font-medium">Min</th>
                          <th className="text-left p-2 text-muted-foreground font-medium">Max</th>
                          <th className="text-left p-2 text-muted-foreground font-medium">Mean</th>
                        </tr>
                      </thead>
                      <tbody>
                        {schema.columns.map(col => (
                          <tr key={col.name} className="border-b border-border/50">
                            <td className="p-2 font-medium text-foreground">{col.name}</td>
                            <td className="p-2">
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                col.type === "numerical" ? "bg-primary/10 text-primary" :
                                col.type === "temporal" ? "bg-warning/10 text-warning" :
                                "bg-accent/10 text-accent"
                              }`}>{col.type}</span>
                            </td>
                            <td className="p-2 text-muted-foreground">{col.unique}</td>
                            <td className="p-2 text-muted-foreground">{col.missing}</td>
                            <td className="p-2 text-muted-foreground">{col.min?.toFixed(1) ?? "—"}</td>
                            <td className="p-2 text-muted-foreground">{col.max?.toFixed(1) ?? "—"}</td>
                            <td className="p-2 text-muted-foreground">{col.mean?.toFixed(1) ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>
      </div>

      {/* Right Control Panel */}
      <ControlPanel
        kpis={kpis}
        enabledKpis={enabledKpis}
        chartOverrides={chartOverrides}
        onToggleKpi={handleToggleKpi}
        onChangeChart={handleChangeChart}
        onReset={handleReset}
        selectedKpi={selectedKpi}
        onSelectKpi={(id) => setSelectedKpi(selectedKpi === id ? null : id)}
      />

      {/* AI Chatbot */}
      <ChatPanel
        schema={schema}
        kpis={kpis}
        isOpen={chatOpen}
        onToggle={() => setChatOpen(!chatOpen)}
      />
    </div>
  );
}
