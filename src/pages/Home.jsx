import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";         
import { NotesAPI } from "../api/index.js";

function cx(...arr) {
  return arr.filter(Boolean).join(" ");
}

function TagBadge({ text, onClick }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 ring-1 ring-gray-200 hover:bg-gray-200"
      title={`Lọc tag ${text}`}
    >
      #{text}
    </button>
  );
}

function StatCard({ label, value, highlight = false }) {
  return (
    <div
      className={cx(
        "rounded-2xl border bg-white p-4 shadow-sm",
        highlight && "border-blue-200 ring-1 ring-blue-100"
      )}
    >
      <div className="text-sm text-gray-500">{label}</div>
      <div
        className={cx(
          "mt-1 text-2xl font-semibold",
          highlight ? "text-blue-700" : "text-gray-900"
        )}
      >
        {value}
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
      <div className="mt-3 flex gap-2">
        <div className="h-5 w-16 animate-pulse rounded bg-gray-200" />
        <div className="h-5 w-12 animate-pulse rounded bg-gray-200" />
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-4/6 animate-pulse rounded bg-gray-200" />
      </div>
      <div className="mt-5 flex justify-between">
        <div className="h-5 w-20 animate-pulse rounded bg-gray-200" />
        <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
      </div>
    </div>
  );
}

