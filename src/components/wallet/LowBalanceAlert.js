import React from 'react';
import { MdWarningAmber } from 'react-icons/md';

export default function LowBalanceAlert({ balance, threshold = 1000, onTopUpClick }) {
  if (balance >= threshold) return null;

  return (
    <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-lg mb-4">
      <div className="flex items-start gap-3">
        <MdWarningAmber className="text-amber-600 text-xl mt-0.5" />
        <div className="flex-1">
          <h4 className="font-semibold text-amber-900 mb-1">Low Wallet Balance</h4>
          <p className="text-sm text-amber-800 mb-3">
            Your wallet balance is low (₹ {parseFloat(balance).toFixed(2)}). 
            Consider recharging to avoid payment issues.
          </p>
          {onTopUpClick && (
            <button
              onClick={onTopUpClick}
              className="text-sm font-semibold text-amber-700 hover:text-amber-900 underline"
            >
              Recharge Wallet →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
