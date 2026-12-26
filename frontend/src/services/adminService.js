import { api } from '../lib/api';

export const PAGE_SIZE = 20;
const paged = (path, key) => async ({ page = 1, search }) => {
  const data = await api.get(path, { page, search, limit: PAGE_SIZE });
  return { items: data[key], pagination: data.pagination };
};
export const getUsers = paged('/admin/users', 'users');
export const getAdmins = paged('/admin/admin-users', 'admins');
export const getReportedMessages = paged('/admin/community/reported-messages', 'messages');
export const verifyUser = (id) => api.patch(`/admin/verify-user/${id}`);
export const deleteUser = (id) => api.delete(`/admin/user/${id}`);
export const createAdmin = (admin) => api.post('/admin/admin-user', admin);
export const deleteAdmin = (id) => api.delete(`/admin/admin-user/${id}`);
export const deleteMessage = (id) => api.delete(`/admin/community/message/${id}`);
