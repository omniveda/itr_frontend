import axios from './axios';

export const getAgentPermissions = async () => {
  const response = await axios.get('/agent/permissions');
  return response.data;
};
