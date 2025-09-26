import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || "/api",
  timeout: 10000,
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err?.response?.status;
    const data = err?.response?.data;
    const message =
      data?.message ||
      err?.message ||
      `Request failed${status ? ` (HTTP ${status})` : ""}`;
    return Promise.reject(new Error(message));
  }
);

/**
 * @typedef {Object} Note
 * @property {string} _id
 * @property {string} title
 * @property {string} subject
 * @property {string} content
 * @property {string[]} [tags]
 * @property {boolean} [pinned]
 * @property {boolean} [archived]
 * @property {string} [createdAt]
 * @property {string} [updatedAt]
 */

/**
 * @typedef {Object} ListQuery
 * @property {string} [subject]  
 * @property {string} [tag]      
 * @property {string} [q]
 * @property {boolean|string} [pinned]   
 * @property {boolean|string} [archived]  
 * @property {string} [from]     
 * @property {string} [to]        
 * @property {number} [page]
 * @property {number} [limit]
 */

export const NotesAPI = {
  /**
   * Danh sách + filter + pagination
   * @param {ListQuery} params
   * @returns {Promise<{items: Note[], page:number, limit:number, total:number, pages:number}>}
   */
  list(params = {}) {
    return api.get("/notes", { params });
  },

  /**
   * Tạo ghi chú
   * @param {{title:string, subject:string, content:string, tags?:string[], pinned?:boolean, archived?:boolean}} payload
   * @returns {Promise<Note>}
   */
  create(payload) {
    return api.post("/notes", payload);
  },

  /**
   * Lấy chi tiết ghi chú
   * @param {string} id
   * @returns {Promise<Note>}
   */
  get(id) {
    return api.get(`/notes/${id}`);
  },

  /**
   * Cập nhật ghi chú (PUT/PATCH đều được – backend bạn dùng PUT)
   * @param {string} id
   * @param {Partial<Note>} patch
   * @returns {Promise<Note>}
   */
  update(id, patch) {
    return api.put(`/notes/${id}`, patch);
  },

  /**
   * Xoá ghi chú
   * @param {string} id
   * @returns {Promise<{ok: boolean}>}
   */
  remove(id) {
    return api.delete(`/notes/${id}`);
  },

  /**
   * Thống kê
   * @returns {Promise<{bySubject:{_id:string,count:number}[], last7Days:number, total:number}>}
   */
  stats() {
    return api.get("/notes/stats");
  },
  statsByDay(params = {}) {
    // params: { from?:string, to?:string, subject?:string, tag?:string }
    return api.get("/notes/stats/by-day", { params });
  },
};

export default api;
