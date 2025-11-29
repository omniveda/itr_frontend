import React from 'react';

const DashboardView = ({ itrs, customers, walletBalance, user, openPaymentModal }) => {
    return (
        <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-file-alt"></i></div>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{itrs.length}</div>
                    <div className="text-gray-600 text-sm">Total ITR (Last 30 days)</div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-wallet"></i></div>
                    <div className="text-3xl font-bold text-gray-900 mb-1">₹ {user.wbalance}</div>
                    <div className="text-gray-600 text-sm mb-3">Wallet Balance</div>
                    <button
                        onClick={openPaymentModal}
                        className="bg-gradient-to-br from-blue-500 to-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:shadow-lg transition-shadow duration-300"
                    >
                        Pay Now
                    </button>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-users"></i></div>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{customers.length}</div>
                    <div className="text-gray-600 text-sm">Total Customers</div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl">
                    <div className="text-4xl mb-4 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"><i className="fas fa-exclamation-triangle"></i></div>
                    <div className="text-3xl font-bold text-gray-900 mb-1">12</div>
                    <div className="text-gray-600 text-sm">Due Customers (FY 2024-25)</div>
                </div>
            </div>
        </>
    );
};

export default DashboardView;
