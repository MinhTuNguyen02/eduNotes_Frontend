import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { NotesAPI } from "../api/index.js";

export default function NoteEditor() {
  const { id } = useParams(); 
  const navigate = useNavigate();

  const isEdit = !!id && id !== "new";

  const [form, setForm] = useState({
    title: "",
    subject: "",
    tags: "",
    content: "",
    pinned: false,
    archived: false,
  });
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const n = await NotesAPI.get(id);
        setForm({
          title: n.title || "",
          subject: n.subject || "",
          tags: Array.isArray(n.tags) ? n.tags.join(", ") : "",
          content: n.content || "",
          pinned: !!n.pinned,
          archived: !!n.archived,
        });
      } catch (e) {
        alert("Không tải được ghi chú: " + e.message);
        navigate("/");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit, navigate]);

  function onChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((s) => ({ ...s, [name]: type === "checkbox" ? checked : value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    const payload = {
      title: form.title.trim(),
      subject: form.subject.trim(),
      content: form.content.trim(),
      pinned: !!form.pinned,
      archived: !!form.archived,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
    };
    if (!payload.title || !payload.subject || !payload.content) {
      alert("Vui lòng nhập đủ title, subject, content");
      return;
    }

    try {
      if (isEdit) {
        await NotesAPI.update(id, payload);
        alert("Đã cập nhật ghi chú.");
      } else {
        await NotesAPI.create(payload);
        alert("Đã tạo ghi chú mới.");
      }
      navigate("/");
    } catch (e) {
      alert((isEdit ? "Cập nhật" : "Tạo") + " thất bại: " + e.message);
    }
  }

  async function onDelete() {
    if (!isEdit) return;
    if (!confirm("Xóa ghi chú này?")) return;
    try {
      await NotesAPI.remove(id);
      alert("Đã xóa.");
      navigate("/");
    } catch (e) {
      alert("Xóa thất bại: " + e.message);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-6 py-8">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900">
            {isEdit ? "Sửa ghi chú" : "Tạo ghi chú mới"}
          </h1>
          <div className="flex items-center gap-2">
            <button onClick={() => navigate("/")} className="rounded-lg border px-3 py-2 hover:bg-gray-50">
              ← Quay lại
            </button>
            {isEdit && (
              <button
                onClick={onDelete}
                className="rounded-lg bg-red-50 px-3 py-2 text-red-700 ring-1 ring-red-200 hover:bg-red-100"
              >
                Xóa
              </button>
            )}
          </div>
        </div>

        {/* UI giống “thẻ card” ban đầu */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-2">
            <input
              name="title"
              value={form.title}
              onChange={onChange}
              className="rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Tiêu đề *"
            />
            <input
              name="subject"
              value={form.subject}
              onChange={onChange}
              className="rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Môn học * (VD: DL, CV)"
            />
            <input
              name="tags"
              value={form.tags}
              onChange={onChange}
              className="md:col-span-2 rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Tags (phân cách dấu phẩy, vd: ai,ml)"
            />
            <textarea
              name="content"
              rows={6}
              value={form.content}
              onChange={onChange}
              className="md:col-span-2 rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Nội dung *"
            />
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" name="pinned" checked={form.pinned} onChange={onChange} />
              Ghim lên đầu
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" name="archived" checked={form.archived} onChange={onChange} />
              Lưu trữ
            </label>
            <div className="md:col-span-2">
              <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-white shadow hover:bg-blue-700">
                {isEdit ? "Lưu thay đổi" : "Tạo mới"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
