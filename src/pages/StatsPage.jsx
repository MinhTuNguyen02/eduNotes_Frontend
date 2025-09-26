import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { NotesAPI } from "../api/index.js";

// --- Utils ---
function toYMD(date) {
  const d = new Date(date);
  if (isNaN(d.valueOf())) return "Invalid Date";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function StatsPage() {
  const [mode, setMode] = useState("subject"); // "subject" | "day"
  const [range, setRange] = useState(7); // 7 | 30 | 90
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState([]);
  const [totals, setTotals] = useState({ total: 0, last7Days: 0 });
  const [error, setError] = useState("");

  // Compute from/to for day-range queries
  const timeWindow = useMemo(() => {
    const now = new Date();
    const from = new Date(now);
    from.setDate(now.getDate() - (range - 1));
    return {
      fromISO: new Date(from.setHours(0, 0, 0, 0)).toISOString(),
      toISO: new Date(new Date().setHours(23, 59, 59, 999)).toISOString(),
    };
  }, [range]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");

    (async () => {
      try {
        if (mode === "subject") {
          const { bySubject = [], last7Days = 0, total = 0 } = await NotesAPI.stats({ });

          if (!mounted) return;
          const data = bySubject.map((x) => ({
            name: x._id || "Chưa gán môn",
            count: x.count || 0,
          }));
          data.sort((a, b) => b.count - a.count);
          setChartData(data);
          setTotals({ total, last7Days });
        } else {
          // /notes/stats/by-day -> { byDay: [{ name: 'YYYY-MM-DD', count }] }
          const { byDay = [] } = await NotesAPI.statsByDay({
            from: timeWindow.fromISO,
            to: timeWindow.toISO,
          });
          if (!mounted) return;
          setChartData(byDay);
        }
      } catch (e) {
        console.error(e);
        if (!mounted) return;
        setError(e?.message || "Đã xảy ra lỗi khi tải thống kê");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [mode, range, timeWindow.fromISO, timeWindow.toISO]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Thống kê</h2>
          <p className="text-sm text-gray-500">
            Xem số lượng ghi chú theo môn học hoặc theo ngày trong khoảng thời gian chọn.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border bg-white p-1">
            <button
              onClick={() => setMode("subject")}
              className={`px-3 py-1.5 text-sm rounded-md ${
                mode === "subject" ? "bg-blue-600 text-white" : "hover:bg-gray-50"
              }`}
              aria-pressed={mode === "subject"}
            >
              Theo môn học
            </button>
            <button
              onClick={() => setMode("day")}
              className={`px-3 py-1.5 text-sm rounded-md ${
                mode === "day" ? "bg-blue-600 text-white" : "hover:bg-gray-50"
              }`}
              aria-pressed={mode === "day"}
            >
              Theo ngày
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-lg border bg-white p-1">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setRange(d)}
                className={`px-3 py-1.5 text-sm rounded-md ${
                  range === d ? "bg-gray-900 text-white" : "hover:bg-gray-50"
                }`}
                aria-pressed={range === d}
              >
                {d} ngày
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Summary cards (optional quick glance) */}
      {mode === "subject" && (
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <div className="text-sm text-gray-500">Tổng ghi chú</div>
            <div className="text-2xl font-semibold text-gray-900">{totals.total}</div>
          </div>
          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <div className="text-sm text-gray-500">7 ngày gần đây</div>
            <div className="text-2xl font-semibold text-gray-900">{totals.last7Days}</div>
          </div>
        </div>
      )}

      {/* Card biểu đồ */}
      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-medium">
            {mode === "subject" ? "Số note theo môn học" : `Số note theo ngày (trong ${range} ngày)`}
          </h3>
          <span className="text-sm text-gray-500">
            {mode === "day" ? `Khoảng: ${toYMD(timeWindow.fromISO)} → ${toYMD(timeWindow.toISO)}` : null}
          </span>
        </div>

        {loading ? (
          <div className="py-14 text-center text-gray-500">Đang tải dữ liệu…</div>
        ) : error ? (
          <div className="py-14 text-center text-red-600">{error}</div>
        ) : chartData.length === 0 ? (
          <div className="py-14 text-center text-gray-500">Không có dữ liệu trong khoảng thời gian đã chọn.</div>
        ) : (
          <div className="h-[380px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Bảng dữ liệu thô */}
      <div className="mt-6 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-left">
              <th className="px-3 py-2 font-medium text-gray-700">
                {mode === "subject" ? "Môn học" : "Ngày"}
              </th>
              <th className="px-3 py-2 font-medium text-gray-700">Số note</th>
            </tr>
          </thead>
          <tbody>
            {chartData.map((row) => (
              <tr key={row.name} className="border-b">
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2">{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}
