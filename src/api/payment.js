import axios from './axios';

export const processPayment = async (data) => {
  const response = await axios.post('/payment/process', data);
  return response.data;
};

export const completeRazorpayPayment = async (paymentIds, razorpayPaymentId, asstYears) => {
  const response = await axios.post('/payment/complete-razorpay', {
    paymentIds,
    razorpayPaymentId,
    asstYears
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
