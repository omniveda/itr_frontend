import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api/auth';

const Login = ({ onLogin }) => {
  const [usernameOrMobile, setUsernameOrMobile] = useState('');
  const [password, setPassword] = useState('');
  const [isSubadmin, setIsSubadmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await login(usernameOrMobile, password, isSubadmin);
      if (!isSubadmin && response.agent.isagent === 'unverified') {
        setMessage('Your account is not verified yet. Please wait for verification.');
        setLoading(false);
        return;
      }
      localStorage.setItem('token', response.token);
      onLogin(isSubadmin ? response.subadmin : response.agent);
      if (isSubadmin) {
        navigate('/subadmin');
      }
    } catch (error) {
      setMessage(error.message || error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-5">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6">{isSubadmin ? 'Subadmin Login' : 'Agent Login'}</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder={isSubadmin ? "Username" : "Mobile No."}
            value={usernameOrMobile}
            onChange={(e) => setUsernameOrMobile(e.target.value)}
            required
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <div className="mb-4 flex items-center">
            <input
              type="checkbox"
              id="subadmin-checkbox"
              checked={isSubadmin}
              onChange={() => setIsSubadmin(!isSubadmin)}
              className="mr-2"
            />
            <label htmlFor="subadmin-checkbox" className="text-gray-700 select-none cursor-pointer">Login as Subadmin</label>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-500 text-white p-3 rounded-lg hover:bg-blue-600"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        {message && <p className="mt-4 text-center text-red-500">{message}</p>}
        {!isSubadmin && (
          <>
            <div className="flex items-center mt-4">
              <hr className="flex-1 border-t border-gray-300" />
              <span className="px-2 text-gray-500">or</span>
              <hr className="flex-1 border-t border-gray-300" />
            </div>
            <div className='mt-4 text-center'>
              Don't have an account?
              <a href="/signup" className="text-blue-500 hover:underline"> Sign Up</a>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Login;
