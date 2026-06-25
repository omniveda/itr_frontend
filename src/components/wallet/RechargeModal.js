import React, { useState } from 'react';
import { IoMdClose } from 'react-icons/io';
import { rechargeAgentWallet } from '../../api/wallet';

const MAX_TOTAL_BALANCE = 50000;

export default function RechargeModal({ isOpen, onClose, agent, onRechargeSuccess }) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [addToDue, setAddToDue] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currentBalance = parseFloat(agent?.balance || agent?.wbalance || 0);
  const allowedRecharge = Math.max(0, MAX_TOTAL_BALANCE - currentBalance);

  const handleRecharge = async () => {
    const numAmount = parseFloat(amount);
    if (!amount || numAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (numAmount > allowedRecharge) {
      setError(`Maximum recharge allowed is ₹${allowedRecharge.toLocaleString()} to keep total balance under ₹${MAX_TOTAL_BALANCE.toLocaleString()}`);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const agentId = agent.agent_id || agent.id;
      const result = await rechargeAgentWallet(agentId, numAmount, description, addToDue);

      onRechargeSuccess(result);
      resetForm();
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Failed to recharge wallet');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setAmount('');
    setDescription('');
    setAddToDue(false);
    setError('');
  };

  if (!isOpen || !agent) return null;

  const numAmount = parseFloat(amount || 0);

  return (
    <div className="fixed inset-0 bg-black/60 px-2 backdrop-blur-sm transition-opacity duration-300 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl pb-6  shadow-2xl max-w-md w-full relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white hover:text-gray-200 transition-colors z-10"
        >
          <IoMdClose size={24} />
        </button>
        <h3 className="text-2xl font-bold rounded-xl mb-4  p-6 bg-[#7A306D] text-white ">Recharge Agent Wallet</h3>

        <div className="space-y-4 mb-6 mx-4 p-6" >
          {/* Agent Details */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Agent Name</p>
            <p className="font-semibold">{agent.name}</p>
            <p className="text-xs text-gray-500 mt-2">{agent.mail_id}</p>
          </div>

          {/* Current Balance */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Current Balance</p>
            <p className="text-2xl font-bold text-blue-600">₹ {currentBalance.toFixed(2)}</p>
          </div>

          {/* Amount Input */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Recharge Amount (₹)
              </label>
              <span className="text-[10px] font-bold text-orange-500 uppercase tracking-wider">
                Max Limit: ₹{allowedRecharge.toLocaleString()}
              </span>
            </div>
            <input
              type="number"
              value={amount}
              onChange={(e) => {
                let val = e.target.value;
                if (parseFloat(val) > allowedRecharge) {
                  val = allowedRecharge.toString();
                }
                setAmount(val);
              }}
              placeholder="Enter amount"
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${numAmount > allowedRecharge ? 'border-red-500 focus:ring-red-200' : 'border-gray-300 focus:ring-purple-600'
                }`}
              min="0"
              max={allowedRecharge}
              step="0.01"
              disabled={loading || allowedRecharge <= 0}
            />
          </div>

          {/* Description Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Monthly recharge"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-600"
              disabled={loading}
            />
          </div>

          {/* Add to Due Checkbox */}
          <div className="flex items-center gap-2 mt-2">
            <input
              type="checkbox"
              id="addToDue"
              checked={addToDue}
              onChange={(e) => setAddToDue(e.target.checked)}
              className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded cursor-pointer"
              disabled={loading}
            />
            <label htmlFor="addToDue" className="text-sm font-medium text-gray-700 select-none cursor-pointer">
              Add to Due Amount
            </label>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm font-medium animate-pulse">
              {error}
            </div>
          )}

          {/* New Balance Preview */}
          {amount && numAmount <= allowedRecharge && (
            <div className="bg-green-50 p-4 rounded-lg animate-in fade-in duration-300">
              <p className="text-sm text-gray-600 mb-1">Balance After Recharge</p>
              <p className="text-xl font-bold text-green-600">
                ₹ {(currentBalance + numAmount).toFixed(2)}
              </p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 px-6">
          <button
            onClick={() => {
              resetForm();
              onClose();
            }}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleRecharge}
            disabled={loading || !amount || numAmount <= 0 || numAmount > allowedRecharge}
            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Recharge'}
          </button>
        </div>
      </div>
    </div>
  );
}
