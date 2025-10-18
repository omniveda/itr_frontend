import React, { useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user'));
  const activeNav = location.pathname === '/' ? 'dashboard' : location.pathname === '/itr-application' ? 'itr' : location.pathname === '/customer' ? 'customer' : location.pathname === '/itr' ? 'itr-form' : location.pathname === '/customer-form' ? 'customer-form' : 'dashboard';

  // If no user (logged out), render minimal or empty navbar
  if (!user) {
    return (
      <nav className="fixed top-0 left-0 right-0 bg-white shadow-md py-4 px-8 flex justify-between items-center z-50">
        <div className="flex items-center gap-3">
          <img src="/favicon.ico" alt="Logo" className="w-10 h-10" />
          <span className="ml-3 font-bold text-xl text-purple-700">JAIN BANDHU ASSOCIATE</span>
        </div>
      </nav>
    );
  }

  // If logged in, render full navbars with active state and click handlers
  return (
    <div>
      {/* Top Navbar */}
      <nav className="fixed top-0 left-0 right-0 bg-white py-4 px-8 flex justify-between items-center z-50">
        <div className="flex items-center gap-3">
          <img src="/favicon.ico" alt="Logo" className="w-10 h-10" />
          <span className="ml-3 font-bold text-xl text-purple-700">JAIN BANDHU ASSOCIATE</span>
        </div>
        <div className="flex items-center gap-6">
          <span className="text-gray-700 font-medium">Welcome, {user.name}</span>
          <span className="text-gray-700 font-medium">Wallet Balance: <span className="text-green-600 font-bold">₹ {user.wbalance}</span></span>
          <button
            onClick={logout}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md font-medium transition duration-300 ease-in-out"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Vertical Sidebar */}
      <aside className="fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white text-black flex flex-col p-6 space-y-6 z-40">
        <button
          onClick={() => navigate('/')}
          className={`flex items-center gap-3 px-4 py-3 rounded-md transition ${
            activeNav === 'dashboard' ? 'bg-purple-900 text-white' : 'hover:bg-purple-800 hover:text-white'
          }`}
        >
          <i className="fas fa-tachometer-alt"></i>
          Dashboard
        </button>
        <button
          onClick={() => navigate('/itr-application')}
          className={`flex items-center gap-3 px-4 py-3 rounded-md transition ${
            activeNav === 'itr' ? 'bg-purple-900 text-white' : 'hover:bg-purple-800 hover:text-white'
          }`}
        >
          <i className="fas fa-file-alt"></i>
          ITR Application
        </button>
        <button
          onClick={() => navigate('/customer')}
          className={`flex items-center gap-3 px-4 py-3 rounded-md transition ${
            activeNav === 'customer' ? 'bg-purple-900 text-white' : 'hover:bg-purple-800 hover:text-white'
          }`}
        >
          <i className="fas fa-users"></i>
          Customer
        </button>
        <button
          onClick={() => navigate('/itr')}
          className={`flex items-center gap-3 px-4 py-3 rounded-md transition ${
            activeNav === 'itr-form' ? 'bg-purple-900 text-white' : 'hover:bg-purple-800 hover:text-white'
          }`}
        >
          <i className="fas fa-file-signature"></i>
          ITR Form Filling
        </button>
        <button
          onClick={() => navigate('/customer-form')}
          className={`flex items-center gap-3 px-4 py-3 rounded-md transition ${
            activeNav === 'customer-form' ? 'bg-purple-900 text-white' : 'hover:bg-purple-800 hover:text-white'
          }`}
        >
          <i className="fas fa-user-edit"></i>
          Customer Form Filling
        </button>
      </aside>

      {/* Spacer to prevent content being hidden under fixed navbar */}
      <div className="h-16"></div>
    </div>
  );
};

export default Navbar;
