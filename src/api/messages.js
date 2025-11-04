import axios from './axios';

export const sendMessage = async (recipient_id, recipient_type, message) => {
  const response = await axios.post('/messages/send', {
    recipient_id,
    recipient_type,
    message
  });
  return response.data;
};

export const getSentMessages = async () => {
  const response = await axios.get('/messages/sent');
  return response.data;
};

export const getUnreadMessages = async (recipient_type, recipient_id) => {
  const response = await axios.get(`/messages/unread/${recipient_type}/${recipient_id}`);
  return response.data;
};

export const markMessageAsRead = async (messageId) => {
  const response = await axios.delete(`/messages/${messageId}`);
  return response.data;
};

export const getRecipients = async () => {
  const response = await axios.get('/messages/recipients');
  return response.data;
};
