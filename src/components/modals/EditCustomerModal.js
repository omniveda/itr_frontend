import React, { useState, useEffect, useCallback } from 'react';
import API from '../../api/axios';
import { IoMdClose } from 'react-icons/io';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '../../utils/canvasUtils';

const EditCustomerModal = ({ isOpen, onClose, editFormData, handleEditChange, handleEditSubmit, setPreviewFile, setPreviewType, setShowModal, permissions = {}, isSaving = false }) => {
    const [isSubadmin, setIsSubadmin] = useState(false);
    const [requiredFields, setRequiredFields] = useState([]);  // fields to SHOW (is_required OR is_recommended)
    const [mandatoryFields, setMandatoryFields] = useState([]); // fields that MUST be filled (is_recommended)
    const [showPasswords, setShowPasswords] = useState({});
    const [errors, setErrors] = useState({});
    const [showValidationPopup, setShowValidationPopup] = useState(false);
    const [validationMessage, setValidationMessage] = useState('');
    const [hasExistingItrs, setHasExistingItrs] = useState(false);

    // Cropping states
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [aspect, setAspect] = useState(1); // Default to square
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [isCropping, setIsCropping] = useState(false);
    const [tempImage, setTempImage] = useState(null);
    const [currentAttachmentField, setCurrentAttachmentField] = useState(null);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        setIsSubadmin(user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);

        const fetchFormFields = async () => {
            try {
                const response = await API.get('/superadmin/customer-form-fields/public');
                const fields = response.data;
                // Show fields that are either is_required (Show) or is_recommended (Mandatory)
                const shown = fields
                    .filter(f => f.is_required === 1 || f.is_required === true || f.is_recommended === 1 || f.is_recommended === true)
                    .map(f => f.field_name);
                // Mandatory = only is_recommended fields must be filled
                const mandatory = fields
                    .filter(f => f.is_recommended === 1 || f.is_recommended === true)
                    .map(f => f.field_name);
                setRequiredFields(shown);
                setMandatoryFields(mandatory);
            } catch (error) {
                console.error('Error fetching form fields:', error);
            }
        };

        if (isOpen) {
            fetchFormFields();
            if (editFormData?.id) {
                const checkItrHistory = async () => {
                    try {
                        const response = await API.get(`/customer/check-itr-exists/${editFormData.id}`);
                        setHasExistingItrs(response.data.hasItrs);
                    } catch (error) {
                        console.error('Error checking ITR history:', error);
                    }
                };
                checkItrHistory();
            }
        }
    }, [isOpen, editFormData?.id]);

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
        }, 4000);
    };

    const checkDuplicatePan = async (pan) => {
        try {
            const response = await API.get(`/customer/check-pan/${pan}`);
            return response.data;
        } catch (error) {
            console.error('Error checking PAN:', error);
            return { exists: false };
        }
    };

    const validateField = (name, value) => {
        let error = '';
        const stringValue = value ? String(value).trim() : '';

        switch (name) {
            case 'name':
                if (!stringValue) error = 'Name is required';
                else if (stringValue.length < 3 || stringValue.length > 50) error = 'Name must be between 3 and 50 characters';
                else if (!/^[A-Za-z\s]+$/.test(stringValue)) error = 'Name can only contain alphabets and spaces';
                break;
            case 'father_name':
                if (!stringValue) error = "Father's name is required";
                else if (stringValue.length < 3 || stringValue.length > 50) error = "Father's name must be between 3 and 50 characters";
                else if (!/^[A-Za-z\s]+$/.test(stringValue)) error = "Father's name can only contain alphabets and spaces";
                break;
            case 'mobile_no':
            case 'mobile_no_adhar_registered':
            case 'alternate_mobile_no':
                if (!stringValue && name !== 'alternate_mobile_no') error = 'Mobile number is required';
                else if (stringValue && !/^\d{10}$/.test(stringValue)) error = 'Mobile number must be exactly 10 digits';
                else if (name === 'alternate_mobile_no' && stringValue && stringValue === editFormData.mobile_no) error = 'Alternate mobile must be different';
                break;
            case 'mail_id':
                if (!stringValue) error = 'Email ID is required';
                else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(stringValue)) error = 'Invalid email format';
                break;
            case 'address':
                if (!stringValue) error = 'Address is required';
                else if (stringValue.length < 6) error = 'Address must be at least 6 characters';
                break;
            case 'gender':
                if (!stringValue) error = 'Gender is required';
                break;
            case 'customer_type':
                if (!stringValue) error = 'Customer type is required';
                break;
            case 'password':
                if (!stringValue) error = 'Password is required';
                else if (stringValue.length < 6) error = 'Password must be at least 6 characters';
                break;
            case 'pan_number':
                if (!stringValue) error = 'PAN Number is required';
                else if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(stringValue)) error = 'Invalid PAN format (e.g., ABCDE1234F)';
                break;
            case 'adhar_number':
                if (!stringValue) error = 'Aadhaar Number is required';
                else if (!/^\d{12}$/.test(stringValue)) error = 'Aadhaar Number must be exactly 12 digits';
                break;
            case 'account_number':
                if (!stringValue) error = 'Account Number is required';
                else if (!/^\d{8,25}$/.test(stringValue)) error = 'Account Number must be between 8 and 25 digits';
                break;
            case 'ifsc_code':
                if (!stringValue) error = 'IFSC Code is required';
                else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(stringValue)) error = 'Invalid IFSC Code format';
                break;
            case 'bank_name':
                if (!stringValue) error = 'Bank name is required';
                else if (!/^[A-Z\s]{3,30}$/.test(stringValue)) error = 'Bank name must be 3-30 uppercase letters';
                break;
            case 'dob':
                if (!stringValue) error = 'Date of birth is required';
                else if (!isEighteenOrOlder(stringValue)) error = 'Age must be 18 years or older';
                else if (new Date(stringValue).getFullYear() < 1920) error = 'Year of birth must be 1920 or later';
                break;
            case 'asst_year_3yr':
                if (!stringValue) error = 'Assessment Year is required';
                break;
            case 'filling_type':
                if (!stringValue) error = 'Filling type is required';
                break;
            case 'income_type':
                if (!stringValue) error = 'Income type is required';
                break;
            case 'income_slab':
                if (!stringValue) error = 'Income slab is required';
                break;
            case 'tds_amount':
                if (stringValue && (parseFloat(stringValue) < 0 || parseFloat(stringValue) > 1000)) error = 'TDS amount must be between 0 and 1000';
                break;
            case 'last_ay_income':
                if (stringValue && parseFloat(stringValue) < 0) error = 'Last A.Y income cannot be negative';
                else if (stringValue && stringValue.length > 10) error = 'Last A.Y income cannot exceed 10 digits';
                break;
            default:
                // Generic required check for mandatory fields not explicitly handled
                if (!stringValue && mandatoryFields.includes(name)) {
                    error = `${name.replace(/_/g, ' ')} is required`;
                }
                break;
        }
        return error;
    };

    const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const handleCropSave = async () => {
        try {
            const croppedImageBlob = await getCroppedImg(tempImage, croppedAreaPixels);

            // Generate filename based on field
            const name = `${currentAttachmentField}.jpg`;
            const croppedFile = new File([croppedImageBlob], name, {
                type: 'image/jpeg',
            });

            // Pass to parent handler
            handleEditChange({
                target: {
                    name: currentAttachmentField,
                    files: [croppedFile]
                }
            });

            setIsCropping(false);
            setTempImage(null);
            setCurrentAttachmentField(null);
        } catch (e) {
            console.error('Error cropping image:', e);
            setIsCropping(false);
        }
    };

    const handleDeleteAttachment = (name) => {
        setErrors(prev => ({ ...prev, [name]: '' }));
        // Pass a mock event to handleEditChange to clear the field
        handleEditChange({
            target: {
                name: name,
                value: null,
                type: 'file',
                files: null
            }
        });
    };

    const handleNumericKeyDown = (e) => {
        if (['+', '-', 'e', 'E', '.'].includes(e.key)) {
            e.preventDefault();
        }
    };

    const togglePasswordVisibility = (fieldName) => {
        setShowPasswords(prev => ({
            ...prev,
            [fieldName]: !prev[fieldName]
        }));
    };

    const handlePanBlur = async (e) => {
        const { value } = e.target;
        if (value.length === 10) {
            const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
            if (panRegex.test(value)) {
                const result = await checkDuplicatePan(value);
                if (result.exists && value !== editFormData.pan_number) {
                    const dupError = 'This PAN number is already registered.';
                    setErrors(prev => ({ ...prev, pan_number: dupError }));
                    triggerValidationPopup(dupError);
                }
            }
        }
    };

    const handleEmailBlur = (e) => {
        const { value } = e.target;
        if (value) {
            const fieldError = validateField('mail_id', value);
            setErrors(prev => ({ ...prev, mail_id: fieldError }));
        }
    };

    const onInputChange = (e) => {
        let { name, value } = e.target;

        // Input Masking
        if (name === 'name' || name === 'father_name') {
            value = value.replace(/[^a-zA-Z\s]/g, '').slice(0, 50);
        } else if (name === 'pan_number') {
            value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
        } else if (name === 'ifsc_code') {
            value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
        } else if (name === 'adhar_number') {
            value = value.replace(/[^0-9]/g, '').slice(0, 12);
        } else if (name === 'mobile_no' || name === 'mobile_no_adhar_registered') {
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
        }

        // Real-time validation
        const fieldError = validateField(name, value);
        setErrors(prev => ({ ...prev, [name]: fieldError }));

        // Real-time PAN Validation at 10 characters
        if (name === 'pan_number' && value.length === 10) {
            const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
            if (!panRegex.test(value)) {
                triggerValidationPopup('Invalid PAN format! Must be alphanumeric (e.g., ABCDE1234F).');
            }
        }

        if (name === 'dob') {
            const parts = value.split('-');
            if (parts[0] && parts[0].length > 4) {
                parts[0] = parts[0].slice(0, 4);
                value = parts.join('-');
            }
        }

        e.target.value = value;
        handleEditChange(e);
    };

    // Intercept form submit: validate all visible fields, scroll to first error, then call handleEditSubmit
    const handleSubmit = (e) => {
        e.preventDefault();
        const newErrors = {};
        let firstInvalidField = null;

        const allKeys = Array.from(new Set([...Object.keys(editFormData), 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'attachments_6']));
        const internalExclusions = ['id', 'itr_id', 'agent_id', 'created_at', 'updated_at', 'customer_id', 'otp_check', 'ca_id', 'ca_upload', 'subadmin_send', 'superadmin_send', 'ca_send', 'agentedit', 'status', 'updated_date', 'customer_agent_id', 'profile_photo', 'password'];

        allKeys.forEach(fieldName => {
            if (internalExclusions.includes(fieldName)) return;

            const isAllowed = isSubadmin
                ? (permissions[fieldName] === 1 || fieldName === 'asst_year' || fieldName === 'itr_password')
                : requiredFields.includes(fieldName);

            if (!isAllowed) return;

            const value = editFormData[fieldName] || '';
            let error = validateField(fieldName, typeof value === 'string' ? value : String(value));

            // If the field is NOT mandatory, we should ignore "required" errors,
            // but we MUST show format errors (e.g., if they typed an invalid 9-digit PAN)
            if (error && !mandatoryFields.includes(fieldName) && error.toLowerCase().includes('required')) {
                error = ''; // Ignore emptiness for non-mandatory fields
            }

            if (error) {
                newErrors[fieldName] = error;
                if (!firstInvalidField) firstInvalidField = fieldName; // track the first one
            }
        });

        if (Object.keys(newErrors).length > 0) {
            setErrors(prev => ({ ...prev, ...newErrors }));
            triggerValidationPopup('Please fix the highlighted errors before saving.');

            // Scroll to first invalid field
            if (firstInvalidField) {
                const el = document.querySelector(`[name="${firstInvalidField}"]`);
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        // No errors — proceed with external submit handler
        handleEditSubmit(e);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 px-2 bg-black/60 backdrop-blur-sm transition-opacity duration-300 pt-6 pb-6 flex justify-center items-center z-50">
            {isSaving && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center">
                    <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin shadow-lg"></div>
                    <p className="text-white font-bold mt-4 animate-pulse uppercase tracking-widest text-xs">Saving changes...</p>
                </div>
            )}
            <div className="bg-white rounded-xl w-full max-w-5xl border max-h-full overflow-auto relative">
                {showValidationPopup && (
                    <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[100] bg-red-600 text-white px-6 py-3 rounded-lg shadow-2xl animate-bounce flex items-center gap-3">
                        <i className="fas fa-exclamation-triangle"></i>
                        <span className="font-bold">{validationMessage}</span>
                    </div>
                )}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-white hover:text-gray-200 transition-colors z-10"
                >
                    <IoMdClose size={24} />
                </button>
                <h2 className="text-2xl font-semibold mb-4 text-white p-6 bg-[#7A306D]">Edit Customer</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 p-6 md:grid-cols-3 gap-6">
                    {(() => {
                        const allKeys = Array.from(new Set([...Object.keys(editFormData), 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'attachments_6']));
                        const internalExclusions = ['id', 'itr_id', 'agent_id', 'created_at', 'updated_at', 'customer_id', 'otp_check', 'ca_id', 'ca_upload', 'subadmin_send', 'superadmin_send', 'ca_send', 'agentedit', 'status', 'updated_date', 'customer_agent_id', 'profile_photo', 'password'];

                        return allKeys.map((key) => {
                            if (internalExclusions.includes(key)) return null;

                            // New: Check agent-level permission from localStorage (for current logged in agent)
                            const agentinfo = JSON.parse(localStorage.getItem('user') || '{}');
                            if (key === 'customer_type' && agentinfo.customer_type !== 1) return null;

                            const isAllowed = isSubadmin
                                ? (permissions[key] === 1 || key === 'asst_year' || key === 'itr_password')
                                : requiredFields.includes(key);

                            if (!isAllowed) return null;

                            if (key.startsWith('attachments_')) {
                                if (isSubadmin) return null;
                                const attachmentValue = editFormData[key];
                                const isFileObject = attachmentValue instanceof File;
                                const isStringUrl = typeof attachmentValue === 'string' && attachmentValue !== '';

                                let previewUrl = null;
                                let isPdf = false;

                                if (isFileObject) {
                                    previewUrl = URL.createObjectURL(attachmentValue);
                                    isPdf = attachmentValue.type === 'application/pdf';
                                } else if (isStringUrl) {
                                    previewUrl = attachmentValue.startsWith('http') || attachmentValue.startsWith('/') || attachmentValue.startsWith('blob:') ? attachmentValue : `/api/uploads/${attachmentValue}`;
                                    isPdf = attachmentValue.toLowerCase().endsWith('.pdf');
                                }

                                return (
                                    <div key={key} className="flex flex-col gap-2">
                                        <label className="block text-sm font-medium text-gray-700">{key.replace(/_/g, ' ')}</label>
                                        <div className="flex flex-col gap-2 border p-2 rounded-md bg-gray-50">
                                            {previewUrl ? (
                                                <div className="relative group">
                                                    {isPdf ? (
                                                        <div
                                                            onClick={() => {
                                                                setPreviewFile(previewUrl);
                                                                setPreviewType('pdf');
                                                                setShowModal(true);
                                                            }}
                                                            className="cursor-pointer inline-block border-gray-300 rounded shadow-sm hover:shadow-md transition-all"
                                                        >
                                                            <iframe
                                                                src={previewUrl}
                                                                className="w-[150px] h-[100px] rounded pointer-events-none"
                                                                title="PDF Preview"
                                                            ></iframe>
                                                            <p className='text-center text-[10px] bg-blue-500 text-white py-0.5 rounded-b'>PREVIEW PDF</p>
                                                        </div>
                                                    ) : (
                                                        <img
                                                            src={previewUrl}
                                                            alt={key}
                                                            className="w-[150px] h-[100px] object-cover cursor-pointer border border-gray-300 rounded shadow-sm hover:shadow-md transition-all"
                                                            onClick={() => {
                                                                setPreviewFile(previewUrl);
                                                                setPreviewType('image');
                                                                setShowModal(true);
                                                            }}
                                                        />
                                                    )}
                                                    {!isSubadmin && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDeleteAttachment(key);
                                                            }}
                                                            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-red-600 flex items-center justify-center"
                                                            title="Delete Attachment"
                                                        >
                                                            <i className="fas fa-trash text-[10px]"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="w-[150px] h-[100px] flex items-center justify-center border-2 border-dashed border-gray-300 rounded text-gray-400 text-xs">
                                                    No file uploaded
                                                </div>
                                            )}
                                            {!isSubadmin && (
                                                <input
                                                    type="file"
                                                    name={key}
                                                    onChange={(e) => {
                                                        const { name, files } = e.target;
                                                        if (files && files[0]) {
                                                            const file = files[0];

                                                            // File Size Validation (Max 5MB)
                                                            if (file.size > 5 * 1024 * 1024) {
                                                                const sizeError = 'File size exceeds 5MB limit.';
                                                                setErrors(prev => ({ ...prev, [name]: sizeError }));
                                                                triggerValidationPopup(sizeError);
                                                                e.target.value = '';
                                                                return;
                                                            } else {
                                                                setErrors(prev => ({ ...prev, [name]: '' }));
                                                            }

                                                            if (file.type.startsWith('image/')) {
                                                                setCurrentAttachmentField(name);
                                                                const reader = new FileReader();
                                                                reader.onload = () => {
                                                                    setTempImage(reader.result);
                                                                    setIsCropping(true);
                                                                };
                                                                reader.readAsDataURL(file);
                                                                return;
                                                            }
                                                        }
                                                        handleEditChange(e);
                                                    }}
                                                    className="text-xs file:mr-2 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                                />
                                            )}
                                            {errors[key] && <p className="text-red-500 text-[10px] font-bold mt-1">{errors[key]}</p>}
                                        </div>
                                    </div>
                                );
                            }

                            const isReadOnly = isSubadmin
                                ? ['name', 'pan_number', 'dob', 'asst_year', 'mobile_no', 'apply_date'].includes(key)
                                : (['asst_year', 'apply_date'].includes(key) || (hasExistingItrs && ['name', 'pan_number', 'dob'].includes(key)));

                            const fieldName = key;
                            // required HTML attr only for mandatory (is_recommended) fields
                            const required = mandatoryFields.includes(fieldName);

                            let content = null;
                            if (fieldName === 'customer_type') {
                                content = (
                                    <>
                                        <select
                                            id={fieldName}
                                            name={fieldName}
                                            value={editFormData[fieldName] || ''}
                                            onChange={onInputChange}
                                            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                                            required={required}
                                        >
                                            <option value="">Select</option>
                                            <option value="PRIME">PRIME</option>
                                            <option value="NON PRIME">NON PRIME</option>
                                        </select>
                                        {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
                                    </>
                                );
                            } else if (fieldName === 'income_slab') {
                                content = (
                                    <>
                                        <select
                                            id={fieldName}
                                            name={fieldName}
                                            value={editFormData[fieldName] || ''}
                                            onChange={onInputChange}
                                            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                                            required={required}
                                        >
                                            <option value="">Select</option>
                                            <option value="0 TO 3 LAC">0 TO 3 LAC</option>
                                            <option value="3 TO 5 LAC">3 TO 5 LAC</option>
                                            <option value="5 TO 7 LAC">5 TO 7 LAC</option>
                                            <option value="7 TO 12 LAC">7 TO 12 LAC</option>
                                            <option value="12 LAC ABOVE">12 LAC ABOVE</option>
                                        </select>
                                        {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
                                    </>
                                );
                            } else if (fieldName === 'income_type') {
                                content = (
                                    <>
                                        <select
                                            id={fieldName}
                                            name={fieldName}
                                            value={editFormData[fieldName] || ''}
                                            onChange={onInputChange}
                                            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                                            required={required}
                                        >
                                            <option value="">Select</option>
                                            <option value="Salary">Salary</option>
                                            <option value="Business">Business</option>
                                        </select>
                                        {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
                                    </>
                                );
                            } else if (fieldName === 'filling_type') {
                                content = (
                                    <>
                                        <select
                                            id={fieldName}
                                            name={fieldName}
                                            value={editFormData[fieldName] || ''}
                                            onChange={onInputChange}
                                            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                                            required={required}
                                        >
                                            <option value="">Select</option>
                                            <option value="NEW">NEW</option>
                                            <option value="RENEW">RENEW</option>
                                        </select>
                                        {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
                                    </>
                                );
                            } else if (fieldName === 'comment_box' || fieldName === 'address' || fieldName === 'reason') {
                                content = (
                                    <>
                                        <textarea
                                            id={fieldName}
                                            name={fieldName}
                                            value={editFormData[fieldName] || ''}
                                            onChange={onInputChange}
                                            rows="3"
                                            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                                            required={required}
                                        />
                                        {errors[fieldName] && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors[fieldName]}</p>}
                                    </>
                                );
                            } else {
                                const type = fieldName.includes('password') ? 'password'
                                    : fieldName.includes('email') ? 'email'
                                        : (fieldName.includes('mobile') || fieldName.includes('number')) ? 'tel'
                                            : fieldName === 'dob' ? 'date'
                                                : 'text';

                                content = (
                                    <div className="relative">
                                        <input
                                            type={type === 'password' && showPasswords[fieldName] ? 'text' : type}
                                            id={fieldName}
                                            name={fieldName}
                                            value={fieldName === 'dob' && editFormData[fieldName] && !isNaN(new Date(editFormData[fieldName]).getTime())
                                                ? new Date(editFormData[fieldName]).toISOString().split('T')[0]
                                                : (editFormData[fieldName] || '')}
                                            onChange={onInputChange}
                                            onBlur={
                                                fieldName === 'pan_number' ? handlePanBlur :
                                                    fieldName === 'mail_id' ? handleEmailBlur : undefined
                                            }
                                            disabled={isReadOnly}
                                            onKeyDown={(type === 'number' || fieldName.includes('number') || fieldName.includes('mobile')) ? handleNumericKeyDown : undefined}
                                            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors[fieldName] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'} ${isReadOnly ? 'bg-gray-100 cursor-not-allowed' : ''} ${type === 'password' ? 'pr-10' : ''}`}
                                            required={required}
                                        />
                                        {type === 'password' && isSubadmin && (
                                            <button
                                                type="button"
                                                onClick={() => togglePasswordVisibility(fieldName)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
                                                title={showPasswords[fieldName] ? 'Hide Password' : 'Show Password'}
                                            >
                                                {showPasswords[fieldName] ? <FaEyeSlash /> : <FaEye />}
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
                            }

                            return (
                                <div key={fieldName}>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {fieldName.replace(/_/g, ' ')}
                                        {required && <span className="text-red-500 ml-1">*</span>}
                                    </label>
                                    {content}
                                </div>
                            );
                        });
                    })()}
                    <div className="md:col-span-3 flex justify-end gap-4 mt-4 border-t pt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-2 bg-gray-100 text-gray-700 font-bold rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2 bg-[#7A306D] text-white font-bold rounded-lg hover:bg-purple-800 transition-colors shadow-md shadow-purple-200"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>

            {/* Image Cropping Modal */}
            {isCropping && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-75 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative">
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                <i className="fas fa-crop-alt text-blue-500"></i>
                                Crop Image
                            </h3>
                            <button
                                onClick={() => {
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
                                        onClick={() => setAspect(1)}
                                        className={`px-3 py-1 text-xs rounded-lg font-bold border transition-all ${aspect === 1 ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                                    >
                                        1:1
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAspect(4 / 3)}
                                        className={`px-3 py-1 text-xs rounded-lg font-bold border transition-all ${aspect === 4 / 3 ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                                    >
                                        4:3
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAspect(16 / 9)}
                                        className={`px-3 py-1 text-xs rounded-lg font-bold border transition-all ${aspect === 16 / 9 ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                                    >
                                        16:9
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAspect(null)}
                                        className={`px-3 py-1 text-xs rounded-lg font-bold border transition-all ${aspect === null ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                                    >
                                        Free
                                    </button>
                                </div>
                            </div>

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
        </div>
    );
};

export default EditCustomerModal;
