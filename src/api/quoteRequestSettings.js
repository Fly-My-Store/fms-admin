import { get, patch } from '../utils/api';

export const getQuoteRequestSettings = () => get('admin/quote-request-settings');
export const updateQuoteRequestSettings = (data) => patch('admin/quote-request-settings', data);