/* ------------------------ main page ------------------------ */
export default function Home() {
  const navigate = useNavigate();                           

  const [filters, setFilters] = useState({
    subject: "",
    tag: "",
    q: "",
    pinned: "",
    archived: "",
    from: "",
    to: "",
    limit: 9,
  });
  const [page, setPage] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const qDebounceRef = useRef();

  const applyQuickSubject = (s) => {
    setFilters((f) => ({ ...f, subject: s }));
    setPage(1);
  };

  const queryParams = useMemo(
    () => ({
      subject: filters.subject || undefined,
      tag: filters.tag || undefined,
      q: filters.q || undefined,
      pinned: filters.pinned || undefined,
      archived: filters.archived || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      page,
      limit: filters.limit || 9,
    }),
    [filters, page]
  );

  /* ====== data ====== */
  const [notes, setNotes] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const [stats, setStats] = useState({ total: 0, last7Days: 0, bySubject: [] });
  const [subjectsTop, setSubjectsTop] = useState([]);

  async function loadList() {
    setLoading(true);
    try {
      const data = await NotesAPI.list(queryParams);
      setNotes(data.items || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (e) {
      console.error(e);
      alert("Load notes failed: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadStats() {
    try {
      const s = await NotesAPI.stats();
      setStats(s);
      setSubjectsTop((s.bySubject || []).slice(0, 6).map((x) => x._id));
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => { loadStats(); }, []);
  useEffect(() => { loadList(); /* eslint-disable-next-line */ }, [queryParams]);

  /* ====== actions ====== */
  async function toggleField(n, field) {
    try {
      const patch = { [field]: !n[field] };
      await NotesAPI.update(n._id, patch);
      setNotes((list) => list.map((x) => (x._id === n._id ? { ...x, ...patch } : x)));
      if (field === "archived" || field === "pinned") loadStats();
    } catch (e) {
      console.error(e);
      alert("Update failed: " + e.message);
    }
  }

  async function removeNote(id) {
    if (!confirm("Xóa ghi chú này?")) return;
    try {
      await NotesAPI.remove(id);
      setNotes((list) => list.filter((x) => x._id !== id));
      setTotal((t) => Math.max(0, t - 1));
      loadStats();
    } catch (e) {
      console.error(e);
      alert("Delete failed: " + e.message);
    }
  }

  function resetFilters() {
    setFilters({ subject: "", tag: "", q: "", pinned: "", archived: "", from: "", to: "", limit: 9 });
    setPage(1);
  }

  /* ====== render ====== */
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Topbar */}
      <header className="sticky top-0 z-20 border-b bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <button
            className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50 md:hidden"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle filters"
          >
            ☰
          </button>
          <h1 className="text-lg font-semibold text-gray-900">Edu-Notes Dashboard</h1>
          <div className="ml-auto hidden items-center gap-3 md:flex">
            {/* nút tạo ghi chú mới trên thanh top */}
            <button
              onClick={() => navigate("/notes/new")}
              className="rounded-lg bg-blue-600 px-3 py-2 text-white shadow hover:bg-blue-700"
            >
              + Tạo ghi chú mới
            </button>
            <button
              onClick={() => navigate("/stats")}              
              className="rounded-lg bg-blue-600 px-3 py-2 text-white shadow hover:bg-blue-700"
            >
              Xem thống kê
            </button>
            <StatCard label="Tổng ghi chú" value={stats.total} highlight />
            <StatCard label="7 ngày gần đây" value={stats.last7Days} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid gap-6 md:grid-cols-[300px_1fr]">
          {/* Sidebar Filters */}
          <aside
            className={cx(
              "rounded-2xl border bg-white p-4 shadow-sm md:sticky md:top-24 md:h-fit",
              sidebarOpen ? "block" : "hidden md:block"
            )}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-800">Bộ lọc</h2>
              <button onClick={resetFilters} className="text-xs text-blue-600 hover:underline" title="Đặt lại bộ lọc">
                Đặt lại
              </button>
            </div>

            {/* Search with debounce */}
            <div className="mt-3">
              <label className="text-xs text-gray-500">Tìm kiếm</label>
              <input
                value={filters.q}
                onChange={(e) => {
                  const v = e.target.value;
                  clearTimeout(qDebounceRef.current);
                  qDebounceRef.current = setTimeout(() => {
                    setFilters((f) => ({ ...f, q: v })); setPage(1);
                  }, 400);
                  setFilters((f) => ({ ...f, q: v }));
                }}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Tiêu đề hoặc nội dung…"
              />
            </div>

            <div className="mt-3 grid gap-3">
              <div>
                <label className="text-xs text-gray-500">Môn (subject)</label>
                <input
                  value={filters.subject}
                  onChange={(e) => { setFilters((f) => ({ ...f, subject: e.target.value })); setPage(1); }}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  placeholder="VD: DL hoặc DL,CV"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Tag</label>
                <input
                  value={filters.tag}
                  onChange={(e) => { setFilters((f) => ({ ...f, tag: e.target.value })); setPage(1); }}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  placeholder="VD: ai hoặc ai,ml"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500">Từ ngày</label>
                  <input
                    type="date"
                    value={filters.from}
                    onChange={(e) => { setFilters((f) => ({ ...f, from: e.target.value })); setPage(1); }}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500">Đến ngày</label>
                  <input
                    type="date"
                    value={filters.to}
                    onChange={(e) => { setFilters((f) => ({ ...f, to: e.target.value })); setPage(1); }}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500">Pinned</label>
                  <select
                    value={filters.pinned}
                    onChange={(e) => { setFilters((f) => ({ ...f, pinned: e.target.value })); setPage(1); }}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="">All</option>
                    <option value="true">Pinned</option>
                    <option value="false">Not pinned</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500">Archived</label>
                  <select
                    value={filters.archived}
                    onChange={(e) => { setFilters((f) => ({ ...f, archived: e.target.value })); setPage(1); }}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="">All</option>
                    <option value="true">Archived</option>
                    <option value="false">Active</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-500">Limit</label>
                <select
                  value={filters.limit}
                  onChange={(e) => { setFilters((f) => ({ ...f, limit: Number(e.target.value) })); setPage(1); }}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {[6, 9, 12, 18, 24].map((n) => <option key={n} value={n}>{n} / trang</option>)}
                </select>
              </div>
            </div>

            {/* Quick subjects from stats */}
            {subjectsTop.length > 0 && (
              <div className="mt-5">
                <div className="text-xs font-medium text-gray-700">Môn phổ biến</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {subjectsTop.map((s) => (
                    <button
                      key={s}
                      onClick={() => applyQuickSubject(s)}
                      className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs text-blue-700 hover:bg-blue-100"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Content */}
          <section className="space-y-6">
            {/* Results header */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-sm text-gray-600">
                Tìm thấy <span className="font-medium text-gray-800">{total}</span> ghi chú
              </div>
              {filters.subject && (
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700 ring-1 ring-blue-200">
                  Subject: {filters.subject}
                </span>
              )}
              {filters.tag && (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700 ring-1 ring-emerald-200">
                  Tag: {filters.tag}
                </span>
              )}
              {filters.q && (
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700 ring-1 ring-gray-200">
                  Search: “{filters.q}”
                </span>
              )}
            </div>

            {/* List */}
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: filters.limit || 9 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : notes.length === 0 ? (
              <div className="rounded-2xl border bg-white p-10 text-center text-gray-600 shadow-sm">
                Không có ghi chú nào phù hợp bộ lọc.
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {notes.map((n) => (
                  <li
                    key={n._id}
                    onClick={() => navigate(`/notes/${n._id}`)}   
                    className="group cursor-pointer rounded-2xl border bg-white p-5 shadow-sm hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="line-clamp-2 text-lg font-semibold text-gray-900">{n.title}</h3>
                      {n.pinned && (
                        <span className="rounded-full bg-yellow-50 px-2 py-0.5 text-xs text-yellow-800 ring-1 ring-yellow-200">
                          PINNED
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700 ring-1 ring-blue-200">
                        {n.subject}
                      </span>
                      {Array.isArray(n.tags) &&
                        n.tags.slice(0, 4).map((t, i) => (
                          <TagBadge
                            key={i}
                            text={t}
                            onClick={(e) => {
                              e.stopPropagation();                    
                              setFilters((f) => ({ ...f, tag: t }));
                              setPage(1);
                            }}
                          />
                        ))}
                    </div>
                    <p className="mt-3 line-clamp-3 text-sm text-gray-700">{n.content}</p>

                    <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
                      <span className={cx("rounded px-2 py-0.5", n.archived ? "bg-gray-100 text-gray-700" : "bg-emerald-50 text-emerald-700")}>
                        {n.archived ? "Archived" : "Active"}
                      </span>
                      <time dateTime={n.createdAt}>
                        {n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}
                      </time>
                    </div>

                    {/* Card actions */}
                    <div className="mt-4 flex items-center justify-end gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleField(n, "pinned"); }}
                        className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
                        title={n.pinned ? "Bỏ ghim" : "Ghim"}
                      >
                        {n.pinned ? "Unpin" : "Pin"}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleField(n, "archived"); }}
                        className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
                        title={n.archived ? "Khôi phục" : "Lưu trữ"}
                      >
                        {n.archived ? "Unarchive" : "Archive"}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); removeNote(n._id); }}
                        className="rounded-lg bg-red-50 px-3 py-1.5 text-sm text-red-700 ring-1 ring-red-200 hover:bg-red-100"
                        title="Xóa"
                      >
                        Xóa
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Pagination */}
            <div className="flex items-center justify-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border px-3 py-1.5 disabled:opacity-50 hover:bg-gray-50"
              >
                ← Trước
              </button>
              <PageNumbers page={page} pages={pages} onChange={setPage} />
              <button
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="rounded-lg border px-3 py-1.5 disabled:opacity-50 hover:bg-gray-50"
              >
                Sau →
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

/* ------------------------ pagination helper ------------------------ */
function PageNumbers({ page, pages, onChange }) {
  if (pages <= 1) return null;
  const nums = [];
  const maxButtons = 7;
  let start = Math.max(1, page - 3);
  let end = Math.min(pages, start + maxButtons - 1);
  if (end - start + 1 < maxButtons) start = Math.max(1, end - maxButtons + 1);
  for (let i = start; i <= end; i++) nums.push(i);

  return (
    <div className="flex items-center gap-1">
      {start > 1 && (
        <>
          <button onClick={() => onChange(1)} className="rounded-lg border px-3 py-1.5 hover:bg-gray-50">1</button>
          {start > 2 && <span className="px-2 text-gray-400">…</span>}
        </>
      )}
      {nums.map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={cx("rounded-lg border px-3 py-1.5", n === page ? "bg-gray-900 text-white border-gray-900" : "hover:bg-gray-50")}
        >
          {n}
        </button>
      ))}
      {end < pages && (
        <>
          {end < pages - 1 && <span className="px-2 text-gray-400">…</span>}
          <button onClick={() => onChange(pages)} className="rounded-lg border px-3 py-1.5 hover:bg-gray-50">{pages}</button>
        </>
      )}
    </div>
  );
}
