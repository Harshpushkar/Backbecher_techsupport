"use client";

import { useMemo, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin, {
  DateClickArg,
} from "@fullcalendar/interaction";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type AttendanceDay = {
  date: string;
  classesScheduled: number;
  classesAttended: number;
};

type RiskLevel = "safe" | "risk" | "critical";

type Summary = {
  currentAttendance: number;
  requiredAttendance: number;
  totalClasses: number;
  attendedClasses: number;
  safeBunks: number;
  riskLabel: string;
  riskTone: "success" | "warning" | "danger";
};

type DayProjection = {
  day: AttendanceDay;
  projectedAttendance: number;
  percentageDrop: number;
  remainingMargin: number;
  riskLevel: RiskLevel;
};

type TrendPoint = {
  label: string;
  current: number;
  projected: number;
};

function formatDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function generateMonthData(baseAttendance: number): AttendanceDay[] {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days: AttendanceDay[] = [];
  let totalScheduled = 0;

  for (let d = 1; d <= daysInMonth; d += 1) {
    const date = new Date(year, month, d);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const classesScheduled = isWeekend ? 0 : 3 + (d % 3 === 0 ? 1 : 0);
    totalScheduled += classesScheduled;

    days.push({
      date: formatDateKey(date),
      classesScheduled,
      classesAttended: 0,
    });
  }

  const targetAttended = Math.round((baseAttendance / 100) * totalScheduled);
  let remainingAttended = targetAttended;
  const activeDays = days.filter((d) => d.classesScheduled > 0);

  for (let i = 0; i < activeDays.length; i += 1) {
    const day = activeDays[i];
    const remainingDays = activeDays.length - i;
    const idealPerDay = remainingAttended / remainingDays;
    const noise = 0.4 + Math.random() * 0.4;
    const attended = Math.max(
      0,
      Math.min(
        day.classesScheduled,
        Math.round(idealPerDay * noise),
      ),
    );
    day.classesAttended = attended;
    remainingAttended -= attended;
  }

  if (remainingAttended > 0 && activeDays.length > 0) {
    let index = 0;
    while (remainingAttended > 0 && index < activeDays.length) {
      const day = activeDays[index];
      if (day.classesAttended < day.classesScheduled) {
        day.classesAttended += 1;
        remainingAttended -= 1;
      } else {
        index += 1;
      }
    }
  }

  return days;
}

function computeSummary(
  days: AttendanceDay[],
  requiredAttendance: number,
): Summary {
  const totalClasses = days.reduce(
    (acc, day) => acc + day.classesScheduled,
    0,
  );
  const attendedClasses = days.reduce(
    (acc, day) => acc + day.classesAttended,
    0,
  );

  const currentAttendance =
    totalClasses > 0 ? (attendedClasses / totalClasses) * 100 : 0;

  const r = requiredAttendance / 100;
  const numerator = attendedClasses - r * totalClasses;
  const safeBunks =
    numerator <= 0 ? 0 : Math.floor(numerator / r);

  const margin = currentAttendance - requiredAttendance;
  let riskLabel: string;
  let riskTone: Summary["riskTone"];

  if (margin >= 10) {
    riskLabel = "Ultra safe";
    riskTone = "success";
  } else if (margin >= 5) {
    riskLabel = "Comfortably safe";
    riskTone = "success";
  } else if (margin >= 2) {
    riskLabel = "Mild risk · monitor";
    riskTone = "warning";
  } else if (margin >= 0) {
    riskLabel = "High risk · yellow zone";
    riskTone = "warning";
  } else {
    riskLabel = "Critical · red zone";
    riskTone = "danger";
  }

  return {
    currentAttendance: Number(currentAttendance.toFixed(1)),
    requiredAttendance,
    totalClasses,
    attendedClasses,
    safeBunks,
    riskLabel,
    riskTone,
  };
}

function classifyRisk(
  projectedAttendance: number,
  requiredAttendance: number,
): RiskLevel {
  const margin = projectedAttendance - requiredAttendance;
  if (margin < 0) return "critical";
  if (margin < 3) return "risk";
  return "safe";
}

function computeProjectionForDay(
  days: AttendanceDay[],
  summary: Summary,
  date: string,
): DayProjection | null {
  const day = days.find((d) => d.date === date);
  if (!day || day.classesScheduled === 0) return null;

  const projectedAttended =
    summary.attendedClasses - day.classesAttended;
  const projectedAttendance =
    summary.totalClasses > 0
      ? (projectedAttended / summary.totalClasses) * 100
      : 0;

  const percentageDrop =
    summary.currentAttendance - projectedAttendance;
  const remainingMargin =
    projectedAttendance - summary.requiredAttendance;

  const riskLevel = classifyRisk(
    projectedAttendance,
    summary.requiredAttendance,
  );

  return {
    day,
    projectedAttendance: Number(projectedAttendance.toFixed(1)),
    percentageDrop: Number(percentageDrop.toFixed(1)),
    remainingMargin: Number(remainingMargin.toFixed(1)),
    riskLevel,
  };
}

function findSafestBunkDate(
  days: AttendanceDay[],
  summary: Summary,
): string | null {
  let bestDate: string | null = null;
  let bestMargin = Number.NEGATIVE_INFINITY;

  for (const day of days) {
    if (day.classesScheduled === 0) continue;
    const projectedAttended =
      summary.attendedClasses - day.classesAttended;
    const projectedAttendance =
      summary.totalClasses > 0
        ? (projectedAttended / summary.totalClasses) * 100
        : 0;
    const margin =
      projectedAttendance - summary.requiredAttendance;

    if (projectedAttendance < summary.requiredAttendance) {
      continue;
    }

    if (margin < bestMargin) continue;

    bestMargin = margin;
    bestDate = day.date;
  }

  return bestDate;
}

function buildTrendSeries(
  currentAttendance: number,
  projectedAttendance: number,
): TrendPoint[] {
  const totalPoints = 10;
  const skipIndex = 4;
  const recoveryBoost = 5;

  const points: TrendPoint[] = [];

  for (let i = 0; i < totalPoints; i += 1) {
    const label =
      i < skipIndex
        ? `D-${skipIndex - i}`
        : i === skipIndex
          ? "Skip"
          : `D+${i - skipIndex}`;

    const drift = (i - skipIndex) * 0.2;
    const currentValue = currentAttendance + drift;

    let projectedValue: number;
    if (i < skipIndex) {
      projectedValue = currentValue;
    } else if (i === skipIndex) {
      projectedValue = projectedAttendance;
    } else {
      const progress =
        (i - skipIndex) / (totalPoints - skipIndex - 1);
      const recovery =
        recoveryBoost * Math.min(1, Math.max(0, progress));
      projectedValue = projectedAttendance + recovery;
    }

    points.push({
      label,
      current: Number(currentValue.toFixed(1)),
      projected: Number(projectedValue.toFixed(1)),
    });
  }

  return points;
}

function formatDisplayDate(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function classForRisk(
  risk: RiskLevel,
  isOptimal: boolean,
): string {
  if (isOptimal) {
    return "bg-black text-white";
  }
  if (risk === "safe") {
    return "bg-neutral-900 text-white";
  }
  if (risk === "risk") {
    return "bg-neutral-600 text-white";
  }
  return "bg-neutral-400 text-black";
}

export default function DashboardPage() {
  const requiredAttendance = 75;

  const [days] = useState<AttendanceDay[]>(() =>
    generateMonthData(82),
  );

  const summary = useMemo(
    () => computeSummary(days, requiredAttendance),
    [days, requiredAttendance],
  );

  const [selectedDate, setSelectedDate] = useState<string | null>(
    null,
  );

  const optimalDate = useMemo(
    () => findSafestBunkDate(days, summary),
    [days, summary],
  );

  const projection = useMemo(
    () =>
      selectedDate
        ? computeProjectionForDay(days, summary, selectedDate)
        : null,
    [days, selectedDate, summary],
  );

  const trendSeries = useMemo(
    () =>
      projection
        ? buildTrendSeries(
            summary.currentAttendance,
            projection.projectedAttendance,
          )
        : buildTrendSeries(
            summary.currentAttendance,
            summary.currentAttendance,
          ),
    [projection, summary.currentAttendance],
  );

  const events = useMemo(
    () =>
      days
        .filter((day) => day.classesScheduled > 0)
        .map((day) => {
          const projectionForDay = computeProjectionForDay(
            days,
            summary,
            day.date,
          );

          const risk =
            projectionForDay?.riskLevel ?? "safe";

          const isOptimal = optimalDate === day.date;

          return {
            title: `${day.classesScheduled} classes`,
            date: day.date,
            extendedProps: {
              risk,
              isOptimal,
              classesScheduled: day.classesScheduled,
            },
          };
        }),
    [days, summary, optimalDate],
  );

  function handleDateClick(arg: DateClickArg) {
    const dateKey = formatDateKey(arg.date);
    const day = days.find((d) => d.date === dateKey);
    if (!day || day.classesScheduled === 0) return;
    setSelectedDate(dateKey);
  }

  const highestRiskColor =
    summary.riskTone === "success"
      ? "text-neutral-900 bg-neutral-100 ring-neutral-200"
      : summary.riskTone === "warning"
        ? "text-neutral-800 bg-neutral-100 ring-neutral-200"
        : "text-neutral-700 bg-neutral-100 ring-neutral-200";

  return (
    <div className="flex min-h-screen bg-white text-neutral-900">
      <aside className="hidden w-64 flex-col border-r border-neutral-200 bg-black px-5 py-6 text-white shadow-xl shadow-black/40 lg:flex">
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-black shadow-md shadow-black/10">
            B
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight">
              BunkerOS
            </div>
            <div className="text-[11px] text-neutral-300">
              Strategic Attendance Simulator
            </div>
          </div>
        </div>
        <div className="mt-8 space-y-1 text-xs font-medium text-neutral-300">
          <div className="rounded-xl bg-white px-3 py-2 text-black">
            Dashboard
          </div>
          <div className="rounded-xl px-3 py-2 text-neutral-400">
            Scenarios
          </div>
          <div className="rounded-xl px-3 py-2 text-neutral-400">
            Subjects
          </div>
          <div className="rounded-xl px-3 py-2 text-neutral-400">
            Export
          </div>
        </div>
        <div className="mt-auto space-y-3">
          <div className="rounded-2xl border border-neutral-700 bg-neutral-900 p-3 text-[11px] text-neutral-300">
            <div className="mb-1 text-xs font-semibold text-white">
              Bunk Advisor
            </div>
            <p>
              Click any date to see how your attendance
              would react if you bunked every class that day.
            </p>
          </div>
          <div className="flex items-center justify-between text-[11px] text-neutral-300">
            <span>Risk baseline</span>
            <span className="font-semibold text-white">
              {summary.requiredAttendance}%
            </span>
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
              Strategic Attendance Simulator
              <span className="inline-flex items-center rounded-full bg-black px-2 py-0.5 text-[11px] font-medium text-white ring-1 ring-black">
                Live demo
              </span>
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl">
              Bunk Smart. Stay Above 75%.
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-neutral-600">
            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-1">
              <span className="h-2 w-2 rounded-full bg-black" />
              Safe
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-1">
              <span className="h-2 w-2 rounded-full bg-neutral-600" />
              Risk
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-1">
              <span className="h-2 w-2 rounded-full bg-neutral-400" />
              Critical
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-1">
              <span className="h-2 w-2 rounded-full bg-neutral-800" />
              Optimal bunk
            </span>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Card className="md:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-neutral-500">
                Current attendance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <div className="text-3xl font-semibold text-neutral-900">
                  {summary.currentAttendance.toFixed(1)}%
                </div>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Based on {summary.attendedClasses} attended out of{" "}
                {summary.totalClasses} scheduled classes.
              </p>
            </CardContent>
          </Card>

          <Card className="md:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-neutral-500">
                Required attendance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <div className="text-3xl font-semibold text-neutral-900">
                  {summary.requiredAttendance}%
                </div>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                All simulations anchored to this 75% rule.
              </p>
            </CardContent>
          </Card>

          <Card className="md:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-neutral-500">
                Safe bunks remaining
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <div className="text-3xl font-semibold text-neutral-900">
                  {summary.safeBunks}
                </div>
                <span className="text-xs text-neutral-500">
                  classes
                </span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Forecasted number of full classes you can safely
                bunk.
              </p>
            </CardContent>
          </Card>

          <Card className="md:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-neutral-500">
                Risk level
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`inline-flex rounded-full px-3 py-1 text-[11px] font-medium ring-1 ${highestRiskColor}`}
              >
                {summary.riskLabel}
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Margin to 75% after all attended and missed classes.
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="mt-6 flex flex-1 flex-col gap-5">
          <Card className="flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-sm font-semibold text-neutral-900">
                  Attendance trajectory
                </CardTitle>
                <p className="text-xs text-neutral-500">
                  Current trend versus projected path after your
                  selected bunk, with 5% recovery baked in.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-500">
                <div className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-2 py-1">
                  <span className="h-2 w-8 rounded-full bg-black" />
                  Current trajectory
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-2 py-1">
                  <span className="h-2 w-8 rounded-full bg-neutral-500" />
                  After selected bunk
                </div>
                <span className="text-[11px] text-neutral-400">
                  Hover points to inspect percentages.
                </span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart
                    data={trendSeries}
                    margin={{
                      top: 10,
                      right: 10,
                      left: 0,
                      bottom: 10,
                    }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e5e5e5"
                      />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 11, fill: "#737373" }}
                      />
                      <YAxis
                        domain={[60, 100]}
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 11, fill: "#737373" }}
                        tickFormatter={(v) => `${v}%`}
                      />
                    <Tooltip
                          contentStyle={{
                            borderRadius: 12,
                            borderColor: "#e5e5e5",
                            boxShadow:
                              "0 18px 50px rgba(0, 0, 0, 0.12)",
                            fontSize: 11,
                          }}
                      formatter={(value, name) => {
                        if (typeof value === "number") {
                          return [`${value.toFixed(1)}%`, name];
                        }
                        return [String(value ?? ""), name];
                      }}
                    />
                      <Legend
                        verticalAlign="top"
                        align="right"
                        wrapperStyle={{
                          fontSize: 11,
                        paddingBottom: 8,
                      }}
                    />
                      <Line
                        type="monotone"
                        dataKey="current"
                        name="Current"
                        stroke="#0a0a0a"
                        strokeWidth={2}
                        dot={{ r: 4, stroke: "#0a0a0a", fill: "#ffffff" }}
                        activeDot={{ r: 5 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="projected"
                        name="After bunk + recovery"
                        stroke="#737373"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 3, stroke: "#737373", fill: "#ffffff" }}
                        activeDot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="text-[11px] text-neutral-500">
                The projected line assumes you attend 100% of
                classes after the bunk, recovering up to{" "}
                <span className="font-semibold text-neutral-900">
                  5%
                </span>{" "}
                over the next few sessions.
              </div>
            </CardContent>
          </Card>

          <Card className="flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-sm font-semibold text-neutral-900">
                  Monthly bunk planner
                </CardTitle>
                <p className="text-xs text-neutral-500">
                  Click any active date to simulate bunking all
                  classes on that day.
                </p>
              </div>
              {optimalDate && (
                <Badge tone="neutral" className="bg-black text-white">
                  Safest bunk: {formatDisplayDate(optimalDate)}
                </Badge>
              )}
            </CardHeader>
            <CardContent className="h-[560px] rounded-2xl border border-neutral-200 bg-white p-3">
              <FullCalendar
                plugins={[dayGridPlugin, interactionPlugin]}
                initialView="dayGridMonth"
                height="100%"
                events={events}
                dateClick={handleDateClick}
                headerToolbar={false}
                dayMaxEvents={1}
                selectable={false}
                eventContent={(arg) => {
                  const risk =
                    (arg.event.extendedProps
                      .risk as RiskLevel) ?? "safe";
                  const isOptimal =
                    Boolean(
                      arg.event.extendedProps
                        .isOptimal,
                    );
                  const classesScheduled =
                    arg.event.extendedProps
                      .classesScheduled as number;

                  const statusClass = classForRisk(
                    risk,
                    isOptimal,
                  );

                  return (
                    <div className="flex h-full flex-col justify-between">
                      <div className="text-[10px] font-medium text-neutral-500">
                        {arg.timeText}
                      </div>
                      <div
                        className={`mt-4 inline-flex w-full items-center justify-between rounded-xl px-2 py-1 text-[10px] font-medium ${statusClass}`}
                      >
                        <span>{classesScheduled} classes</span>
                        <span>
                          {risk === "safe" && "Safe"}
                          {risk === "risk" && "Risk"}
                          {risk === "critical" && "Critical"}
                          {isOptimal && "Optimal"}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
            </CardContent>
          </Card>
        </section>

        {projection && selectedDate && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm">
            <div className="w-full max-w-2xl rounded-3xl border border-slate-100 bg-white/95 p-5 shadow-2xl shadow-slate-400/30">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Simulation result
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900">
                    If you bunk all classes on{" "}
                    {formatDisplayDate(selectedDate)}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    The engine assumes the rest of your schedule
                    stays unchanged and you attend every other
                    class.
                  </p>
                </div>
                <button
                  onClick={() => setSelectedDate(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-500 transition hover:bg-slate-200"
                >
                  ✕
                </button>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="border-slate-100 bg-slate-50/80">
                  <CardHeader className="pb-1">
                    <CardTitle className="text-[11px] font-medium text-slate-500">
                      Projected attendance
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-semibold text-slate-900">
                      {projection.projectedAttendance.toFixed(1)}%
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      From {summary.currentAttendance.toFixed(1)}%
                      to{" "}
                      {projection.projectedAttendance.toFixed(1)}%
                      after this bunk.
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-100 bg-slate-50/80">
                  <CardHeader className="pb-1">
                    <CardTitle className="text-[11px] font-medium text-slate-500">
                      Percentage drop
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-semibold text-amber-600">
                      {projection.percentageDrop.toFixed(1)}%
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Immediate impact on your attendance line for{" "}
                      {projection.day.classesScheduled} classes.
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-100 bg-slate-50/80">
                  <CardHeader className="pb-1">
                    <CardTitle className="text-[11px] font-medium text-slate-500">
                      Safe margin to 75%
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div
                      className={`text-2xl font-semibold ${
                        projection.remainingMargin >= 0
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {projection.remainingMargin >= 0
                        ? `+${projection.remainingMargin.toFixed(1)}%`
                        : `${projection.remainingMargin.toFixed(1)}%`}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {projection.remainingMargin >= 0
                        ? "You stay above the 75% threshold after this bunk."
                        : "This bunk would push you below 75% attendance."}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
