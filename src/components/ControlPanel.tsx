/**
 * ControlPanel - Side panel for adjusting KPIs, chart types, and visualization preferences.
 */
import { ChartType, KPI } from "@/lib/analytics-engine";
import { BarChart3, LineChart as LineChartIcon, PieChart as PieChartIcon, Activity, Circle, ScatterChart as ScatterIcon, LayoutGrid, Waves, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";

const CHART_OPTIONS: { type: ChartType; icon: React.ReactNode; label: string }[] = [
  { type: "bar", icon: <BarChart3 className="h-4 w-4" />, label: "Bar" },
  { type: "line", icon: <LineChartIcon className="h-4 w-4" />, label: "Line" },
  { type: "pie", icon: <PieChartIcon className="h-4 w-4" />, label: "Pie" },
  { type: "donut", icon: <Circle className="h-4 w-4" />, label: "Donut" },
  { type: "area", icon: <Waves className="h-4 w-4" />, label: "Area" },
  { type: "scatter", icon: <ScatterIcon className="h-4 w-4" />, label: "Scatter" },
  { type: "histogram", icon: <LayoutGrid className="h-4 w-4" />, label: "Histogram" },
  { type: "bubble", icon: <Activity className="h-4 w-4" />, label: "Bubble" },
];

interface ControlPanelProps {
  kpis: KPI[];
  enabledKpis: Set<string>;
  chartOverrides: Map<string, ChartType>;
  onToggleKpi: (id: string) => void;
  onChangeChart: (id: string, chart: ChartType) => void;
  onReset: () => void;
  selectedKpi: string | null;
  onSelectKpi: (id: string) => void;
}

export function ControlPanel({
  kpis, enabledKpis, chartOverrides, onToggleKpi, onChangeChart, onReset, selectedKpi, onSelectKpi,
}: ControlPanelProps) {
  return (
    <div className="w-72 bg-card border-l border-border flex flex-col h-full">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Control Panel</h2>
        <Button variant="ghost" size="sm" onClick={onReset} className="text-xs">
          <RotateCcw className="h-3 w-3 mr-1" /> Reset
        </Button>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {kpis.map(kpi => {
            const isEnabled = enabledKpis.has(kpi.id);
            const currentChart = chartOverrides.get(kpi.id) || kpi.recommendedChart;
            return (
              <div
                key={kpi.id}
                className={`p-3 rounded-lg border transition-all cursor-pointer ${
                  selectedKpi === kpi.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                }`}
                onClick={() => onSelectKpi(kpi.id)}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-foreground truncate flex-1">{kpi.name}</span>
                  <Switch checked={isEnabled} onCheckedChange={() => onToggleKpi(kpi.id)} />
                </div>
                {isEnabled && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {CHART_OPTIONS.map(opt => (
                      <button
                        key={opt.type}
                        onClick={(e) => { e.stopPropagation(); onChangeChart(kpi.id, opt.type); }}
                        className={`p-1.5 rounded text-xs flex items-center gap-1 transition-colors ${
                          currentChart === opt.type
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                        }`}
                        title={opt.label}
                      >
                        {opt.icon}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
