/**
 * ChartRenderer - Renders the appropriate chart type for a given KPI using Recharts.
 * Supports: bar, line, pie, donut, area, scatter, histogram, bubble.
 */
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";
import { ChartType } from "@/lib/analytics-engine";

// Chart color palette from design tokens
const COLORS = [
  "hsl(217, 91%, 60%)", "hsl(160, 84%, 39%)", "hsl(262, 83%, 58%)",
  "hsl(38, 92%, 50%)", "hsl(0, 84%, 60%)", "hsl(190, 90%, 50%)",
  "hsl(330, 81%, 60%)", "hsl(45, 93%, 47%)",
];

interface ChartRendererProps {
  data: Record<string, unknown>[];
  chartType: ChartType;
  title: string;
  height?: number;
}

export function ChartRenderer({ data, chartType, title, height = 300 }: ChartRendererProps) {
  if (!data || !data.length) {
    return (
      <div className="chart-container flex items-center justify-center" style={{ height }}>
        <p className="text-muted-foreground">No data available</p>
      </div>
    );
  }

  const renderChart = () => {
    switch (chartType) {
      case "bar":
      case "histogram":
        return (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(220, 13%, 91%)" }} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        );

      case "line":
        return (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 8 }} />
            <Line type="monotone" dataKey="value" stroke={COLORS[0]} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
          </LineChart>
        );

      case "pie":
      case "donut":
        return (
          <PieChart>
            <Pie
              data={data} dataKey="value" nameKey="name" cx="50%" cy="50%"
              innerRadius={chartType === "donut" ? 60 : 0}
              outerRadius={100} paddingAngle={2} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        );

      case "area":
        return (
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 8 }} />
            <Area type="monotone" dataKey="value" stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.2} />
          </AreaChart>
        );

      case "scatter":
      case "bubble":
        return (
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" />
            <XAxis type="number" dataKey="value" name="Value" tick={{ fontSize: 11 }} />
            <YAxis type="number" dataKey="value" name="Value" tick={{ fontSize: 11 }} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} />
            <Scatter data={data} fill={COLORS[0]}>
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Scatter>
          </ScatterChart>
        );

      default:
        return null;
    }
  };

  return (
    <div className="chart-container animate-fade-in">
      <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={height}>
        {renderChart()!}
      </ResponsiveContainer>
    </div>
  );
}
