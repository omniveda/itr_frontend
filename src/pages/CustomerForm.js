import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCustomer, createCustomerWithPayment, sendCustomersToSubadmin } from '../api/customer';
import { processPayment, completeRazorpayPayment, getWalletBalance } from '../api/payment';

const initialFormState = {
  name: '',
  father_name: '',
  dob: '',
  pan_number: '',
  adhar_number: '',
  account_number: '',
  bank_name: '',
  ifsc_code: '',
  tds_amount: '',
  itr_password: '',
  asst_year_3yr: '',
  income_type: '',
  mobile_no: '',
  mail_id: '',
  filling_type: '',
  last_ay_income: '',
  profile_photo: '',
  user_id: '',
  password: '',
  attachments_1: null,
  attachments_2: null,
  attachments_3: null,
  attachments_4: null,
  attachments_5: null,
  file_charge: '',
  income_slab: '',
  comment_box: '',
  customer_type: ''
};

export default function CustomerForm() {
  const [formData, setFormData] = useState(initialFormState);
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [walletBalance, setWalletBalance] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [showModal, setShowModal] = useState(false);
  const [previewFile, setPreviewFile] = useState('');
  const [previewType, setPreviewType] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // Load Razorpay script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    // Load wallet balance from user context (same as navbar)
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.wbalance !== undefined) {
      setWalletBalance(user.wbalance);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setFormData(prev => ({ ...prev, [name]: files[0] }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const validateStep = (step) => {
    if (step === 1) {
      return formData.name && formData.mobile_no && formData.pan_number;
    }
    if (step === 2) {
      // At least one attachment is required
      return formData.attachments_1 || formData.attachments_2 || formData.attachments_3 || formData.attachments_4 || formData.attachments_5;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    } else {
      setMessage('Please fill in all required fields.');
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleView = (file, num) => {
    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('image/') ? 'image' : 'pdf';
    setPreviewFile(url);
    setPreviewType(type);
    setShowModal(true);
  };

  const handleCancel = (num) => {
    setFormData(prev => ({ ...prev, [`attachments_${num}`]: null }));
  };

  const handleCloseModal = () => {
    if (previewFile) {
      URL.revokeObjectURL(previewFile);
    }
    setShowModal(false);
    setPreviewFile('');
    setPreviewType('');
  };



  const handlePayment = async () => {
    setLoading(true);
    setMessage('');

    // Process payment and create customer
    if (paymentMethod === 'wallet') {
      if (walletBalance < parseFloat(formData.file_charge || 0)) {
        setMessage('Insufficient wallet balance');
        setLoading(false);
        return;
      }
      try {
        const response = await createCustomerWithPayment(formData, paymentMethod);

        // Update local wallet balance after successful payment
        const newBalance = walletBalance - parseFloat(formData.file_charge || 0);
        setWalletBalance(newBalance);

        // Update user data in localStorage
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) {
          user.wbalance = newBalance;
          localStorage.setItem('user', JSON.stringify(user));
        }

        // Send customer to subadmin after successful payment
        if (response.customerId && formData.asst_year_3yr) {
          await sendCustomersToSubadmin([{ customerId: response.customerId, asstYear: formData.asst_year_3yr }]);
        }

        setMessage('Customer added successfully via wallet payment!');
        alert('Customer added successfully!');
        setTimeout(() => {
          navigate('/');
        }, 3000);
      } catch (error) {
        console.error('Payment processing failed:', error);
        setMessage(error.response?.data?.message || 'Failed to add customer and process payment');
      } finally {
        setLoading(false);
      }
    } else if (paymentMethod === 'razorpay') {
      // For Razorpay, we need to create customer first, then handle payment
      try {
        const customerResponse = await createCustomer(formData);
        const customerId = customerResponse.customerId;

        // Initiate payment to get payment IDs
        const paymentResponse = await processPayment({
          customerIds: [customerId],
          amount: parseFloat(formData.file_charge || 0),
          paymentMethod: 'razorpay'
        });
        const paymentIds = paymentResponse.paymentIds;

        // Initialize Razorpay payment
        const options = {
          key: 'YOUR_RAZORPAY_KEY_ID', // Replace with your Razorpay key
          amount: (parseFloat(formData.file_charge) || 0) * 100, // Amount in paisa
          currency: 'INR',
          name: 'ITR Filing Service',
          description: 'Customer Registration Payment',
          handler: async function (response) {
            try {
              // Complete Razorpay payment and send to subadmin
              await completeRazorpayPayment(paymentIds, response.razorpay_payment_id, formData.asst_year_3yr ? [formData.asst_year_3yr] : []);
              setMessage('Customer added successfully via Razorpay!');
              alert('Customer added successfully!');
              setTimeout(() => {
                navigate('/');
              }, 3000);
            } catch (error) {
              setMessage(error.response?.data?.message || 'Payment completion failed');
            } finally {
              setLoading(false);
            }
          },
          prefill: {
            name: formData.name,
            email: formData.mail_id,
            contact: formData.mobile_no
          },
          theme: {
            color: '#3399cc'
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
        setLoading(false); // Loading is handled in handler for Razorpay
      } catch (error) {
        setMessage(error.response?.data?.message || 'Failed to add customer');
        setLoading(false);
      }
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <>
            {/* Basic Information */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Basic Information</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Father Name</label>
              <input
                type="text"
                name="father_name"
                value={formData.father_name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
              <input
                type="date"
                name="dob"
                value={formData.dob}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">PAN Number *</label>
              <input
                type="text"
                name="pan_number"
                value={formData.pan_number}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Aadhaar Number</label>
              <input
                type="text"
                name="adhar_number"
                value={formData.adhar_number}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Mobile Number *</label>
              <input
                type="tel"
                name="mobile_no"
                value={formData.mobile_no}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email ID</label>
              <input
                type="email"
                name="mail_id"
                value={formData.mail_id}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Bank Details */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Bank Details</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
              <input
                type="text"
                name="account_number"
                value={formData.account_number}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
              <input
                type="text"
                name="bank_name"
                value={formData.bank_name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">IFSC Code</label>
              <input
                type="text"
                name="ifsc_code"
                value={formData.ifsc_code}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* ITR Details */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">ITR Details</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ITR Password</label>
              <input
                type="password"
                name="itr_password"
                value={formData.itr_password}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Assessment Year (3 years)</label>
              <input
                type="text"
                name="asst_year_3yr"
                value={formData.asst_year_3yr}
                onChange={handleChange}
                placeholder="e.g., 2021-22"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Income Type</label>
              <select
                name="income_type"
                value={formData.income_type}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select</option>
                <option value="Salary">Salary</option>
                <option value="Business">Business</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filling Type</label>
              <select
                name="filling_type"
                value={formData.filling_type}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select</option>
                <option value="NEW">NEW</option>
                <option value="RENEW">RENEW</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Last A.Y Income</label>
              <input
                type="number"
                name="last_ay_income"
                value={formData.last_ay_income}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Income Slab</label>
              <select
                name="income_slab"
                value={formData.income_slab}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select</option>
                <option value="0 TO 3 LAC">0 TO 3 LAC</option>
                <option value="3 TO 5 LAC">3 TO 5 LAC</option>
                <option value="5 TO 7 LAC">5 TO 7 LAC</option>
                <option value="7 TO 12 LAC">7 TO 12 LAC</option>
                <option value="12 LAC ABOVE">12 LAC ABOVE</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">TDS Amount</label>
              <input
                type="number"
                name="tds_amount"
                value={formData.tds_amount}
                onChange={handleChange}
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">File Charge</label>
              <input
                type="number"
                name="file_charge"
                value={formData.file_charge}
                onChange={handleChange}
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Customer Type</label>
              <select
                name="customer_type"
                value={formData.customer_type}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select</option>
                <option value="PRIME">PRIME</option>
                <option value="NON PRIME">NON PRIME</option>
              </select>
            </div>

            {/* Account Details */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Account Details</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">User Name</label>
              <input
                type="text"
                name="user_id"
                value={formData.user_id}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Profile Photo URL</label>
              <input
                type="url"
                name="profile_photo"
                value={formData.profile_photo}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Comments */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Comments</label>
              <textarea
                name="comment_box"
                value={formData.comment_box}
                onChange={handleChange}
                rows="4"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              ></textarea>
            </div>
          </>
        );
      case 2:
        return (
          <>
            {/* Attachments */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Document Attachments</h2>
              <p className="text-sm text-gray-600 mb-4">Please upload at least one document. Supported formats: PDF, JPG, PNG (Max 5MB each)</p>
            </div>

            {[1, 2, 3, 4, 5].map(num => (
              <div key={num}>
                <label className="block text-sm font-medium text-gray-700 mb-2">Attachment {num}</label>
                <input
                  type="file"
                  name={`attachments_${num}`}
                  onChange={handleChange}
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {formData[`attachments_${num}`] && (
                  <div className="mt-1 flex items-center space-x-2">
                    <p className="text-sm text-green-600">Selected: {formData[`attachments_${num}`].name}</p>
                    <button
                      type="button"
                      onClick={() => handleView(formData[`attachments_${num}`], num)}
                      className="bg-blue-500 text-white px-3 py-1 rounded-md text-xs hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancel(num)}
                      className="bg-red-500 text-white px-3 py-1 rounded-md text-xs hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </>
        );
      case 3:
        return (
          <>
            {/* Payment */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Payment</h2>
              <div className="bg-gray-50 p-4 rounded-md mb-4">
                <p className="text-lg font-medium">Total Amount: ₹{formData.file_charge || 0}</p>
                <p className="text-sm text-gray-600 mt-2">Choose your payment method below.</p>
              </div>

              {/* Payment Method Selection */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="wallet">Wallet Balance (₹{walletBalance.toFixed(2)})</option>
                  <option value="razorpay">Razorpay (Online Payment)</option>
                </select>
                {paymentMethod === 'wallet' && walletBalance < parseFloat(formData.file_charge || 0) && (
                  <p className="text-red-600 text-sm mt-1">Insufficient wallet balance</p>
                )}
              </div>
            </div>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-purple-100 min-h-screen p-5">
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-lg">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Add New Customer</h1>
          <button
            onClick={() => navigate('/')}
            className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Back to Home
          </button>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    currentStep >= step
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-300 text-gray-600'
                  }`}
                >
                  {step}
                </div>
                {step < 3 && (
                  <div
                    className={`w-16 h-1 mx-2 ${
                      currentStep > step ? 'bg-blue-500' : 'bg-gray-300'
                    }`}
                  ></div>
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-center mt-2">
            <span className="text-sm text-gray-600">
              {currentStep === 1 && 'Customer Details'}
              {currentStep === 2 && 'Document Upload'}
              {currentStep === 3 && 'Payment'}
            </span>
          </div>
        </div>

        {message && (
          <div className={`mb-4 p-4 rounded ${message.includes('success') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {message}
          </div>
        )}

        <form className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {renderStepContent()}

          <div className="md:col-span-2 flex justify-between">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={handlePrevious}
                className="bg-gray-500 text-white px-6 py-2 rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Previous
              </button>
            )}
            {currentStep < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 ml-auto"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePayment}
                disabled={loading}
                className="bg-green-500 text-white px-6 py-2 rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 ml-auto disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Pay Now'}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Modal for preview */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-full overflow-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold">Document Preview</h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                &times;
              </button>
            </div>
            <div className="flex justify-center">
              {previewType === 'image' ? (
                <img
                  src={previewFile}
                  alt="Document Preview"
                  className="max-w-full max-h-96 object-contain"
                />
              ) : (
                <iframe
                  src={previewFile}
                  width="100%"
                  height="600px"
                  title="PDF Preview"
                  className="border border-gray-300 rounded"
                ></iframe>
              )}
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
