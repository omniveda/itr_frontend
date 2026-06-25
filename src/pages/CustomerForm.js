import React, { useState, useEffect, useMemo, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCustomer, createCustomerWithPayment, sendCustomersToSubadmin, checkDuplicatePan } from '../api/customer';
import { processPayment, completeRazorpayPayment, getWalletBalance } from '../api/payment';
import { getCustomerFormFieldsPublic } from '../api/superadmin';
import { ImBin } from "react-icons/im";
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '../utils/canvasUtils';
import API from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import Swal from 'sweetalert2';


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
  asst_year_3yr: '2026-27',
  income_type: '',
  mobile_no: '',
  mail_id: '',
  filling_type: '',
  last_ay_income: '',
  profile_photo: '',
  user_id: '',
  // password: '',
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
  const [showValidationPopup, setShowValidationPopup] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [showPasswords, setShowPasswords] = useState({}); // Track visibility by field name

  // Cropping states
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [isCropping, setIsCropping] = useState(false);
  const [tempImage, setTempImage] = useState(null);
  const [currentAttachmentField, setCurrentAttachmentField] = useState(null);
  const [aspect, setAspect] = useState(1); // Default to square
  const [isFreeAspect, setIsFreeAspect] = useState(false);
  const [freeAspectValue, setFreeAspectValue] = useState(1.5); // Default free aspect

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

  const minDobDate = "1920-01-01";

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

  const validateField = (name, value) => {
    let error = '';
    switch (name) {
      case 'name':
        if (!value.trim()) error = 'Name is required';
        else if (value.trim().length < 3 || value.trim().length > 50) error = 'Name must be between 3 and 50 characters';
        else if (!/^[A-Za-z\s]+$/.test(value)) error = 'Name can only contain alphabets and spaces';
        break;
      case 'father_name':
        if (!value.trim()) error = "Father's name is required";
        else if (value.trim().length < 3 || value.trim().length > 50) error = "Father's name must be between 3 and 50 characters";
        else if (!/^[A-Za-z\s]+$/.test(value)) error = "Father's name can only contain alphabets and spaces";
        break;
      case 'mobile_no':
        if (!value.trim()) error = 'Mobile number is required';
        else if (!/^\d{10}$/.test(value)) error = 'Mobile number must be exactly 10 digits';
        break;
      case 'mail_id':
        if (!value.trim()) error = 'Email ID is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Invalid email format';
        break;
      case 'address':
        if (!value.trim()) error = 'Address is required';
        else if (value.trim().length < 6) error = 'Address must be at least 6 characters';
        break;
      case 'alternate_mobile_no':
        if (value && !/^\d{10}$/.test(value)) error = 'Alternate mobile number must be 10 digits';
        else if (value && value === formData.mobile_no) error = 'Alternate mobile must be different';
        break;
      case 'password':
        if (!value) error = 'Password is required';
        else if (value.length < 6) error = 'Password must be at least 6 characters';
        break;
      case 'pan_number':
        if (!value) error = 'PAN Number is required';
        else if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value)) error = 'Invalid PAN format (e.g., ABCDE1234F)';
        break;
      case 'adhar_number':
        if (!value) error = 'Aadhaar Number is required';
        else if (!/^\d{12}$/.test(value)) error = 'Aadhaar Number must be exactly 12 digits';
        break;
      case 'account_number':
        if (!value) error = 'Account Number is required';
        else if (!/^\d{8,25}$/.test(value)) error = 'Account Number must be between 8 and 25 digits';
        break;
      case 'ifsc_code':
        if (!value) error = 'IFSC Code is required';
        else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(value)) error = 'Invalid IFSC Code format';
        break;
      case 'bank_name':
        if (!value) error = 'Bank name is required';
        else if (!/^[A-Z\s]{3,30}$/.test(value)) error = 'Bank name must be 3-30 uppercase letters';
        break;
      case 'dob':
        if (!value) error = 'Date of birth is required';
        else if (!/^\d{2}-\d{2}-\d{4}$/.test(value)) error = 'Invalid format! Use DD-MM-YYYY';
        else if (!isEighteenOrOlder(value)) error = 'Age must be 18 years or older';
        else {
          const parts = value.split('-');
          const year = parseInt(parts[2], 10);
          if (year < 1920) error = 'Year of birth must be 1920 or later';
          else if (year > new Date().getFullYear()) error = 'Year of birth cannot be in the future';
        }
        break;
      case 'asst_year_3yr':
        if (!value) error = 'Assessment Year is required';
        break;
      case 'adhar_number':
        if (!value) error = 'Aadhaar Number is required';
        else if (!/^\d{12}$/.test(value)) error = 'Aadhaar Number must be exactly 12 digits';
        break;
      case 'account_number':
        if (!value) error = 'Account Number is required';
        else if (!/^\d{8,25}$/.test(value)) error = 'Account Number must be between 8 and 25 digits';
        break;
      case 'filling_type':
        if (!value) error = 'Filling type is required';
        break;
      case 'income_type':
        if (!value) error = 'Income type is required';
        break;
      case 'income_slab':
        if (!value) error = 'Income slab is required';
        break;
      case 'tds_amount':
        if (value && (parseFloat(value) < 0 || parseFloat(value) > 1000)) error = 'TDS amount must be between 0 and 1000';
        break;
      case 'last_ay_income':
        if (value && parseFloat(value) < 0) error = 'Last A.Y income cannot be negative';
        else if (value && value.length > 10) error = 'Last A.Y income cannot exceed 10 digits';
        break;
      default:
        break;
    }
    return error;
  };

  const handleChange = (e) => {
    let { name, value, files } = e.target;

    if (files && files[0]) {
      const file = files[0];
      const isAttachment = name.startsWith('attachments_');
      const isImage = file.type.startsWith('image/');

      if (file.size > 5 * 1024 * 1024) {
        const sizeError = 'File size exceeds 5MB limit. Please upload a smaller file.';
        setErrors(prev => ({ ...prev, [name]: sizeError }));
        triggerValidationPopup(sizeError);
        // We still set it so user can preview and delete it,
        // but return early to prevent the cropper from processing a giant file.
        setFormData(prev => ({ ...prev, [name]: file }));
        return;
      } else {
        setErrors(prev => ({ ...prev, [name]: '' }));
      }

      if (isAttachment && isImage) {
        setCurrentAttachmentField(name);
        // Revoke old URL if it exists
        if (attachmentUrls[name]) {
          URL.revokeObjectURL(attachmentUrls[name]);
        }
        // Reset crop settings to defaults for new image
        setAspect(1);
        setIsFreeAspect(false);
        setFreeAspectValue(1.5);
        setZoom(1);
        setCrop({ x: 0, y: 0 });

        const reader = new FileReader();
        reader.onload = () => {
          setTempImage(reader.result);
          setIsCropping(true);
        };
        reader.readAsDataURL(file);
        // Store the file object in formData for non-cropped initial state or if crop is cancelled
        setFormData(prev => ({ ...prev, [name]: file }));
        return;
      }
      setFormData(prev => ({ ...prev, [name]: file }));
    } else {
      // Input Validation
      if (name === 'name' || name === 'father_name') {
        value = value.replace(/[^a-zA-Z\s]/g, '').slice(0, 50);
      } else if (name === 'pan_number') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      } else if (name === 'ifsc_code') {
        value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
      } else if (name === 'adhar_number') {
        value = value.replace(/[^0-9]/g, '').slice(0, 12);
      } else if (name === 'mobile_no') {
        value = value.replace(/[^0-9]/g, '').slice(0, 10);
      } else if (name === 'account_number') {
        value = value.replace(/[^0-9]/g, '').slice(0, 25);
      } else if (name === 'bank_name') {
        value = value.toUpperCase().replace(/[^A-Z\s]/g, '').slice(0, 30);
      } else if (name === 'tds_amount') {
        value = value.replace(/\D/g, '');
        if (value !== '' && parseInt(value, 10) > 1000) value = '1000';
      } else if (name === 'last_ay_income') {
        value = value.replace(/\D/g, '').slice(0, 10);
      } else if (name === 'dob') {
        // Mask: DD-MM-YYYY
        const clean = value.replace(/\D/g, '').slice(0, 8);
        if (clean.length > 4) {
          value = `${clean.slice(0, 2)}-${clean.slice(2, 4)}-${clean.slice(4, 8)}`;
        } else if (clean.length > 2) {
          value = `${clean.slice(0, 2)}-${clean.slice(2, 4)}`;
        } else {
          value = clean;
        }
      }

      setFormData(prev => ({ ...prev, [name]: value }));

      // Real-time validation for specific fields
      if (name === 'dob') {
        const fieldError = validateField('dob', value);
        if (fieldError) {
          setErrors(prev => ({ ...prev, [name]: fieldError }));
          // triggerValidationPopup(fieldError); // Removed trigger on type to be less annoying
        } else {
          setErrors(prev => ({ ...prev, [name]: '' }));
        }
      } else {
        // Clear the error for other fields as the user types
        setErrors(prev => ({ ...prev, [name]: '' }));
      }

      // Real-time PAN Validation at 10 characters
      if (name === 'pan_number' && value.length === 10) {
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
        if (!panRegex.test(value)) {
          triggerValidationPopup('Invalid PAN format! Must be alphanumeric (e.g., ABCDE1234F).');
        } else {
          // Check for duplicate on server
          checkDuplicatePan(value).then(result => {
            if (result.exists) {
              const dupError = 'This PAN number is already registered.';
              setErrors(prev => ({ ...prev, pan_number: dupError }));
              triggerValidationPopup(dupError);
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
      }
    }
  };

  const isEighteenOrOlder = (dobString) => {
    if (!dobString) return false;

    // Handle both YYYY-MM-DD (native/old) and DD-MM-YYYY (new)
    let day, month, year;
    if (dobString.includes('-')) {
      const parts = dobString.split('-');
      if (parts[0].length === 4) {
        // YYYY-MM-DD
        [year, month, day] = parts.map(Number);
      } else {
        // DD-MM-YYYY
        [day, month, year] = parts.map(Number);
      }
    } else {
      return false;
    }

    const today = new Date();
    const birthDate = new Date(year, month - 1, day);

    if (isNaN(birthDate.getTime())) return false;

    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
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

  const togglePasswordVisibility = (fieldName) => {
    setShowPasswords(prev => ({
      ...prev,
      [fieldName]: !prev[fieldName]
    }));
  };

  const handleNumericKeyDown = (e) => {
    // Block +, -, e, E and . (decimal)
    if (['+', '-', 'e', 'E', '.'].includes(e.key)) {
      e.preventDefault();
    }
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCropSave = async () => {
    try {
      const croppedImageBlob = await getCroppedImg(tempImage, croppedAreaPixels);
      // Try to get original filename
      const originalFile = formData[currentAttachmentField];
      const name = originalFile ? originalFile.name : `${currentAttachmentField}.jpg`;
      const croppedFile = new File([croppedImageBlob], name, {
        type: 'image/jpeg',
      });

      setFormData(prev => ({ ...prev, [currentAttachmentField]: croppedFile }));
      setIsCropping(false);
      setTempImage(null);
      setCurrentAttachmentField(null);
    } catch (e) {
      console.error('Error cropping image:', e);
      setIsCropping(false);
    }
  };

  const step1Errors = useMemo(() => {
    const errs = [];

    // Strictly require name, mobile_no, and pan_number regardless of backend settings
    if (!formData.name) errs.push('Name is required');
    if (!formData.mobile_no) errs.push('Mobile Number is required');
    if (!formData.pan_number) errs.push('PAN Number is required');

    // Mandatory = is_recommended fields
    const mandatoryFields = customerFormFields.filter(f =>
      f.is_recommended &&
      !f.field_name.startsWith('attachments_') &&
      f.field_name !== 'password' &&
      f.field_name !== 'profile_photo' &&
      !(f.field_name === 'customer_type' && agentinfo.customer_type !== 1)
    );
    mandatoryFields.forEach(f => {
      if (!formData[f.field_name]) {
        errs.push(`${f.field_label} is required`);
      }
    });

    Object.keys(errors).forEach(key => {
      if (errors[key] && !key.startsWith('attachments_') && key !== 'password' && key !== 'profile_photo') {
        errs.push(errors[key]);
      }
    });

    // Also explicitly check for validation errors for these three key fields
    if (errors.name) errs.push(errors.name);
    if (errors.mobile_no) errs.push(errors.mobile_no);
    if (errors.pan_number) errs.push(errors.pan_number);
    if (errors.dob) errs.push(errors.dob);

    return [...new Set(errs)];
  }, [formData, errors, customerFormFields, agentinfo.customer_type]);

  const isStep1Valid = useMemo(() => step1Errors.length === 0, [step1Errors]);

  const validateStep = (step) => {
    if (step === 1) {
      return isStep1Valid;
    }
    if (step === 2) {
      // At least one attachment is required
      const hasAttachment = formData.attachments_1 || formData.attachments_2 || formData.attachments_3 || formData.attachments_4 || formData.attachments_5 || formData.attachments_6;
      // No file size errors
      const hasSizeError = [1, 2, 3, 4, 5, 6].some(num => errors[`attachments_${num}`]);
      return hasAttachment && !hasSizeError;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1) {
      // Validate all mandatory (is_recommended) fields for step 1
      const newErrors = { ...errors };
      // Validate strictly required fields first
      const strictlyRequired = [
        { name: 'name', label: 'Name' },
        { name: 'mobile_no', label: 'Mobile Number' },
        { name: 'pan_number', label: 'PAN Number' }
      ];

      strictlyRequired.forEach(field => {
        const value = formData[field.name] || '';
        if (!value) {
          newErrors[field.name] = `${field.label} is required`;
        } else {
          const error = validateField(field.name, value);
          if (error) newErrors[field.name] = error;
        }
      });

      customerFormFields.forEach(field => {
        const isExcluded = ['password', 'profile_photo'].includes(field.field_name);
        if (field.is_recommended && !field.field_name.startsWith('attachments_') && !isExcluded) {
          const error = validateField(field.field_name, formData[field.field_name] || '');
          if (error) newErrors[field.field_name] = error;
        }
      });

      // Ensure hidden fields don't block validation
      delete newErrors.password;
      delete newErrors.profile_photo;
      if (agentinfo.customer_type !== 1) {
        delete newErrors.customer_type;
      }

      setErrors(newErrors);

      const hasErrors = Object.keys(newErrors).some(key => newErrors[key] && !key.startsWith('attachments_'));
      if (hasErrors) {
        setMessage('Please correct the highlighted errors.');
        triggerValidationPopup('Please fill in all mandatory fields correctly.');
        // Scroll to first field with error
        const firstErrorField = customerFormFields.find(field =>
          newErrors[field.field_name] && !field.field_name.startsWith('attachments_')
        );
        if (firstErrorField) {
          const el = document.querySelector(`[name="${firstErrorField.field_name}"]`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }
    }

    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
      setMessage('');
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
          const dupError = 'This PAN number is already registered.';
          setErrors(prev => ({ ...prev, pan_number: dupError }));
          triggerValidationPopup(dupError);
        }
      } catch (error) {
        console.error('Error checking PAN:', error);
      }
    }
  };

  const handleEmailBlur = () => {
    if (formData.mail_id) {
      const fieldError = validateField('mail_id', formData.mail_id);
      if (fieldError) {
        triggerValidationPopup(fieldError);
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
    setErrors(prev => ({ ...prev, [`attachments_${num}`]: '' }));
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
      if (formData.income_slab) {
        try {
          const response = await API.post('/ratecard/check-penalty', {
            income_slab: formData.income_slab,
            assessment_year: formData.asst_year_3yr || '2026-27'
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
    // Check for errors
    const hasErrors = Object.values(errors).some(err => err);
    if (hasErrors) {
      triggerValidationPopup('Please fix validation errors before saving to draft.');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const dataToSend = { ...formData };
      if (dataToSend.dob && /^\d{2}-\d{2}-\d{4}$/.test(dataToSend.dob)) {
        const [d, m, y] = dataToSend.dob.split('-');
        dataToSend.dob = `${y}-${m}-${d}`;
      }
      await createCustomer(dataToSend);
      Swal.fire({
        title: 'Success!',
        text: 'Customer saved to draft successfully!',
        icon: 'success',
        confirmButtonColor: '#3085d6',
        confirmButtonText: 'OK'
      }).then((result) => {
        if (result.isConfirmed) {
          navigate('/itr-application');
        }
      });
    } catch (error) {
      console.error('Saving to draft failed:', error);
      setMessage(error.response?.data?.message || 'Failed to save customer to draft');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    // Final validation check
    const hasErrors = Object.values(errors).some(err => err);
    if (hasErrors) {
      triggerValidationPopup('Please fix all validation errors before proceeding.');
      return;
    }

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
        const dataToSend = { ...formData };
        if (dataToSend.dob && /^\d{2}-\d{2}-\d{4}$/.test(dataToSend.dob)) {
          const [d, m, y] = dataToSend.dob.split('-');
          dataToSend.dob = `${y}-${m}-${d}`;
        }
        const response = await createCustomerWithPayment(dataToSend, paymentMethod);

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

        Swal.fire({
          title: 'Success!',
          text: 'Customer added successfully via wallet payment!',
          icon: 'success',
          confirmButtonColor: '#3085d6',
          confirmButtonText: 'OK'
        }).then((result) => {
          if (result.isConfirmed) {
            navigate('/itr-application');
          }
        });
      } catch (error) {
        console.error('Payment processing failed:', error);
        setMessage(error.response?.data?.message || 'Failed to add customer and process payment');
      } finally {
        setLoading(false);
      }
    } else if (paymentMethod === 'razorpay') {
      // For Razorpay, we need to create customer first, then handle payment
      try {
        const dataToSend = { ...formData };
        if (dataToSend.dob && /^\d{2}-\d{2}-\d{4}$/.test(dataToSend.dob)) {
          const [d, m, y] = dataToSend.dob.split('-');
          dataToSend.dob = `${y}-${m}-${d}`;
        }
        const customerResponse = await createCustomer(dataToSend);
        const customerId = customerResponse.customerId;

        // Initiate payment to get payment IDs
        const paymentResponse = await processPayment({
          customerIds: [customerId],
          amount: parseFloat(dataToSend.file_charge || 0),
          paymentMethod: 'razorpay',
          customerAsstYears: { [customerId]: dataToSend.asst_year_3yr }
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

              Swal.fire({
                title: 'Success!',
                text: 'Customer added successfully via Razorpay!',
                icon: 'success',
                confirmButtonColor: '#3085d6',
                confirmButtonText: 'OK'
              }).then((result) => {
                if (result.isConfirmed) {
                  navigate('/itr-application');
                }
              });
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

      // Skip if neither required nor recommended, or if it's an excluded field
      if (!isRequired && !isRecommended) return null;
      if (fieldName === 'password' || fieldName === 'profile_photo') return null;

      // New: Check agent-level permission for customer_type
      if (fieldName === 'customer_type' && agentinfo.customer_type !== 1) return null;

      let inputElement;
      // required = is_recommended or strictly required field (Mandatory column)
      let required = isRecommended || ['name', 'mobile_no', 'pan_number'].includes(fieldName);

      switch (type) {
        case 'text':
        case 'email':
        case 'tel':
        case 'password':
        case 'url':
        case 'number':
          inputElement = (
            <div className="relative">
              <input
                type={type === 'password' && showPasswords[fieldName] ? 'text' : type}
                id={fieldName}
                name={fieldName}
                value={formData[fieldName] || ''}
                onChange={handleChange}
                onBlur={(e) => {
                  if (fieldName === 'pan_number') handlePanBlur(e);
                  else if (fieldName === 'mail_id') handleEmailBlur(e);
                  // Only validate on blur if something was actually typed to prevent red boxes on simple click-throughs
                  if (e.target.value.trim() !== '') {
                    const fieldError = validateField(fieldName, e.target.value);
                    setErrors(prev => ({ ...prev, [fieldName]: fieldError }));
                  } else {
                    setErrors(prev => ({ ...prev, [fieldName]: '' }));
                  }
                }}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'} ${type === 'password' ? 'pr-10' : ''}`}
                required={required}
                onKeyDown={type === 'number' ? handleNumericKeyDown : undefined}
                step={type === 'number' ? '1' : undefined}
              />
              {type === 'password' && (
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility(fieldName)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
                  tabIndex="-1"
                >
                  <i className={`fas ${showPasswords[fieldName] ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              )}
              {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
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
            </div>
          );
          break;
        case 'date':
          inputElement = (
            <div className="relative">
              <input
                type="text"
                id={fieldName}
                name={fieldName}
                value={formData[fieldName] || ''}
                onChange={handleChange}
                placeholder="DD-MM-YYYY"
                maxLength="10"
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                required={required}
              />
              <div className="mt-1">
                <p className="text-gray-400 text-[10px] italic font-semibold">Format: 31-12-1990 (DD-MM-YYYY). Direct typing allowed.</p>
              </div>
              {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
            </div>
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
            <>
              <select
                name={fieldName}
                value={formData[fieldName] || ''}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                required={required}
              >
                {options.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
            </>
          );
          break;
        case 'textarea':
          inputElement = (
            <>
              <textarea
                name={fieldName}
                value={formData[fieldName] || ''}
                onChange={handleChange}
                rows="4"
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                required={required}
              />
              {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
            </>
          );
          break;
        default:
          return null;
      }

      return (
        <div key={fieldName}>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {label} {required ? <span className="text-red-500 font-bold ml-1">*</span> : ''}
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
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assessment Year <span className="text-red-500 font-bold ml-1">*</span>
              </label>
              <select
                name="asst_year_3yr"
                value={formData.asst_year_3yr || ''}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.asst_year_3yr || !formData.asst_year_3yr ? 'border-gray-100 ring-1' : 'border-gray-300'}`}
              >
                <option value="2026-27">2026-27</option>
                <option value="2025-26">2025-26</option>
                <option value="2024-25">2024-25</option>
                <option value="2023-24">2023-24</option>
              </select>
              {errors.asst_year_3yr && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.asst_year_3yr}</p>}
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
                <div key={num} className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
                  <input
                    type="file"
                    name={`attachments_${num}`}
                    onChange={handleChange}
                    accept=".pdf,.jpg,.jpeg,.png"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[`attachments_${num}`] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                  />
                  {errors[`attachments_${num}`] && <p className="text-red-500 text-xs font-bold mt-1">{errors[`attachments_${num}`]}</p>}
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
            onClick={() => navigate('/itr-application')}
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
                  disabled={(currentStep === 1 && !isStep1Valid) || (currentStep === 2 && !validateStep(2))}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95 font-semibold"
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

      {/* Image Cropping Modal */}
      {isCropping && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-75 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <i className="fas fa-crop-alt text-blue-500"></i>
                Crop Attachment
              </h3>
              <button
                onClick={() => {
                  setFormData(prev => ({ ...prev, [currentAttachmentField]: null }));
                  setIsCropping(false);
                  setTempImage(null);
                  setCurrentAttachmentField(null);
                }}
                className="text-gray-400 hover:text-red-500 transition-colors"
                title="Cancel"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            <div className="relative h-96 w-full bg-gray-900">
              <Cropper
                image={tempImage}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-gray-500 uppercase w-full">Aspect Ratio</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAspect(1);
                      setIsFreeAspect(false);
                    }}
                    className={`px-3 py-1 text-xs rounded-lg font-bold border transition-all ${!isFreeAspect && aspect === 1 ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                  >
                    1:1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAspect(4 / 3);
                      setIsFreeAspect(false);
                    }}
                    className={`px-3 py-1 text-xs rounded-lg font-bold border transition-all ${!isFreeAspect && aspect === 4 / 3 ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                  >
                    4:3
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAspect(16 / 9);
                      setIsFreeAspect(false);
                    }}
                    className={`px-3 py-1 text-xs rounded-lg font-bold border transition-all ${!isFreeAspect && aspect === 16 / 9 ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                  >
                    16:9
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAspect(null);
                      setIsFreeAspect(true);
                    }}
                    className={`px-3 py-1 text-xs rounded-lg font-bold border transition-all ${isFreeAspect ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                  >
                    Free
                  </button>
                </div>
              </div>

              {isFreeAspect && (
                <div className="flex flex-col gap-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-500 uppercase">Custom Aspect Ratio</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAspect(null);
                      }}
                      className={`px-2 py-0.5 text-[10px] rounded font-bold border transition-all ${aspect === null ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300'}`}
                    >
                      Use Full Image Ratio
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      value={aspect === null ? 1.5 : freeAspectValue}
                      min={0.2}
                      max={4.0}
                      step={0.1}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setFreeAspectValue(val);
                        setAspect(val);
                      }}
                      className="flex-1 accent-blue-600 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded shrink-0">
                      {aspect === null ? 'Full Image' : `${freeAspectValue < 0.8 ? 'Tall' : freeAspectValue > 1.2 ? 'Wide' : 'Square'} (${freeAspectValue.toFixed(1)})`}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-gray-500 uppercase">Zoom</span>
                <input
                  type="range"
                  value={zoom}
                  min={1}
                  max={3}
                  step={0.1}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="flex-1 accent-blue-600 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormData(prev => ({ ...prev, [currentAttachmentField]: null }));
                    setIsCropping(false);
                    setTempImage(null);
                    setCurrentAttachmentField(null);
                  }}
                  className="flex-1 py-3 rounded-xl font-bold text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCropping(false);
                    setTempImage(null);
                    setCurrentAttachmentField(null);
                  }}
                  className="flex-1 py-3 rounded-xl font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 transition-all active:scale-95"
                >
                  Use Original
                </button>
                <button
                  type="button"
                  onClick={handleCropSave}
                  className="flex-1 py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg transition-all active:scale-95"
                >
                  Save & Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
