"use client";

import { useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { formatCountBn } from "@/components/admin/stat-card";
import { messages } from "@/lib/messages";
import type {
  DashboardChartPoint,
  DashboardStatusPoint,
  DashboardQuestionStatus,
} from "@/server/services/dashboard-service";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<DashboardQuestionStatus, string> = {
  draft: "var(--text-muted)",
  in_review: "var(--warning)",
  published: "var(--success)",
  rejected: "var(--danger)",
  unpublished: "var(--primary)",
};

function ChartPanel({
  title,
  period,
  className,
  children,
}: {
  title: string;
  period?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("gap-0 overflow-hidden py-0", className)}>
      <header className="flex min-h-12 items-center justify-between gap-3 border-b border-border px-3 py-2">
        <h2 className="text-small font-semibold text-text">{title}</h2>
        {period ? (
          <span className="shrink-0 rounded-full bg-surface px-2 py-1 text-caption text-text-muted">
            {period}
          </span>
        ) : null}
      </header>
      <CardContent className="px-3 py-3">{children}</CardContent>
    </Card>
  );
}

function ChartNoData({ value }: { value: number }) {
  return value === 0 ? (
    <p className="mt-1 text-center text-small text-text-muted">
      {messages.adminDashboard.chartNoData}
    </p>
  ) : null;
}

const tooltipStyle = {
  backgroundColor: "var(--bg)",
  border: "1px solid var(--border)",
  borderRadius: "8px",
  color: "var(--text)",
  fontSize: "0.875rem",
};

export function MonthlyQuestionsChart({
  points,
  className,
}: {
  points: DashboardChartPoint[];
  className?: string;
}) {
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const data = points.map((point) => ({ name: point.label, value: point.value }));
  const reduceMotion = useReducedMotion();

  return (
    <ChartPanel
      title={messages.adminDashboard.questionTrend}
      period={messages.adminDashboard.lastSixMonths}
      className={className}
    >
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: "var(--text-muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "var(--text-muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              cursor={{ fill: "var(--surface-2)" }}
              formatter={(value: number | string) => formatCountBn(Number(value))}
            />
            <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} animationDuration={400} isAnimationActive={!reduceMotion} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartNoData value={total} />
    </ChartPanel>
  );
}

export function DownloadsTrendChart({
  points,
  className,
}: {
  points: DashboardChartPoint[];
  className?: string;
}) {
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const data = points.map((point) => ({ name: point.label, value: point.value }));
  const reduceMotion = useReducedMotion();

  return (
    <ChartPanel
      title={messages.adminDashboard.downloadTrend}
      period={messages.adminDashboard.lastSevenDays}
      className={className}
    >
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: "var(--text-muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "var(--text-muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value: number | string) => formatCountBn(Number(value))}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="var(--primary)"
              strokeWidth={3}
              dot={{ r: 3.5, fill: "var(--primary)" }}
              activeDot={{ r: 5 }}
              animationDuration={400}
              isAnimationActive={!reduceMotion}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <ChartNoData value={total} />
    </ChartPanel>
  );
}

export function QuestionStatusChart({
  points,
  className,
}: {
  points: DashboardStatusPoint[];
  className?: string;
}) {
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const data = points.map((point) => ({
    name: point.label,
    value: point.value,
    status: point.status,
  }));
  const reduceMotion = useReducedMotion();

  return (
    <ChartPanel title={messages.adminDashboard.questionStatusChart} className={className}>
      <div className="flex items-center justify-center gap-3">
        <div className="relative h-32 w-32 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={34}
                outerRadius={46}
                paddingAngle={2}
                stroke="var(--bg)"
                animationDuration={400}
                isAnimationActive={!reduceMotion}
              >
                {data.map((entry) => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: number | string) => formatCountBn(Number(value))}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-h3 font-bold tabular-nums text-text">{formatCountBn(total)}</span>
            <span className="text-caption text-text-muted">{messages.adminDashboard.totalLabel}</span>
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-1">
          {points.map((point) => (
            <li
              key={point.status}
              className="flex min-h-6 items-center justify-between gap-2 text-small"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[point.status] }}
                />
                <span className="truncate text-text-muted">{point.label}</span>
              </span>
              <span className="shrink-0 font-medium tabular-nums text-text">
                {formatCountBn(point.value)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {total === 0 ? (
        <p className="mt-2 text-center text-caption text-text-muted">
          {messages.adminDashboard.chartNoData}
        </p>
      ) : null}
    </ChartPanel>
  );
}