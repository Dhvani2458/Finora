import api, { downloadBlob } from './api';

export const analyticsService = {
  dashboard: (params) => api.get('/analytics/dashboard', { params }).then((r) => r.data),
  overview: (params) => api.get('/analytics/overview', { params }).then((r) => r.data),
};

export const reportService = {
  exportCsv: async (params) => {
    const res = await api.get('/reports/export/csv', { params, responseType: 'blob' });
    const fileDate = new Date().toISOString().slice(0, 10);
    downloadBlob(res.data, `finora-transactions-${fileDate}.csv`);
  },
  exportPdf: async (params) => {
    const res = await api.get('/reports/export/pdf', { params, responseType: 'blob' });
    const fileDate = new Date().toISOString().slice(0, 10);
    downloadBlob(res.data, `finora-report-${fileDate}.pdf`);
  },
};
