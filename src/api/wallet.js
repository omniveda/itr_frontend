import API from "./axios";

// ===== AGENT WALLET APIs =====

// Get current wallet balance
export const getWalletBalance = async () => {
  try {
    const response = await API.get('wallet/agent/balance');
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || 'Failed to fetch wallet balance';
  }
};

// Get transaction history with pagination
export const getWalletTransactions = async (page = 1, limit = 10) => {
  try {
    const response = await API.get(`wallet/agent/transactions?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || 'Failed to fetch transactions';
  }
};

// Pay for ITR from wallet
export const payForITR = async (itrId, amount) => {
  try {
    const response = await API.post('/agent/pay-itr', { itrId, amount });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Failed to process payment' };
  }
};

// ===== SUPERADMIN WALLET APIs =====

// Recharge an agent's wallet
export const rechargeAgentWallet = async (agentId, amount, description = '') => {
  try {
    const response = await API.post('wallet/superadmin/recharge', { agentId, amount, description });
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || 'Failed to recharge wallet';
  }
};

// Get all agent wallets (superadmin)
export const getAllAgentWallets = async (page = 1, limit = 10) => {
  try {
    const response = await API.get(`wallet/superadmin/wallets?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || 'Failed to fetch agent wallets';
  }
};

// Get specific agent's transactions (superadmin)
export const getAgentWalletTransactions = async (agentId, page = 1, limit = 10) => {
  try {
    const response = await API.get(`/superadmin/wallet/${agentId}/transactions?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || 'Failed to fetch agent transactions';
  }
};
