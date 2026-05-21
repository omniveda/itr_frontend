import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api/auth';
// import loginImage from '../Assets/login/login.png';
import loginImage from '../Assets/jba-logo.png';

const Login = ({ onLogin }) => {
  const [usernameOrMobile, setUsernameOrMobile] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      console.log('Login attempt:', { username: usernameOrMobile });
      const response = await login(usernameOrMobile, password);

      localStorage.setItem('token', response.token);

      // Store the appropriate user data and navigate based on login type returned from backend
      if (response.superadmin) {
        await onLogin(response.superadmin, response.token);
        navigate('/superadmin');
      } else if (response.subadmin) {
        await onLogin(response.subadmin, response.token);
        navigate('/subadmin/customers');
      } else if (response.ca) {
        await onLogin(response.ca, response.token);
        navigate('/ca');
      } else {
        // Agent login
        if (response.agent.isagent === 'unverified') {
          setMessage('Your account is not verified yet. Please wait for verification.');
          setLoading(false);
          return;
        }
        await onLogin(response.agent, response.token);
        window.location.href = '/itr-application';
      }
    } catch (error) {
      setMessage(error.message || error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-purple-100 flex items-center justify-center p-4 md:p-5">
      <div className="bg-white rounded-2xl shadow-lg flex flex-col md:flex-row max-w-4xl w-full overflow-hidden">
        {/* Left side with image and welcome text */}
        <div className="w-full md:w-1/2 p-6 md:p-10 bg-purple-50 md:bg-white flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-gray-100">
          <img onClick={() => navigate('/landing')} src={loginImage} alt="Login Illustration" className="w-32 h-32 md:w-64 md:h-64 cursor-pointer object-contain mb-4 md:mb-0" />
          <h2 className="text-xl md:text-2xl font-bold mt-2 md:mt-6 text-purple-900">Welcome Back !</h2>
          <p className="text-gray-600 mt-2 text-center text-sm md:text-base px-4">
            Log in and enjoy our services.
          </p>
        </div>
        {/* Right side with form */}
        <div className="w-full md:w-1/2 p-6 md:p-10 bg-white flex flex-col justify-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center text-gray-800">Login</h2>
          <form onSubmit={handleSubmit}>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Username/Mobile No.</label>
            <input
              type="text"
              placeholder="Username or 10-digit Mobile No."
              value={usernameOrMobile}
              onChange={(e) => setUsernameOrMobile(e.target.value)}
              required
              className={`w-full p-3 mb-4 bg-gray-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm ${!usernameOrMobile ? 'border-gray-300 ring-1 ring-gray-300' : 'border-gray-200'}`}
            />
            <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
            <div className="relative mb-4">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={`w-full p-3 bg-gray-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm pr-10 ${!password ? 'border-gray-300 ring-1 ring-gray-300' : 'border-gray-200'}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 transition-colors"
                tabIndex="-1"
              >
                <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white p-3 rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-70 mt-2"
            >
              {loading ? 'Logging in...' : 'LOGIN'}
            </button>
          </form>
          {message && <p className="mt-4 text-center text-red-500 text-sm font-medium bg-red-50 p-2 rounded-lg">{message}</p>}

          <div className='mt-6 text-center text-gray-600 text-sm'>
            Don't have an account?{' '}
            <a href="/signup" className="text-purple-700 hover:text-purple-900 font-bold transition-colors">Sign Up</a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
