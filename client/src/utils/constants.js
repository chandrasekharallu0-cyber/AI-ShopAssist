/**
 * utils/constants.js — Application-wide constants
 */

export const ESCALATION_CATEGORIES = {
  missing_knowledge: 'Missing Knowledge',
  refund_dispute: 'Refund Dispute',
  payment_failure: 'Payment Failure',
  damaged_product: 'Damaged Product',
  missing_order: 'Missing Order',
  user_requested: 'User Requested',
  repeated_failure: 'Repeated Failure',
  sensitive_complaint: 'Sensitive Complaint',
  unauthorized_order: 'Unauthorized Order',
};

export const TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const TICKET_STATUSES = ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'];

export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_CHAT_HISTORY = 20; // messages to send to AI for context
