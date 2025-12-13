import React, { useState } from 'react';
import { payForITR } from '../../api/wallet';

export default function ITRPaymentModal({ isOpen, onClose, itr, currentBalance, onPaymentSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePayment = async () => {
    if (!itr || !itr.id) {
      setError('Invalid ITR data');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const paymentAmount = itr.amount || 0;
      const result = await payForITR(itr.id, paymentAmount);
      
      onPaymentSuccess(result);
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : err.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !itr) return null;

  const paymentAmount = itr.amount || 0;
  const balanceAfterPayment = currentBalance - paymentAmount;
  const hasInsufficientBalance = currentBalance < paymentAmount;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full mx-4 p-6">
        <h3 className="text-xl font-bold mb-4">Confirm ITR Payment</h3>
        
        <div className="space-y-4 mb-6">
          {/* ITR Details */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Assessment Year</p>
            <p className="font-semibold">{itr.asst_year || 'N/A'}</p>
          </div>

          {/* Payment Amount */}
          <div className="bg-purple-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Payment Amount</p>
            <p className="text-2xl font-bold text-purple-600">₹ {parseFloat(paymentAmount).toFixed(2)}</p>
          </div>

          {/* Balance Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-xs text-gray-600 mb-1">Current Balance</p>
              <p className="font-semibold text-blue-600">₹ {parseFloat(currentBalance).toFixed(2)}</p>
            </div>
            <div className={`p-4 rounded-lg ${balanceAfterPayment >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
              <p className="text-xs text-gray-600 mb-1">Balance After</p>
              <p className={`font-semibold ${balanceAfterPayment >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ₹ {parseFloat(balanceAfterPayment).toFixed(2)}
              </p>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Insufficient Balance Warning */}
          {hasInsufficientBalance && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              ⚠️ Insufficient wallet balance. Please recharge your wallet first.
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handlePayment}
            disabled={loading || hasInsufficientBalance}
            className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Confirm Payment'}
          </button>
        </div>
      </div>
    </div>
  );
}
