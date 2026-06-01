/**
 * Analytics Engine - Client-side ML pipeline for KPI discovery and chart recommendation.
 * Replaces manual BI transformations with automated data profiling, KPI detection, and visualization mapping.
 */

// ---- Types ----

export type ColumnType = "numerical" | "categorical" | "temporal";

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  missing: number;
  unique: number;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  sum?: number;
  categories?: string[];
}

export interface DatasetSchema {
  rowCount: number;
  columns: ColumnProfile[];
  numericalColumns: string[];
  categoricalColumns: string[];
  temporalColumns: string[];
}

export type ChartType = "bar" | "line" | "pie" | "donut" | "area" | "scatter" | "histogram" | "bubble";

export interface KPI {
  id: string;
  name: string;
  value: number | string;
  formula: string;
  importance: number; // 0-1
  meaning: string;
  trend?: "up" | "down" | "stable";
  changePercent?: number;
  recommendedChart: ChartType;
  chartData: Record<string, unknown>[];
  category: "total" | "average" | "ratio" | "trend" | "distribution" | "comparison";
}

export interface AnalysisResult {
  schema: DatasetSchema;
  kpis: KPI[];
  rawData: Record<string, unknown>[];
}

// ---- Data Profiling ----

/** Detect if a value looks like a date */
function isDateLike(val: string): boolean {
  if (!val || val.length < 4) return false;
  const d = new Date(val);
  return !isNaN(d.getTime()) && val.match(/[\-\/]/) !== null;
}

/** Profile a single column from the dataset */
function profileColumn(data: Record<string, unknown>[], colName: string): ColumnProfile {
  const values = data.map(r => r[colName]);
  const nonNull = values.filter(v => v !== null && v !== undefined && v !== "");
  const missing = values.length - nonNull.length;
  const unique = new Set(nonNull.map(String)).size;

  // Check temporal first
  const strVals = nonNull.map(String);
  if (strVals.length > 0 && strVals.slice(0, 5).every(v => isDateLike(v))) {
    return { name: colName, type: "temporal", missing, unique };
  }

  // Check numerical
  const numVals = nonNull.map(Number).filter(n => !isNaN(n));
  if (numVals.length > nonNull.length * 0.8 && numVals.length > 0) {
    const sorted = [...numVals].sort((a, b) => a - b);
    const sum = numVals.reduce((a, b) => a + b, 0);
    const mean = sum / numVals.length;
    const median = sorted[Math.floor(sorted.length / 2)];
    const variance = numVals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / numVals.length;
    return {
      name: colName, type: "numerical", missing, unique,
      min: sorted[0], max: sorted[sorted.length - 1],
      mean, median, stdDev: Math.sqrt(variance), sum,
    };
  }

  // Categorical
  const categories = [...new Set(strVals)].slice(0, 50);
  return { name: colName, type: "categorical", missing, unique, categories };
}

/** Profile the entire dataset */
export function profileDataset(data: Record<string, unknown>[]): DatasetSchema {
  if (!data.length) return { rowCount: 0, columns: [], numericalColumns: [], categoricalColumns: [], temporalColumns: [] };
  const colNames = Object.keys(data[0]);
  const columns = colNames.map(c => profileColumn(data, c));
  return {
    rowCount: data.length,
    columns,
    numericalColumns: columns.filter(c => c.type === "numerical").map(c => c.name),
    categoricalColumns: columns.filter(c => c.type === "categorical").map(c => c.name),
    temporalColumns: columns.filter(c => c.type === "temporal").map(c => c.name),
  };
}

// ---- KPI Discovery ----

let kpiCounter = 0;
function makeId() { return `kpi_${++kpiCounter}`; }

function formatNum(n: number): string {
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toFixed(2);
}

/** Recommend the best chart type based on KPI category and data characteristics */
function recommendChart(category: KPI["category"], hasTime: boolean, cardinality: number): ChartType {
  if (category === "trend" && hasTime) return "line";
  if (category === "distribution") return "histogram";
  if (category === "ratio" || (category === "comparison" && cardinality <= 6)) return "pie";
  if (category === "comparison") return "bar";
  if (category === "total") return "bar";
  if (category === "average") return "bar";
  return "bar";
}

