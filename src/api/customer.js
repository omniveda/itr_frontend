import API from "./axios";

export const getCustomers = async () => {
  try {
    const response = await API.get("/customer");
    return response.data;
  } catch (error) {
    throw error.response.data.message || "Failed to fetch customers";
  }
};

export const createCustomer = async (customerData) => {
  try {
    const response = await API.post("/customer", customerData);
    return response.data;
  } catch (error) {
    throw error.response.data.message || "Failed to create customer";
  }
};

export const createCustomerWithPayment = async (customerData, paymentMethod) => {
  try {
    const response = await API.post("/customer/with-payment", { ...customerData, paymentMethod });
    return response.data;
  } catch (error) {
    throw error.response.data.message || "Failed to create customer with payment";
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

export const sendCustomersToSubadmin = async (customersWithYears) => {
  try {
    const response = await API.post("/customer/send-to-subadmin", { customersWithYears });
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
