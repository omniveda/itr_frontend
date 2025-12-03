import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api/auth';
// import loginImage from '../Assets/login/login.png';
import loginImage from '../Assets/jba-logo.png';

const Login = ({ onLogin }) => {
  const [usernameOrMobile, setUsernameOrMobile] = useState('');
  const [password, setPassword] = useState('');
  const [isSubadmin, setIsSubadmin] = useState(false);
  const [isCA, setIsCA] = useState(false);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      console.log('Login attempt:', { 
        username: usernameOrMobile, 
        isSubadmin, 
        isCA 
      });
      const response = await login(usernameOrMobile, password, isSubadmin, isCA, isSuperadmin);
      if (!isSubadmin && !isCA && !isSuperadmin && response.agent.isagent === 'unverified') {
        setMessage('Your account is not verified yet. Please wait for verification.');
        setLoading(false);
        return;
      }
      localStorage.setItem('token', response.token);

      // Store the appropriate user data based on login type
      if (isSuperadmin) {
        onLogin(response.superadmin, response.token);
        navigate('/superadmin');
      } else if (isSubadmin) {
        onLogin(response.subadmin, response.token);
        navigate('/subadmin/customers');
      } else if (isCA) {
        onLogin(response.ca, response.token);
        navigate('/ca');
      } else {
        onLogin(response.agent, response.token);
        navigate('/itr-application');
      }
    } catch (error) {
      setMessage(error.message || error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-purple-100 flex items-center justify-center p-5">
      <div className="bg-white rounded-2xl shadow-lg flex max-w-4xl w-full">
        {/* Left side with image and welcome text */}
        <div className="w-1/2 p-10 bg-white rounded-l-2xl flex flex-col items-center justify-center">
          <img src={loginImage} alt="Login Illustration" className="w-64 h-64 object-contain" />
          <h2 className="text-2xl font-bold mt-6">Welcome Back !</h2>
          <p className="text-gray-600 mt-2 text-center px-4">
            Log in and enjoy our services.
          </p>
        </div>
        {/* Right side with form */}
        <div className="w-1/2 p-10 bg-white rounded-r-2xl flex flex-col justify-center">
          <h2 className="text-3xl font-bold mb-6 text-center text-black">Login</h2>
          <form onSubmit={handleSubmit}>
            <label className="block text-purple-700 mb-1">Username</label>
            <input
              type="text"
              placeholder={isSubadmin || isCA || isSuperadmin ? "Username" : "Mobile No."}
              value={usernameOrMobile}
              onChange={(e) => setUsernameOrMobile(e.target.value)}
              required
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <label className="block text-purple-700 mb-1">Password</label>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <div className="mb-4 space-y-2">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="superadmin-checkbox"
                  checked={isSuperadmin}
                  onChange={(e) => {
                    setIsSuperadmin(e.target.checked);
                    if (e.target.checked) {
                      setIsSubadmin(false);
                      setIsCA(false);
                    }
                  }}
                  className="mr-2"
                />
                <label htmlFor="superadmin-checkbox" className="text-gray-700 select-none cursor-pointer">
                  Login as Superadmin
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="subadmin-checkbox"
                  checked={isSubadmin}
                  onChange={(e) => {
                    setIsSubadmin(e.target.checked);
                    if (e.target.checked) {
                      setIsCA(false);
                      setIsSuperadmin(false);
                    }
                  }}
                  className="mr-2"
                />
                <label htmlFor="subadmin-checkbox" className="text-gray-700 select-none cursor-pointer">
                  Login as Subadmin
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="ca-checkbox"
                  checked={isCA}
                  onChange={(e) => {
                    setIsCA(e.target.checked);
                    if (e.target.checked) {
                      setIsSubadmin(false);
                      setIsSuperadmin(false);
                    }
                  }}
                  className="mr-2"
                />
                <label htmlFor="ca-checkbox" className="text-gray-700 select-none cursor-pointer">
                  Login as CA
                </label>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-purple-700 text-white p-3 rounded-lg hover:bg-purple-800 transition duration-300"
            >
              {loading ? 'Logging in...' : 'LOGIN'}
            </button>
          </form>
          {message && <p className="mt-4 text-center text-red-500">{message}</p>}
          {!isSubadmin && !isCA && !isSuperadmin && (
            <div className='mt-6 text-center text-gray-700'>
              Don't have an account?{' '}
              <a href="/signup" className="text-purple-700 hover:underline font-semibold">Sign Up</a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
