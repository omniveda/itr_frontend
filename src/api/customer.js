import API from "./axios";

export const getCustomers = async () => {
  try {
    const response = await API.get("/customer");
    return response.data;
  } catch (error) {
    throw error.response.data.message || "Failed to fetch customers";
  }
};

export const updateCustomer = async (id, customerData) => {
  try {
    const response = await API.put(`/customer/${id}`, customerData);
    return response.data;
  } catch (error) {
    throw error.response.data.message || "Failed to update customer";
  }
};

export const sendCustomersToSubadmin = async (customerIds) => {
  try {
    const response = await API.post("/customer/send-to-subadmin", { customerIds });
    return response.data;
  } catch (error) {
    throw error.response.data.message || "Failed to send customers to subadmin";
  }
};

export const getSentCustomers = async () => {
  try {
    const response = await API.get("/customer/sent-to-subadmin");
    return response.data;
  } catch (error) {
    throw error.response.data.message || "Failed to fetch sent customers";
  }
};
