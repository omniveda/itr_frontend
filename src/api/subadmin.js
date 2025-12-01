import API from "./axios";
// Fetch all CAs
export const getAllCAs = async () => {
  try {
    const response = await API.get('/ca');
    return response.data;
  } catch (error) {
    throw (error.response?.data?.message) || 'Failed to fetch CAs';
  }
};

// Assign CA to a customer
export const assignCA = async ({ customer_id, subadmin_id, agent_id, ca_id }) => {
  try {
    const response = await API.post('/ca/assign', { customer_id, subadmin_id, agent_id, ca_id });
    return response.data;
  } catch (error) {
    throw (error.response?.data?.message) || 'Failed to assign CA';
  }
};

// Get assigned CA for a customer
export const getAssignedCA = async (customer_id) => {
  try {
    const response = await API.get(`/ca/assigned/${customer_id}`);
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) return null;
    throw (error.response?.data?.message) || 'Failed to fetch assigned CA';
  }
};

export const getSentCustomers = async () => {
  try {
    const token = localStorage.getItem('token');
    const response = await API.get("/subadmin/sent-customers", {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  } catch (error) {
    throw (error.response?.data?.message) || "Failed to fetch sent customers";
  }
};

export const getAssignedITRs = async () => {
  const response = await API.get('/api/assigned-itrs');
  return response.data;
};

export const getSubadminPermissions = async () => {
  try {
    const response = await API.get('/subadmin/permissions');
    return response.data;
  } catch (error) {
    throw (error.response?.data?.message) || 'Failed to fetch subadmin permissions';
  }
};

export const getCustomersITR = async () => {
  try {
    const response = await API.get('/subadmin/customers-itr');
    return response.data;
  } catch (error) {
    throw (error.response?.data?.message) || 'Failed to fetch customers ITR';
  }
};

export const toggleAgentEdit = async (itrId) => {
  try {
    const response = await API.put(`/subadmin/toggle-agentedit/${itrId}`);
    return response.data;
  } catch (error) {
    throw (error.response?.data?.message) || 'Failed to toggle agent edit';
  }
};

export const assignCAtoITR = async (customerId, caId) => {
  try {
    const response = await API.put(`/subadmin/assign-ca/${customerId}`, { caId });
    return response.data;
  } catch (error) {
    throw (error.response?.data?.message) || 'Failed to assign CA to ITR';
  }
};