/** Discover KPIs from the profiled dataset */
export function discoverKPIs(data: Record<string, unknown>[], schema: DatasetSchema): KPI[] {
  kpiCounter = 0;
  const kpis: KPI[] = [];
  const hasTime = schema.temporalColumns.length > 0;
  const timeCol = schema.temporalColumns[0];

  // For each numerical column, generate KPIs
  for (const col of schema.columns.filter(c => c.type === "numerical")) {
    // 1. Total KPI
    kpis.push({
      id: makeId(), name: `Total ${col.name}`, value: formatNum(col.sum!),
      formula: `SUM(${col.name})`, importance: 0.9, meaning: `Total sum of all ${col.name} values`,
      recommendedChart: "bar", category: "total",
      chartData: buildCategoryChart(data, schema, col.name, "sum"),
    });

    // 2. Average KPI
    kpis.push({
      id: makeId(), name: `Avg ${col.name}`, value: formatNum(col.mean!),
      formula: `AVG(${col.name})`, importance: 0.8, meaning: `Average value of ${col.name}`,
      recommendedChart: "bar", category: "average",
      chartData: buildCategoryChart(data, schema, col.name, "avg"),
    });

    // 3. Trend KPI (if temporal column exists)
    if (hasTime) {
      const trendData = buildTrendData(data, timeCol, col.name);
      if (trendData.length >= 2) {
        const first = trendData[0].value as number;
        const last = trendData[trendData.length - 1].value as number;
        const change = first !== 0 ? ((last - first) / Math.abs(first)) * 100 : 0;
        kpis.push({
          id: makeId(), name: `${col.name} Trend`, value: formatNum(last),
          formula: `TREND(${col.name})`, importance: 0.85, category: "trend",
          meaning: `Trend of ${col.name} over time. ${change > 0 ? "Growing" : "Declining"} by ${Math.abs(change).toFixed(1)}%`,
          trend: change > 1 ? "up" : change < -1 ? "down" : "stable",
          changePercent: parseFloat(change.toFixed(1)),
          recommendedChart: "line", chartData: trendData,
        });
      }
    }

    // 4. Distribution KPI
    kpis.push({
      id: makeId(), name: `${col.name} Distribution`, value: `σ=${formatNum(col.stdDev!)}`,
      formula: `DISTRIBUTION(${col.name})`, importance: 0.6, category: "distribution",
      meaning: `Shows how ${col.name} values are distributed. StdDev: ${formatNum(col.stdDev!)}`,
      recommendedChart: "histogram", chartData: buildHistogramData(data, col.name),
    });
  }

  // Category-based comparison KPIs
  for (const catCol of schema.columns.filter(c => c.type === "categorical" && c.unique <= 20)) {
    for (const numCol of schema.numericalColumns.slice(0, 3)) {
      kpis.push({
        id: makeId(), name: `${numCol} by ${catCol.name}`,
        value: `${catCol.unique} groups`, formula: `GROUP_BY(${catCol.name}, SUM(${numCol}))`,
        importance: 0.75, category: "comparison",
        meaning: `Comparison of ${numCol} across different ${catCol.name} categories`,
        recommendedChart: catCol.unique <= 6 ? "pie" : "bar",
        chartData: buildCategoryChart(data, schema, numCol, "sum", catCol.name),
      });
    }
  }

  // Update recommended charts using the recommendation engine
  for (const kpi of kpis) {
    kpi.recommendedChart = recommendChart(kpi.category, hasTime, kpi.chartData.length);
  }

  // Sort by importance
  kpis.sort((a, b) => b.importance - a.importance);
  return kpis;
}

// ---- Chart Data Builders ----

function buildTrendData(data: Record<string, unknown>[], timeCol: string, valCol: string) {
  const grouped = new Map<string, number[]>();
  for (const row of data) {
    const t = String(row[timeCol] ?? "").slice(0, 7); // group by month
    const v = Number(row[valCol]);
    if (t && !isNaN(v)) {
      if (!grouped.has(t)) grouped.set(t, []);
      grouped.get(t)!.push(v);
    }
  }
  return [...grouped.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, vals]) => ({ name: period, value: vals.reduce((a, b) => a + b, 0) }));
}

function buildCategoryChart(
  data: Record<string, unknown>[], schema: DatasetSchema,
  numCol: string, agg: "sum" | "avg", catCol?: string
) {
  const groupCol = catCol || schema.categoricalColumns[0];
  if (!groupCol) {
    // No category column — use quartile buckets
    const vals = data.map(r => Number(r[numCol])).filter(n => !isNaN(n)).sort((a, b) => a - b);
    const q = [0, 0.25, 0.5, 0.75, 1].map(p => vals[Math.floor(p * (vals.length - 1))]);
    return [
      { name: "Q1", value: q[1] }, { name: "Q2 (Median)", value: q[2] },
      { name: "Q3", value: q[3] }, { name: "Max", value: q[4] },
    ];
  }
  const grouped = new Map<string, number[]>();
  for (const row of data) {
    const cat = String(row[groupCol] ?? "Other");
    const v = Number(row[numCol]);
    if (!isNaN(v)) {
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat)!.push(v);
    }
  }
  return [...grouped.entries()]
    .map(([name, vals]) => ({
      name,
      value: agg === "sum" ? vals.reduce((a, b) => a + b, 0) : vals.reduce((a, b) => a + b, 0) / vals.length,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15);
}

function buildHistogramData(data: Record<string, unknown>[], col: string) {
  const vals = data.map(r => Number(r[col])).filter(n => !isNaN(n));
  if (!vals.length) return [];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const bucketCount = Math.min(10, Math.ceil(Math.sqrt(vals.length)));
  const bucketSize = (max - min) / bucketCount || 1;
  const buckets = Array.from({ length: bucketCount }, (_, i) => ({
    name: `${formatNum(min + i * bucketSize)}-${formatNum(min + (i + 1) * bucketSize)}`,
    value: 0,
  }));
  for (const v of vals) {
    const idx = Math.min(Math.floor((v - min) / bucketSize), bucketCount - 1);
    buckets[idx].value++;
  }
  return buckets;
}

// ---- CSV Parsing ----

/**
 * Splits a single CSV line respecting quoted fields that may contain commas.
 * Handles both "value" and bare value formats.
 */
function splitCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parse CSV text into an array of objects.
 * Handles quoted fields, BOM characters, and \r\n line endings.
 */
export function parseCSV(text: string): Record<string, string>[] {
  // Strip BOM if present
  const cleaned = text.replace(/^\uFEFF/, "").trim();
  // Normalize line endings
  const lines = cleaned.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = splitCSVLine(lines[0]);
  return lines.slice(1).map(line => {
    const vals = splitCSVLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = vals[i] ?? ""; });
    return row;
  });
}

// ---- Full Analysis Pipeline ----

export function runAnalysis(data: Record<string, unknown>[]): AnalysisResult {
  const schema = profileDataset(data);
  const kpis = discoverKPIs(data, schema);
  return { schema, kpis, rawData: data };
}
