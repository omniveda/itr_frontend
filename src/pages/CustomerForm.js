import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCustomer, createCustomerWithPayment, sendCustomersToSubadmin, checkDuplicatePan } from '../api/customer';
import { processPayment, completeRazorpayPayment, getWalletBalance } from '../api/payment';
import { getCustomerFormFieldsPublic } from '../api/superadmin';
import { ImBin } from "react-icons/im";
import axios from 'axios';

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
  attachments_6: null,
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
  const [customerFormFields, setCustomerFormFields] = useState([]);
  const [agentinfo, setAgentInfo] = useState({});
  const [feesCharge, setFeesCharge] = useState('');
  const [panError, setPanError] = useState('');
  const navigate = useNavigate();

  // Memoize blob URLs for attachments to prevent repeated creation
  const attachmentUrls = useMemo(() => {
    const urls = {};
    for (let i = 1; i <= 6; i++) {
      const file = formData[`attachments_${i}`];
      if (file) {
        urls[`attachments_${i}`] = URL.createObjectURL(file);
      } else {
        urls[`attachments_${i}`] = null;
      }
    }
    return urls;
  }, [formData.attachments_1, formData.attachments_2, formData.attachments_3, formData.attachments_4, formData.attachments_5, formData.attachments_6]);

  // Cleanup blob URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(attachmentUrls).forEach(url => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, [attachmentUrls]);

  useEffect(() => {
    const response = localStorage.getItem('user');
    const user = JSON.parse(response);
    setAgentInfo(user);
    setFormData(prev => ({ ...prev, file_charge: user.file_charge || 0 }));
  })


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


    // Fetch customer form fields settings
    const fetchFormFields = async () => {
      try {
        const fields = await getCustomerFormFieldsPublic();
        // Sort fields: pan_number first
        const sortedFields = fields.sort((a, b) => {
          if (a.field_name === 'pan_number') return -1;
          if (b.field_name === 'pan_number') return 1;
          return 0;
        });
        setCustomerFormFields(sortedFields);
      } catch (error) {
        console.error('Error fetching customer form fields:', error);
      }
    };
    fetchFormFields();
  }, []);

  const handleChange = (e) => {
    let { name, value, files } = e.target;

    if (files) {
      setFormData(prev => ({ ...prev, [name]: files[0] }));
    } else {
      // Input Validation
      if (name === 'pan_number') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      } else if (name === 'ifsc_code') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
      } else if (name === 'adhar_number') {
        value = value.replace(/[^0-9]/g, '').slice(0, 12);
      } else if (name === 'mobile_no') {
        value = value.replace(/[^0-9]/g, '').slice(0, 10);
      }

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

  const handlePanBlur = async () => {
    if (formData.pan_number && formData.pan_number.length === 10) {
      try {
        const result = await checkDuplicatePan(formData.pan_number);
        if (result.exists) {
          setPanError('This PAN number is already registered.');
          setMessage('This PAN number is already registered.');
        } else {
          setPanError('');
          if (message === 'This PAN number is already registered.') setMessage('');
        }
      } catch (error) {
        console.error('Error checking PAN:', error);
      }
    }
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

  const [penaltyAmount, setPenaltyAmount] = useState(0);

  useEffect(() => {
    const calculateLateFee = async () => {
      const baseCharge = parseFloat(agentinfo.file_charge) || 0;
      let totalCharge = baseCharge;

      // Basic late fee based on AY
      if (formData.asst_year_3yr === '2023-24') {
        totalCharge += 0;
      } else if (formData.asst_year_3yr === '2024-25') {
        totalCharge += 0;
      }

      // Check for additional penalty from Ratecard
      if (formData.income_slab && formData.asst_year_3yr) {
        try {
          const token = localStorage.getItem('token');
          const response = await axios.post('http://localhost:3000/ratecard/check-penalty', {
            income_slab: formData.income_slab,
            assessment_year: formData.asst_year_3yr
          }, {
            headers: { 'Authorization': `Bearer ${token}` }
          });

          const penalty = parseFloat(response.data.penalty_amount) || 0;
          setPenaltyAmount(penalty);
          totalCharge += penalty;
        } catch (error) {
          console.error('Error checking penalty:', error);
          setPenaltyAmount(0);
        }
      } else {
        setPenaltyAmount(0);
      }

      setFeesCharge(totalCharge);
      setFormData(prev => ({ ...prev, file_charge: totalCharge }));
    };

    calculateLateFee();
  }, [formData.asst_year_3yr, formData.income_slab, agentinfo.file_charge]);



  const handlePayment = async () => {
    setLoading(true);
    setMessage('');

    // Process payment and create customer
    if (paymentMethod === 'wallet') {
      if (walletBalance < parseFloat(feesCharge || 0)) {
        setMessage('Insufficient wallet balance');
        setLoading(false);
        return;
      }
      try {
        await (formData.file_charge = feesCharge);
        const response = await createCustomerWithPayment(formData, paymentMethod);

        // Update local wallet balance after successful payment
        const newBalance = walletBalance - parseFloat(feesCharge || 0);
        setWalletBalance(newBalance);

        // Update user data in localStorage
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) {
          user.wbalance = newBalance;
          localStorage.setItem('user', JSON.stringify(user));
        }

        // Send customer to subadmin after successful payment
        if (response.customerId && formData.asst_year_3yr) {
          await sendCustomersToSubadmin([{ customerId: response.customerId, asstYear: formData.asst_year_3yr, formData: formData }]);
        }

        setMessage('Customer added successfully via wallet payment!');
        alert('Customer added successfully!');
        setTimeout(() => {
          window.location.href = '/itr-application'
        }, 1000);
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
    // Helper function to render a field based on its settings
    const renderField = (field) => {
      const fieldName = field.field_name;
      const isRequired = field.is_required;
      const isRecommended = field.is_recommended;
      const label = field.field_label;
      const type = field.field_type;

      // Skip if neither required nor recommended
      if (!isRequired && !isRecommended) return null;

      let inputElement;
      let required = isRequired;

      switch (type) {
        case 'text':
        case 'email':
        case 'tel':
        case 'password':
        case 'url':
        case 'number':
          inputElement = (
            <>
              <input
                type={type}
                name={fieldName}
                value={formData[fieldName] || ''}
                onChange={handleChange}
                onBlur={fieldName === 'pan_number' ? handlePanBlur : undefined}
                className={`w-full px-3 py-2 border bg-gray-200 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${fieldName === 'pan_number' && panError ? 'border-red-500 ring-2 ring-red-500' : ''}`}
                required={required}
                step={type === 'number' ? '0.01' : undefined}
              />
              {fieldName === 'pan_number' && panError && <p className="text-red-500 text-xs mt-1">{panError}</p>}
            </>
          );
          break;
        case 'date':
          inputElement = (
            <input
              type="date"
              name={fieldName}
              value={formData[fieldName] || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-gray-200 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required={required}
            />
          );
          break;
        case 'select':
          let options = [];
          if (fieldName === 'income_type') {
            options = [
              { value: '', label: 'Select' },
              { value: 'Salary', label: 'Salary' },
              { value: 'Business', label: 'Business' }
            ];
          } else if (fieldName === 'filling_type') {
            options = [
              { value: '', label: 'Select' },
              { value: 'NEW', label: 'NEW' },
              { value: 'RENEW', label: 'RENEW' }
            ];
          } else if (fieldName === 'income_slab') {
            options = [
              { value: '', label: 'Select' },
              { value: '0 TO 3 LAC', label: '0 TO 3 LAC' },
              { value: '3 TO 5 LAC', label: '3 TO 5 LAC' },
              { value: '5 TO 7 LAC', label: '5 TO 7 LAC' },
              { value: '7 TO 12 LAC', label: '7 TO 12 LAC' },
              { value: '12 LAC ABOVE', label: '12 LAC ABOVE' }
            ];
          } else if (fieldName === 'customer_type') {
            options = [
              { value: '', label: 'Select' },
              { value: 'PRIME', label: 'PRIME' },
              { value: 'NON PRIME', label: 'NON PRIME' }
            ];
          }
          inputElement = (
            <select
              name={fieldName}
              value={formData[fieldName] || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border bg-gray-200 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required={required}
            >
              {options.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          );
          break;
        case 'textarea':
          inputElement = (
            <textarea
              name={fieldName}
              value={formData[fieldName] || ''}
              onChange={handleChange}
              rows="4"
              className="w-full px-3 py-2 border bg-gray-200 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required={required}
            />
          );
          break;
        default:
          return null;
      }

      return (
        <div key={fieldName}>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {label} {required ? '*' : isRecommended ? '(Recommended)' : ''}
          </label>
          {inputElement}
        </div>
      );
    };

    switch (currentStep) {
      case 1:
        return (
          <>
            {/* Basic Information */}
            <div className="md:col-span-3">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Basic Information</h2>
            </div>

            {/* Render fields dynamically based on settings */}
            {customerFormFields.map(field => renderField(field))}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Assessment Year</label>
              <select
                name="asst_year_3yr"
                value={formData.asst_year_3yr || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border bg-gray-200 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Assessment Year</option>
                <option value="2023-24">2023-24</option>
                <option value="2024-25">2024-25</option>
                <option value="2025-26">2025-26</option>
              </select>
            </div>
            {/* File Charge - readonly */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">File Charge</label>
              <input
                type="number"
                name="file_charge"
                value={feesCharge || ''}
                readOnly
                className="w-full px-3 py-2 border bg-gray-200 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                step="0.01"
              />
              {penaltyAmount > 0 && (
                <p className="text-red-500 text-sm mt-1">
                  {agentinfo.file_charge} + {penaltyAmount}(Includes a penalty of ₹{penaltyAmount} due to late filing.)
                </p>
              )}
            </div>


            {/* Comments - always show if recommended or required */}
            {customerFormFields.find(f => f.field_name === 'comment_box' && (f.is_required || f.is_recommended)) && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Comments {customerFormFields.find(f => f.field_name === 'comment_box')?.is_required ? '*' : '(Recommended)'}
                </label>
                <textarea
                  name="comment_box"
                  value={formData.comment_box}
                  onChange={handleChange}
                  rows="4"
                  className="w-full px-3 py-2 border bg-gray-200 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required={customerFormFields.find(f => f.field_name === 'comment_box')?.is_required}
                />
              </div>
            )}
          </>
        );
      case 2:
        return (
          <>
            {/* Attachments */}
            <div className="md:col-span-3">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Document Attachments</h2>
              <p className="text-sm text-gray-600 mb-4">Please upload at least one document. Supported formats: PDF, JPG, PNG (Max 5MB each)</p>
            </div>

            {[1, 2, 3, 4, 5, 6].map(num => {
              const labels = {
                1: 'PAN card',
                2: 'Aadhar card',
                3: 'passbook'
              };
              const label = labels[num] || `Attachment ${num}`;
              return (
                <div key={num}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
                  <input
                    type="file"
                    name={`attachments_${num}`}
                    onChange={handleChange}
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {formData[`attachments_${num}`] && (
                    <div className="mt-1 flex items-center space-x-2">
                      {formData[`attachments_${num}`].type.startsWith('image/') ? (
                        <img
                          src={attachmentUrls[`attachments_${num}`]}
                          alt={formData[`attachments_${num}`].name}
                          className="w-[235px] h-[235px] object-cover cursor-pointer shadow-md border border-gray-300 rounded"
                          onClick={() => handleView(formData[`attachments_${num}`], num)}
                        />
                      ) : (
                        <div
                          onClick={() => handleView(formData[`attachments_${num}`], num)}
                          className="cursor-pointer flex items-center space-x-2"
                        >
                          <iframe
                            src={attachmentUrls[`attachments_${num}`]}
                            className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                            title="PDF Preview"
                          ></iframe>
                          <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1  bg-blue-500'>PDF</p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCancel(num)}
                        className="bg-red-500 text-white px-3 py-1 rounded-md text-xs hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        <ImBin className='w-[20px] h-[20px]' />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        );
      case 3:
        return (
          <>
            {/* Payment */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Payment</h2>
              <div className="bg-gray-50 p-4 rounded-md mb-4">
                <p className="text-lg font-medium">Total Amount: ₹{feesCharge || 0}</p>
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
                {paymentMethod === 'wallet' && walletBalance < parseFloat(agentinfo.file_charge || 0) && (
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
      <div className="max-w-7xl ml-64 mx-auto bg-white p-8 rounded-xl shadow-lg">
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
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${currentStep >= step
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-300 text-gray-600'
                    }`}
                >
                  {step}
                </div>
                {step < 3 && (
                  <div
                    className={`w-16 h-1 mx-2 ${currentStep > step ? 'bg-blue-500' : 'bg-gray-300'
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

        <form className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {renderStepContent()}

          <div className="md:col-span-3 flex justify-between">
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
