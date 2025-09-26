import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="min-h-screen grid place-items-center bg-gray-50 px-6">
      <div className="text-center">
        <p className="text-7xl font-bold text-blue-600">404</p>
        <h1 className="mt-4 text-3xl font-semibold text-gray-900">Trang không tồn tại</h1>
        <p className="mt-2 text-gray-600">
          Có vẻ như bạn đã đi lạc. Hãy quay lại trang chủ nhé.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white shadow hover:bg-blue-700"
          >
            ← Về trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
