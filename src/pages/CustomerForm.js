import React, { useState, useEffect, useMemo, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCustomer, createCustomerWithPayment, sendCustomersToSubadmin, checkDuplicatePan } from '../api/customer';
import { processPayment, completeRazorpayPayment, getWalletBalance } from '../api/payment';
import { getCustomerFormFieldsPublic } from '../api/superadmin';
import { ImBin } from "react-icons/im";
import API from '../api/axios';
import { AuthContext } from '../context/AuthContext';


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
  const [dobError, setDobError] = useState('');
  const [showValidationPopup, setShowValidationPopup] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const { isCollapsed } = useContext(AuthContext);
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

  const maxDobDate = useMemo(() => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 18);
    return date.toISOString().split('T')[0];
  }, []);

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
    if (response) {
      const user = JSON.parse(response);
      setAgentInfo(user);
      setFormData(prev => ({ ...prev, file_charge: user.file_charge || 0 }));
    }
  }, []);


  useEffect(() => {
    // Load wallet balance from user context (same as navbar)
    const userJson = localStorage.getItem('user');
    if (userJson) {
      const user = JSON.parse(userJson);
      if (user.wbalance !== undefined) {
        setWalletBalance(user.wbalance);
      }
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
      if (name === 'name' || name === 'father_name') {
        value = value.replace(/[^a-zA-Z\s]/g, '');
      } else if (name === 'pan_number') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      } else if (name === 'ifsc_code') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
      } else if (name === 'adhar_number') {
        value = value.replace(/[^0-9]/g, '').slice(0, 12);
      } else if (name === 'mobile_no') {
        value = value.replace(/[^0-9]/g, '').slice(0, 10);
      } else if (name === 'account_number') {
        value = value.replace(/[^0-9]/g, '');
      } else if (name === 'bank_name') {
        value = value.replace(/[^a-zA-Z\s]/g, '');
      }

      setFormData(prev => ({ ...prev, [name]: value }));

      // Real-time PAN Validation at 10 characters
      if (name === 'pan_number' && value.length === 10) {
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
        if (!panRegex.test(value)) {
          triggerValidationPopup('Invalid PAN format! Must be alphanumeric (e.g., ABCDE1234F).');
        } else {
          // Check for duplicate on server
          checkDuplicatePan(value).then(result => {
            if (result.exists) {
              setPanError('This PAN number is already registered.');
              triggerValidationPopup('This PAN number is already registered.');
            } else {
              setPanError('');
            }
          }).catch(err => console.error('Error checking PAN:', err));
        }
      }

      // Real-time Email Validation (basic format check after '@')
      if (name === 'mail_id' && value.length > 5 && value.includes('@') && value.includes('.')) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
          // We wait for onBlur or a more complete check to avoid annoying the user mid-type
          // but for now let's just keep the state ready and not trigger popup mid-type unless requested.
        }
      }

      if (name === 'dob') {
        const parts = value.split('-');
        if (parts[0] && parts[0].length > 4) {
          parts[0] = parts[0].slice(0, 4);
          value = parts.join('-');
          setFormData(prev => ({ ...prev, [name]: value }));
        }
        if (value && !isEighteenOrOlder(value)) {
          setDobError('Age must be 18 years or older.');
        } else {
          setDobError('');
        }
      }
    }
  };

  const isEighteenOrOlder = (dobString) => {
    if (!dobString) return false;
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 18;
  };

  const triggerValidationPopup = (message) => {
    setValidationMessage(message);
    setShowValidationPopup(true);
    setTimeout(() => {
      setShowValidationPopup(false);
    }, 4000); // Hide after 4 seconds
  };

  const step1Errors = useMemo(() => {
    const errors = [];
    const { name, mobile_no, pan_number, adhar_number, account_number, mail_id, dob, asst_year_3yr } = formData;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

    if (!name) errors.push("Name is required.");
    else if (name.length < 2) errors.push("Name must be at least 2 characters.");

    if (!pan_number) errors.push("PAN Number is required.");
    else if (pan_number.length !== 10) errors.push("PAN Number must be exactly 10 characters.");
    else if (!panRegex.test(pan_number)) errors.push("PAN Number must be alphanumeric (e.g., ABCDE1234F).");
    else if (panError) errors.push(panError);

    if (!adhar_number) errors.push("Aadhaar Number is required.");
    else if (adhar_number.length !== 12) errors.push("Aadhaar Number must be exactly 12 digits.");

    if (!account_number) errors.push("Account Number is required.");
    else if (account_number.length < 8) errors.push("Account Number must be at least 8 digits.");

    if (!mobile_no) errors.push("Mobile Number is required.");
    else if (mobile_no.length !== 10) errors.push("Mobile Number must be exactly 10 digits.");

    if (!mail_id) errors.push("Email ID is required.");
    else if (!emailRegex.test(mail_id)) errors.push("Provide a valid Email ID.");

    if (!asst_year_3yr) errors.push("Assessment Year is required.");

    // API mandatory fields check - Skip attachments for Step 1
    const requiredFields = customerFormFields.filter(f => f.is_required && !f.field_name.startsWith('attachments_'));
    for (const field of requiredFields) {
      if (!formData[field.field_name]) {
        errors.push(`${field.field_label} is required.`);
      }
    }

    if (dob && !isEighteenOrOlder(dob)) errors.push("Age must be 18 years or older.");

    return [...new Set(errors)]; // Deduplicate
  }, [formData, customerFormFields, panError]);

  const isStep1Valid = useMemo(() => step1Errors.length === 0, [step1Errors]);

  const validateStep = (step) => {
    if (step === 1) {
      return isStep1Valid;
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
          triggerValidationPopup('This PAN number is already registered.');
        } else {
          setPanError('');
        }
      } catch (error) {
        console.error('Error checking PAN:', error);
      }
    } else if (formData.pan_number && formData.pan_number.length > 0 && formData.pan_number.length < 10) {
      triggerValidationPopup('PAN number must be exactly 10 characters.');
    }
  };

  const handleEmailBlur = () => {
    if (formData.mail_id) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.mail_id)) {
        triggerValidationPopup('Please provide a valid email address (e.g., example@mail.com).');
      }
    }
  };

  const handleBankBlur = () => {
    if (formData.bank_name && formData.bank_name.length < 3) {
      triggerValidationPopup('Bank name is too short. Please enter a valid bank name.');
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
          const response = await API.post('/ratecard/check-penalty', {
            income_slab: formData.income_slab,
            assessment_year: formData.asst_year_3yr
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


  const handleSaveToDraft = async () => {
    setLoading(true);
    setMessage('');
    try {
      await createCustomer(formData);
      setMessage('Customer saved to draft successfully!');
      alert('Customer saved to draft successfully!');
      setTimeout(() => {
        window.location.href = '/itr-application';
      }, 100);
    } catch (error) {
      console.error('Saving to draft failed:', error);
      setMessage(error.response?.data?.message || 'Failed to save customer to draft');
    } finally {
      setLoading(false);
    }
  };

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
        }, 100);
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
          paymentMethod: 'razorpay',
          customerAsstYears: { [customerId]: formData.asst_year_3yr }
        });
        const paymentIds = paymentResponse.paymentIds;

        // Initialize Razorpay payment
        const options = {
          key: paymentResponse.key,
          amount: paymentResponse.amount,
          currency: paymentResponse.currency,
          name: 'ITR Filing Service',
          description: 'Customer Registration Payment',
          order_id: paymentResponse.order_id,
          handler: async function (response) {
            try {
              // Complete Razorpay payment
              await completeRazorpayPayment(paymentIds, response.razorpay_payment_id, formData.asst_year_3yr ? [formData.asst_year_3yr] : []);

              // Send customer to subadmin after successful payment
              if (customerId && formData.asst_year_3yr) {
                await sendCustomersToSubadmin([{ customerId: customerId, asstYear: formData.asst_year_3yr, formData: formData }]);
              }

              setMessage('Customer added successfully via Razorpay!');
              alert('Customer added successfully!');
              setTimeout(() => {
                window.location.href = '/itr-application';
              }, 1000);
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
            color: '#7A306D'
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
      const isInvalid = (isRequired && !formData[fieldName]) || (fieldName === 'pan_number' && !!panError) || (fieldName === 'dob' && !!dobError);
      const invalidClass = isInvalid ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300';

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
                onBlur={
                  fieldName === 'pan_number' ? handlePanBlur :
                    fieldName === 'mail_id' ? handleEmailBlur :
                      fieldName === 'bank_name' ? handleBankBlur : undefined
                }
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${invalidClass}`}
                required={required}
                step={type === 'number' ? '0.01' : undefined}
              />
              <div className="mt-1">
                {fieldName === 'pan_number' && (
                  <p className="text-gray-400 text-[10px] italic">PAN number must be alphanumeric (e.g., ABCDE1234F).</p>
                )}
                {fieldName === 'adhar_number' && (
                  <p className="text-gray-400 text-[10px] italic">Aadhaar number must be exactly 12 digits.</p>
                )}
                {fieldName === 'account_number' && (
                  <p className="text-gray-400 text-[10px] italic">Account number must be at least 8 digits.</p>
                )}
                {fieldName === 'mobile_no' && (
                  <p className="text-gray-400 text-[10px] italic">Mobile number must be exactly 10 digits.</p>
                )}
                {fieldName === 'mail_id' && (
                  <p className="text-gray-400 text-[10px] italic">Provide a valid email address.</p>
                )}
              </div>
              {fieldName === 'pan_number' && panError && <p className="text-red-500 text-xs mt-1">{panError}</p>}
            </>
          );
          break;
        case 'date':
          inputElement = (
            <>
              <input
                type="date"
                name={fieldName}
                value={formData[fieldName] || ''}
                onChange={handleChange}
                max={maxDobDate}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${invalidClass}`}
                required={required}
              />
              {fieldName === 'dob' && dobError && <p className="text-red-500 text-xs mt-1">{dobError}</p>}
            </>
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
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${invalidClass}`}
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
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${invalidClass}`}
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
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${!formData.asst_year_3yr ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                step="0.01"
              />
              {penaltyAmount > 0 && (
                <p className="text-red-500 text-sm mt-1">
                  {agentinfo.file_charge} + {penaltyAmount}(Includes a penalty of ₹{penaltyAmount} due to late filing.)
                </p>
              )}
            </div>


            {/* Comments - always show if recommended or required */}
            {/* {customerFormFields.find(f => f.field_name === 'comment_box' && (f.is_required || f.is_recommended)) && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Comments {customerFormFields.find(f => f.field_name === 'comment_box')?.is_required ? '*' : '(Recommended)'}
                </label>
                <textarea
                  name="comment_box"
                  value={formData.comment_box}
                  onChange={handleChange}
                  rows="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required={customerFormFields.find(f => f.field_name === 'comment_box')?.is_required}
                />
              </div>
            )} */}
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
    <div className="bg-purple-100 pt-24 min-h-screen p-5 relative overflow-x-hidden">
      {/* Top-Left Pop-Down Notification */}
      <div className={`fixed top-0 left-0 right-0 z-[9999] flex justify-center md:justify-start md:pl-10 pointer-events-none transition-all duration-500 transform ${showValidationPopup ? 'translate-y-24 opacity-100' : '-translate-y-full opacity-0'}`}>
        <div className="bg-red-600 text-white px-6 py-4 rounded-b-2xl shadow-2xl flex items-center gap-4 max-w-sm border-x-2 border-b-2 border-red-700 pointer-events-auto">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center shrink-0">
            <i className="fas fa-exclamation-circle text-xl"></i>
          </div>
          <div>
            <h4 className="font-black text-xs uppercase tracking-widest opacity-80">Validation Error</h4>
            <p className="font-bold text-sm leading-tight">{validationMessage}</p>
          </div>
          <button onClick={() => setShowValidationPopup(false)} className="ml-auto hover:bg-white/10 p-2 rounded-lg transition-colors">
            <i className="fas fa-times"></i>
          </button>
        </div>
      </div>

      <div className={` ml-0 ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} mx-auto bg-gray-50 p-8 rounded-xl shadow-lg transition-all-300`}>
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
              <div className="relative ml-auto group">
                {currentStep === 1 && !isStep1Valid && (
                  <div className="absolute bottom-full right-0 mb-3 w-64 bg-white border border-red-200 rounded-xl shadow-2xl p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-50">
                    <div className="flex items-center gap-2 mb-2 text-red-600 font-bold text-xs uppercase tracking-wider">
                      <i className="fas fa-exclamation-triangle"></i>
                      Required Details
                    </div>
                    <ul className="space-y-1">
                      {step1Errors.map((err, i) => (
                        <li key={i} className="text-[10px] text-gray-600 flex items-start gap-2">
                          <span className="w-1 h-1 rounded-full bg-red-400 mt-1.5 shrink-0"></span>
                          {err}
                        </li>
                      ))}
                    </ul>
                    <div className="absolute top-full right-6 w-3 h-3 bg-white border-r border-b border-red-200 rotate-45 -mt-1.5"></div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={currentStep === 1 && !isStep1Valid}
                  className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
                >
                  Next
                </button>
              </div>
            ) : (
              <div className="flex flex-row gap-3 ml-auto items-end">
                <button
                  type="button"
                  onClick={handleSaveToDraft}
                  disabled={loading}
                  className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Processing...' : 'Save to Draft'}
                </button>
                <button
                  type="button"
                  onClick={handlePayment}
                  disabled={loading}
                  className="bg-green-500 text-white px-6 py-2 rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 transition-colors font-bold text-lg"
                >
                  {loading ? 'Processing...' : 'Pay Now'}
                </button>
              </div>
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
