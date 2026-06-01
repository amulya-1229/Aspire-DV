/**
 * KPI Card component - Displays a single KPI with value, trend, and visual indicator.
 */
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { KPI } from "@/lib/analytics-engine";

interface KPICardProps {
  kpi: KPI;
  onClick?: () => void;
  isActive?: boolean;
}

export function KPICard({ kpi, onClick, isActive }: KPICardProps) {
  const trendIcon = kpi.trend === "up" 
    ? <TrendingUp className="h-4 w-4 text-kpi-positive" />
    : kpi.trend === "down" 
    ? <TrendingDown className="h-4 w-4 text-kpi-negative" />
    : <Minus className="h-4 w-4 text-kpi-neutral" />;

  return (
    <button
      onClick={onClick}
      className={`chart-container text-left w-full transition-all hover:shadow-md cursor-pointer animate-fade-in ${
        isActive ? "ring-2 ring-primary kpi-glow" : ""
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <p className="text-sm font-medium text-muted-foreground truncate">{kpi.name}</p>
        {kpi.trend && trendIcon}
      </div>
      <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
      {kpi.changePercent !== undefined && (
        <p className={`text-xs mt-1 font-medium ${
          kpi.changePercent > 0 ? "text-kpi-positive" : kpi.changePercent < 0 ? "text-kpi-negative" : "text-kpi-neutral"
        }`}>
          {kpi.changePercent > 0 ? "+" : ""}{kpi.changePercent}%
        </p>
      )}
      <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{kpi.meaning}</p>
    </button>
  );
}
