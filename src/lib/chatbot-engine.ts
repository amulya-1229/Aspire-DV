/**
 * AI Chatbot Engine - Simulates an AI assistant for visualization interaction.
 * Parses user intent and generates contextual responses about KPIs and charts.
 */

import { KPI, ChartType, DatasetSchema } from "./analytics-engine";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  actions?: ChatAction[];
}

export interface ChatAction {
  type: "change_chart" | "highlight_kpi" | "filter" | "explain";
  label: string;
  payload: Record<string, unknown>;
}

let msgCounter = 0;
function makeMsg(role: ChatMessage["role"], content: string, actions?: ChatAction[]): ChatMessage {
  return { id: `msg_${++msgCounter}`, role, content, timestamp: new Date(), actions };
}

/** Generate a welcome message based on the dataset */
export function getWelcomeMessage(schema: DatasetSchema, kpis: KPI[]): ChatMessage {
  const topKpis = kpis.slice(0, 3).map(k => k.name).join(", ");
  return makeMsg("assistant",
    `Welcome! I've analyzed your dataset with **${schema.rowCount} records** across **${schema.columns.length} columns**. ` +
    `I discovered **${kpis.length} KPIs** including: ${topKpis}. ` +
    `\n\nYou can ask me to:\n- Explain any KPI\n- Change chart types\n- Compare categories\n- Show trends\n\nWhat would you like to explore?`
  );
}

/** Process user message and generate a response */
export function processMessage(
  input: string,
  kpis: KPI[],
  schema: DatasetSchema
): ChatMessage {
  const lower = input.toLowerCase();

  // Intent: explain a KPI
  const matchedKpi = kpis.find(k => lower.includes(k.name.toLowerCase()));
  if (matchedKpi || lower.includes("explain") || lower.includes("what is") || lower.includes("what does")) {
    const kpi = matchedKpi || kpis[0];
    return makeMsg("assistant",
      `**${kpi.name}**\n\n` +
      `📊 **Value:** ${kpi.value}\n` +
      `📐 **Formula:** ${kpi.formula}\n` +
      `💡 **Meaning:** ${kpi.meaning}\n` +
      `📈 **Recommended Chart:** ${kpi.recommendedChart}\n\n` +
      `Would you like me to change the visualization or compare this with another KPI?`,
      [{ type: "highlight_kpi", label: `Show ${kpi.name}`, payload: { kpiId: kpi.id } }]
    );
  }

  // Intent: change chart type
  const chartTypes: ChartType[] = ["bar", "line", "pie", "donut", "area", "scatter", "histogram", "bubble"];
  const requestedChart = chartTypes.find(c => lower.includes(c));
  if (requestedChart || lower.includes("change") || lower.includes("switch")) {
    const chart = requestedChart || "bar";
    return makeMsg("assistant",
      `I can switch the visualization to a **${chart} chart**. ` +
      `This chart type works best for ${getChartDescription(chart)}. ` +
      `You can also use the control panel on the right to change chart types for specific KPIs.`,
      [{ type: "change_chart", label: `Switch to ${chart}`, payload: { chartType: chart } }]
    );
  }

  // Intent: show trends
  if (lower.includes("trend") || lower.includes("over time") || lower.includes("growth")) {
    const trendKpis = kpis.filter(k => k.category === "trend");
    if (trendKpis.length) {
      const summaries = trendKpis.slice(0, 3).map(k =>
        `- **${k.name}**: ${k.trend === "up" ? "📈" : k.trend === "down" ? "📉" : "➡️"} ${k.changePercent}% change`
      ).join("\n");
      return makeMsg("assistant", `Here are the key trends I found:\n\n${summaries}\n\nWould you like a detailed breakdown of any of these?`);
    }
    return makeMsg("assistant", "I don't see temporal data in this dataset. Trends require a date/time column. Try uploading a dataset with date information.");
  }

  // Intent: compare
  if (lower.includes("compare") || lower.includes("vs") || lower.includes("versus")) {
    const compKpis = kpis.filter(k => k.category === "comparison");
    if (compKpis.length) {
      return makeMsg("assistant",
        `I found **${compKpis.length} comparison KPIs**. The top one is **${compKpis[0].name}**. ` +
        `This shows how values differ across categories. Would you like to see it as a bar chart or pie chart?`,
        [
          { type: "change_chart", label: "Bar chart", payload: { chartType: "bar", kpiId: compKpis[0].id } },
          { type: "change_chart", label: "Pie chart", payload: { chartType: "pie", kpiId: compKpis[0].id } },
        ]
      );
    }
  }

  // Intent: summary
  if (lower.includes("summary") || lower.includes("overview") || lower.includes("dashboard")) {
    return makeMsg("assistant",
      `Here's your dashboard overview:\n\n` +
      `📊 **Dataset:** ${schema.rowCount} rows, ${schema.columns.length} columns\n` +
      `🔢 **Numerical fields:** ${schema.numericalColumns.join(", ")}\n` +
      `📁 **Categories:** ${schema.categoricalColumns.join(", ")}\n` +
      `📅 **Time columns:** ${schema.temporalColumns.join(", ") || "None"}\n\n` +
      `Top KPIs by importance:\n` +
      kpis.slice(0, 5).map((k, i) => `${i + 1}. ${k.name} (${k.value})`).join("\n")
    );
  }

  // Default response
  return makeMsg("assistant",
    `I can help you explore your data! Try asking:\n\n` +
    `- "Explain the Revenue KPI"\n` +
    `- "Show me trends over time"\n` +
    `- "Compare categories"\n` +
    `- "Switch to a pie chart"\n` +
    `- "Give me a dashboard summary"\n\n` +
    `What would you like to know?`
  );
}

function getChartDescription(chart: ChartType): string {
  const descriptions: Record<ChartType, string> = {
    bar: "comparing values across categories",
    line: "showing trends over time",
    pie: "displaying proportions of a whole",
    donut: "showing proportions with a modern look",
    area: "visualizing cumulative trends",
    scatter: "finding correlations between variables",
    histogram: "showing value distributions",
    bubble: "comparing three dimensions of data",
  };
  return descriptions[chart];
}
