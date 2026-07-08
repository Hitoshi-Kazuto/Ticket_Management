import axios from 'axios';
import { API_URL } from '../config';

const headers = (token) => ({
  Authorization: `Bearer ${token}`,
});

// ── Fetch active tickets ──────────────────────────────────────────────────────
export const fetchActiveTickets = async (role, username, partnerCode, token) => {
  let url;
  switch (role) {
    case 'Admin':
      url = `${API_URL}api/ticket/admin-access`;
      break;
    case 'Partner':
    case 'Orbis':
      url = `${API_URL}api/ticket/user-access/${username}`;
      break;
    case 'Helpdesk':
      url = `${API_URL}api/ticket/helpdesk-access/all`;
      break;
    case 'Helpdesk-Vendor':
      url = `${API_URL}api/ticket/helpdesk-access/assigned/${username}`;
      break;
    default:
      url = `${API_URL}api/ticket/user-access/${username}`;
  }
  const response = await axios.get(url, { headers: headers(token) });
  return response.data;
};

// ── Fetch closed/withdrawn tickets ────────────────────────────────────────────
export const fetchClosedTickets = async (role, username, partnerCode, token) => {
  let url;
  switch (role) {
    case 'Admin':
      url = `${API_URL}api/ticket/closed-and-withdrawn-ticket/admin-access`;
      break;
    case 'Partner':
    case 'Orbis':
      url = `${API_URL}api/ticket/closed-and-withdrawn-ticket/user-access/${username}`;
      break;
    case 'Helpdesk':
      url = `${API_URL}api/ticket/closed-and-withdrawn-ticket/helpdesk-access`;
      break;
    case 'Helpdesk-Vendor':
      url = `${API_URL}api/ticket/closed-and-withdrawn-ticket/helpdesk-access/partner/${partnerCode}`;
      break;
    default:
      url = `${API_URL}api/ticket/closed-and-withdrawn-ticket/user-access/${username}`;
  }
  const response = await axios.get(url, { headers: headers(token) });
  return response.data;
};

// ── Fetch ticket updates/history ──────────────────────────────────────────────
export const fetchTicketUpdates = async (ticketId, token) => {
  const response = await axios.get(
    `${API_URL}api/ticket/admin-access/ticket-updates/${ticketId}`,
    { headers: headers(token) }
  );
  return response.data;
};

// ── Create ticket (multipart/form-data for file upload) ───────────────────────
export const createTicket = async (role, formData, token) => {
  let url;
  switch (role) {
    case 'Admin':
      url = `${API_URL}api/ticket/admin-access/ticket-form`;
      break;
    case 'Partner':
    case 'Orbis':
      url = `${API_URL}api/ticket/user-access/ticket-form`;
      break;
    case 'Helpdesk':
    case 'Helpdesk-Vendor':
      url = `${API_URL}api/ticket/helpdesk-access/ticket-form`;
      break;
    default:
      url = `${API_URL}api/ticket/user-access/ticket-form`;
  }
  const response = await axios.post(url, formData, {
    headers: {
      ...headers(token),
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// ── Update ticket (Admin / Helpdesk with files) ───────────────────────────────
export const updateTicket = async (role, ticketId, formData, token) => {
  let url;
  if (role === 'Admin') {
    url = `${API_URL}api/ticket/admin-access/update/${ticketId}`;
  } else if (role === 'Helpdesk' || role === 'Helpdesk-Vendor') {
    url = `${API_URL}api/ticket/helpdesk-access/update/${ticketId}`;
  } else {
    url = `${API_URL}api/ticket/${ticketId}`;
  }
  const response = await axios.put(url, formData, {
    headers: {
      ...headers(token),
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// ── Withdraw ticket ────────────────────────────────────────────────────────────
export const withdrawTicket = async (ticketId, token) => {
  const response = await axios.put(
    `${API_URL}api/ticket/withdraw/${ticketId}`,
    {},
    { headers: headers(token) }
  );
  return response.data;
};

// ── Fetch unassigned tickets (Helpdesk) ───────────────────────────────────────
export const fetchUnassignedTickets = async (token) => {
  const response = await axios.get(`${API_URL}api/ticket/assign-staff`, {
    headers: headers(token),
  });
  return response.data;
};

// ── Assign staff to ticket (Helpdesk) ────────────────────────────────────────
export const assignStaff = async (ticketId, payload, token) => {
  const response = await axios.put(
    `${API_URL}api/ticket/helpdesk-access/assign-staff/${ticketId}`,
    payload,
    { headers: headers(token) }
  );
  return response.data;
};
