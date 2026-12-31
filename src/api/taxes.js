import { get, patch, post } from '../utils/api';
import { RECORD_STATUS } from 'utils/constants';

export const listTaxes = (params) => get('admin/taxes', params);
export const createTax = (data) => post('admin/taxes', data);
export const updateTax = (id, data) => patch(`admin/taxes/${id}`, data);

/** Active common GSTs, for suggestions in the GST box. */
export const listKnownTaxes = () => listTaxes({ source: 'common', record_status: RECORD_STATUS.ACTIVE, limit: 100 });
