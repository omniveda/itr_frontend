import axios from './axios';

export const processPayment = async (data) => {
  const response = await axios.post('/payment/process', data);
  return response.data;
};

export const completeRazorpayPayment = async (paymentIds, razorpayPaymentId, asstYears, razorpayOrderId, razorpaySignature) => {
  const response = await axios.post('/payment/complete-razorpay', {
    paymentIds,
    razorpayPaymentId,
    asstYears,
    razorpayOrderId,
    razorpaySignature
  });
  return response.data;
};

export const getPaymentHistory = async () => {
  const response = await axios.get('/payment/history');
  return response.data;
};

export const getWalletBalance = async () => {
  const response = await axios.get('/payment/wallet-balance');
  return response.data;
};

export const checkPaymentStatus = async (customerId) => {
  const response = await axios.get(`/payment/check-status/${customerId}`);
  return response.data;
};
export const getRazorpayHistory = async (page = 1, limit = 10, filters = {}) => {
  const response = await axios.get('/payment/razorpay-history', {
    params: { page, limit, ...filters }
  });
  return response.data;
};
