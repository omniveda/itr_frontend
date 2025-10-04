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
