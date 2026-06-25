import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API from '../../api/axios';
import Swal from 'sweetalert2';
import { FaRegCopy, FaTrash, FaEdit, FaEye, FaEyeSlash } from "react-icons/fa";
import { IoMdClose } from 'react-icons/io';


const ViewCustomerModal = ({ isOpen, onClose, customerViewData, openEditModal, closeCustomerViewModal, setPreviewFile, setPreviewType, setShowModal, caList = [], onAssignCA, onReject, permissions = {}, flowPermissions = {}, onRefresh }) => {
    const [isSubadmin, setIsSubadmin] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState({});
    const [selectedCaId, setSelectedCaId] = useState('');
    const [assigningLoading, setAssigningLoading] = useState(false);
    const [isAgreed, setIsAgreed] = useState(false);
    const [requiredFields, setRequiredFields] = useState([]);
    const [showPassword, setShowPassword] = useState({});
    const [itrExistsForYear, setItrExistsForYear] = useState(false);

    useEffect(() => {
        const checkItrExistence = async () => {
            const customerId = customerViewData.customer_id || customerViewData.id;
            const asstYear = customerViewData.asst_year;
            if (isOpen && customerId && asstYear) {
                try {
                    const response = await API.get(`/itr/check-exists/${customerId}/${asstYear}`);
                    setItrExistsForYear(response.data.exists);
                } catch (error) {
                    console.error('Error checking ITR existence:', error);
                    setItrExistsForYear(false);
                }
            } else {
                setItrExistsForYear(false);
            }
        };

        checkItrExistence();
    }, [isOpen, customerViewData.id, customerViewData.customer_id, customerViewData.asst_year]);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        setIsSubadmin(user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);

        const fetchFormFields = async () => {
            try {
                const response = await API.get('/superadmin/customer-form-fields/public');
                // Filter for fields where is_required is exactly 1 (or true)
                const required = response.data
                    .filter(field => field.is_required === 1 || field.is_required === true)
                    .map(field => field.field_name);
                setRequiredFields(required);
            } catch (error) {
                console.error('Error fetching form fields:', error);
            }
        };

        if (isOpen) {
            fetchFormFields();
        }
    }, [isOpen]);

    const handleFileSelect = (e, docKey) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFiles(prev => ({
                ...prev,
                [docKey]: file
            }));
        }
    };

    const handleFileUpload = async () => {
        if (Object.keys(selectedFiles).length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'No Documents Selected',
                text: 'Please select at least one document to upload.',
                confirmButtonColor: '#7A306D'
            });
            return;
        }

        const result = await Swal.fire({
            title: 'Confirm Upload',
            text: 'Are you sure you want to upload the selected documents?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#7A306D',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, upload!'
        });

        if (!result.isConfirmed) {
            return;
        }

        setUploading(true);
        const uploadPromises = Object.entries(selectedFiles).map(async ([docKey, file]) => {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('docType', docKey);

            return API.post(
                `/subadmin/upload-subadmin-doc/${customerViewData.itr_id}`,
                formData,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                }
            );
        });

        try {
            await Promise.all(uploadPromises);
            Swal.fire({
                icon: 'success',
                title: 'Success!',
                text: 'Documents uploaded successfully!',
                confirmButtonColor: '#7A306D'
            });
            setSelectedFiles({});
            if (onRefresh) await onRefresh(); // Trigger refresh without reload
        } catch (error) {
            console.error('Upload error:', error);
            Swal.fire({
                icon: 'error',
                title: 'Upload Failed',
                text: 'Failed to upload one or more documents.',
                confirmButtonColor: '#7A306D'
            });
        } finally {
            setUploading(false);
        }
    };

    const handleRemoveDoc = async (docKey) => {
        const docLabel = docKey === 'Subadmin_doc1' ? 'Tax-26-AS' : docKey === 'Subadmin_doc2' ? 'Form-16' : docKey.replace(/_/g, ' ');
        const result = await Swal.fire({
            title: 'Are you sure?',
            text: `You want to remove ${docLabel}?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, remove it!'
        });

        if (!result.isConfirmed) {
            return;
        }

        try {
            await API.delete(
                `/subadmin/remove-subadmin-doc/${customerViewData.itr_id}`,
                {
                    params: { docType: docKey }
                }
            );
            Swal.fire({
                icon: 'success',
                title: 'Removed!',
                text: 'Document removed successfully!',
                confirmButtonColor: '#7A306D'
            });
            if (onRefresh) await onRefresh(); // Refresh to update preview tanpa reload
        } catch (error) {
            console.error('Error removing document:', error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: error.response?.data?.message || 'Failed to remove document.',
                confirmButtonColor: '#7A306D'
            });
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true,
            didOpen: (toast) => {
                toast.addEventListener('mouseenter', Swal.stopTimer)
                toast.addEventListener('mouseleave', Swal.resumeTimer)
            }
        });

        Toast.fire({
            icon: 'success',
            title: 'Copied successfully'
        });
    };

    const getFileUrl = (path) => {
        if (!path) return '';
        if (typeof path === 'string' && (path.startsWith('http') || path.startsWith('/') || path.startsWith('blob:'))) return path;
        return `/api/uploads/${path}`;
    };

    const copyableFields = ['pan_number', 'adhar_number', 'account_number', 'ifsc_code', 'mail_id', 'mobile_no', 'password', "itr_password"];

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 pt-10 pb-10 px-2 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg w-full border max-w-5xl max-h-full overflow-auto relative">
                <button
                    onClick={onClose}
                    className="absolute top-6 right-4 text-white hover:text-gray-200 transition-colors z-10"
                >
                    <IoMdClose size={24} />
                </button>
                <div className="px-6 py-4 bg-[#7A306D] text-white flex justify-between items-center shrink-0 shadow-lg mb-2">
                    <div className="flex items-center gap-4">
                        <div className="bg-white/20 p-2.5 rounded-xl backdrop-blur-md shadow-inner">
                            <i className="fas fa-user-circle text-2xl"></i>
                        </div>
                        <div>
                            <h3 className="text-xl font-bold tracking-tight">Customer Information</h3>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                <p className="text-purple-100 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1 opacity-80">
                                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                                    Details Profile Overview
                                </p>
                                {isSubadmin && (customerViewData.agent_name || customerViewData.agent_mobile) && (
                                    <>
                                        <div className="h-3 w-px bg-white/20 hidden md:block"></div>
                                        <p className="text-purple-100 text-[10px] font-bold flex items-center gap-2">
                                            <i className="fas fa-user-tie opacity-70"></i>
                                            Agent: <span className="text-white bg-white/10 px-2 py-0.5 rounded border border-white/10">{customerViewData.agent_name || 'N/A'}</span>
                                        </p>
                                        <p className="text-purple-100 text-[10px] font-bold flex items-center gap-2">
                                            <i className="fas fa-mobile-alt opacity-70"></i>
                                            Mob: <span className="text-white bg-white/10 px-2 py-0.5 rounded border border-white/10">{customerViewData.agent_mobile || 'N/A'}</span>
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {isSubadmin ? (customerViewData.status !== 'Filled' && customerViewData.status !== 'Completed' && customerViewData.status !== "E-verification" && <button
                            title="Edit Customer Details"
                            className="flex items-center gap-2 px-4 mr-5 py-2 bg-white/10 hover:bg-white text-white hover:text-[#7A306D] border border-white/20 rounded-xl transition-all duration-300 group active:scale-95 shadow-sm"
                            onClick={() => {
                                openEditModal(customerViewData);
                                closeCustomerViewModal();
                            }}
                        >
                            <FaEdit className="h-5 w-5 transition-transform group-hover:rotate-12" />
                            <span className="text-sm font-bold">Edit</span>
                        </button>) : (!itrExistsForYear && <button
                            title="Edit Customer Details"
                            className="flex items-center gap-2 px-4 mr-5 py-2 bg-white/10 hover:bg-white text-white hover:text-[#7A306D] border border-white/20 rounded-xl transition-all duration-300 group active:scale-95 shadow-sm"
                            onClick={() => {
                                openEditModal(customerViewData);
                                closeCustomerViewModal();
                            }}
                        >
                            <FaEdit className="h-5 w-5 transition-transform group-hover:rotate-12" />
                            <span className="text-sm font-bold">Edit</span>
                        </button>)}
                    </div>
                </div>
                <div className="grid grid-cols-1 p-5 md:grid-cols-3 gap-6">
                    {Object.keys(customerViewData).map((key) => {
                        // Exclude only internal system metadata that is NOT in customer_form_fields
                        // Exclude only internal system metadata that is NOT relevant for display
                        const internalExclusions = ['id', 'agent_id', 'created_at', 'updated_at', 'customer_id', 'otp_check', 'ca_id', 'ca_upload', 'subadmin_send', 'superadmin_send', 'ca_send', 'agentedit', 'itr_id', 'customer_agent_id', 'profile_photo', 'password', 'itr_password'];

                        if (internalExclusions.includes(key)) return null;

                        // New: Check agent-level permission from localStorage (for current logged in agent)
                        const agentinfo = JSON.parse(localStorage.getItem('user') || '{}');
                        if (key === 'customer_type' && agentinfo.customer_type !== 1) return null;

                        // Filtering logic:
                        // For subadmins, use the passed permissions object.
                        // For others (agents), use the requiredFields from the public config.
                        // Specific override: Always allow asst_year for subadmins
                        const isAllowed = isSubadmin
                            ? (permissions[key] === 1 || key === 'asst_year')
                            : requiredFields.includes(key);

                        if (!isAllowed) {
                            return null;
                        }

                        const isAttachment = key.startsWith('attachments_');

                        if (isAttachment && !customerViewData[key]) {
                            return null;
                        }

                        if (isAttachment && customerViewData[key]) {
                            const isPdf = customerViewData[key].toLowerCase().endsWith('.pdf');
                            return (
                                <div key={key} className=":col-span-2">
                                    <label className="block text-sm font-medium inline-block text-gray-700 mb-2">
                                        {key === 'asst_year'
                                            ? 'Assessment Year'
                                            : (key === 'attachments_1'
                                                ? 'PAN card'
                                                : (key === 'attachments_2'
                                                    ? 'Aadhar card'
                                                    : (key === 'attachments_3'
                                                        ? 'Passbook'
                                                        : key.replace(/_/g, ' ').charAt(0).toUpperCase() + key.replace(/_/g, ' ').slice(1).toLowerCase())))}
                                    </label>
                                    <div className="mt-1 flex items-center space-x-2">
                                        {isPdf ? (
                                            <div
                                                onClick={() => {
                                                    setPreviewFile(getFileUrl(customerViewData[key]));
                                                    setPreviewType('pdf');
                                                    setShowModal(true);
                                                }}
                                                className="cursor-pointer flex items-center space-x-2"
                                            >
                                                <iframe
                                                    src={getFileUrl(customerViewData[key])}
                                                    className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                                                    title="PDF Preview"
                                                ></iframe>
                                                <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1 bg-blue-500'>PDF</p>
                                            </div>
                                        ) : (
                                            <img
                                                src={getFileUrl(customerViewData[key])}
                                                alt={key}
                                                className="w-[235px] h-[235px] object-cover cursor-pointer shadow-md border border-gray-300 rounded"
                                                onClick={() => {
                                                    setPreviewFile(getFileUrl(customerViewData[key]));
                                                    setPreviewType('image');
                                                    setShowModal(true);
                                                }}
                                            />
                                        )}
                                    </div>
                                </div>
                            );
                        }
                        if (copyableFields.includes(key)) {
                            return (
                                <div key={key}>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {key === 'asst_year'
                                            ? 'Assessment Year'
                                            : (key === 'attachments_1'
                                                ? 'PAN card'
                                                : (key === 'attachments_2'
                                                    ? 'Aadhar card'
                                                    : (key === 'attachments_3'
                                                        ? 'Passbook'
                                                        : key.replace(/_/g, ' ').charAt(0).toUpperCase() + key.replace(/_/g, ' ').slice(1).toLowerCase())))}
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={key === 'itr_password' && !showPassword[key] ? 'password' : 'text'}
                                            value={customerViewData[key] || ''}
                                            disabled
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 pr-20"
                                        />
                                        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                                            {key === 'itr_password' && isSubadmin && (
                                                <button
                                                    onClick={() => setShowPassword(prev => ({ ...prev, [key]: !prev[key] }))}
                                                    className="text-gray-400 hover:text-blue-600 transition-colors"
                                                    title={showPassword[key] ? 'Hide Password' : 'Show Password'}
                                                >
                                                    {showPassword[key] ? <FaEyeSlash /> : <FaEye />}
                                                </button>
                                            )}
                                            <button
                                                onClick={() => copyToClipboard(customerViewData[key] || '')}
                                                className="text-gray-400 hover:text-blue-600 transition-colors"
                                                title={`Copy ${key.replace(/_/g, ' ')}`}
                                            >
                                                <FaRegCopy />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        }
                        return (
                            <div key={key}>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    {key === 'asst_year' ? 'Assessment Year' : key.replace(/_/g, ' ').charAt(0).toUpperCase() + key.replace(/_/g, ' ').slice(1).toLowerCase()}
                                </label>
                                <input
                                    type="text"
                                    value={key === 'dob' && customerViewData[key] && !isNaN(new Date(customerViewData[key]).getTime())
                                        ? new Date(customerViewData[key]).toLocaleDateString('en-GB')
                                        : (customerViewData[key] || '')}
                                    disabled
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                                />
                            </div>
                        );
                    })}
                </div>
                {isSubadmin && flowPermissions.flow !== 0 && (
                    <div className="mt-6 bg-gray-100 p-4">
                        <h3 className="text-xl font-semibold mb-4">Documents to Upload</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {['Subadmin_doc1', 'Subadmin_doc2', 'Ca_doc1', 'Ca_doc2', 'Ca_doc3', 'Superadmin_doc1'].map((docKey) => {
                                const docValue = customerViewData[docKey];
                                const isSubadminDoc = ['Subadmin_doc1', 'Subadmin_doc2'].includes(docKey);

                                if (docValue) {
                                    const isPdf = docValue.toLowerCase().endsWith('.pdf');
                                    return (
                                        <div key={docKey} className="md:col-span-1">
                                            <label className="block text-sm font-medium text-gray-700 mb-2">{docKey === 'Subadmin_doc1' ? 'Tax-26-AS' : docKey === 'Subadmin_doc2' ? 'Form-16' : docKey.replace(/_/g, ' ')}</label>
                                            <div className="mt-1 flex items-start space-x-2">
                                                {isPdf ? (
                                                    <div
                                                        onClick={() => {
                                                            setPreviewFile(docValue);
                                                            setPreviewType('pdf');
                                                            setShowModal(true);
                                                        }}
                                                        className="cursor-pointer flex items-center space-x-2"
                                                    >
                                                        <iframe
                                                            src={docValue}
                                                            className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                                                            title="PDF Preview"
                                                        ></iframe>
                                                        <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1 bg-blue-500'>PDF</p>
                                                    </div>
                                                ) : (
                                                    <img
                                                        src={docValue}
                                                        alt={docKey}
                                                        className="w-[235px] h-[235px] object-cover cursor-pointer shadow-md border border-gray-300 rounded"
                                                        onClick={() => {
                                                            setPreviewFile(docValue);
                                                            setPreviewType('image');
                                                            setShowModal(true);
                                                        }}
                                                    />
                                                )}
                                                {customerViewData.status === 'In Progress' && (
                                                    <button
                                                        onClick={() => handleRemoveDoc(docKey)}
                                                        className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors self-start"
                                                        title="Remove Document"
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                } else if (isSubadminDoc && customerViewData.status === 'In Progress') {
                                    const selectedFile = selectedFiles[docKey];
                                    return (
                                        <div key={docKey}>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">{docKey === 'Subadmin_doc1' ? 'Tax-26-AS' : docKey === 'Subadmin_doc2' ? 'Form-16' : docKey.replace(/_/g, ' ')}</label>
                                            <input
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={(e) => handleFileSelect(e, docKey)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                disabled={uploading}
                                            />
                                            {selectedFile && (
                                                <div className="mt-2">
                                                    <label className="block text-sm font-medium text-gray-600 mb-2">Selected File Preview:</label>
                                                    <div className="mt-1 flex items-center space-x-2">
                                                        {selectedFile.type === 'application/pdf' ? (
                                                            <div className="cursor-pointer flex items-center space-x-2">
                                                                <iframe
                                                                    src={URL.createObjectURL(selectedFile)}
                                                                    className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                                                                    title="PDF Preview"
                                                                ></iframe>
                                                                <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1 bg-blue-500'>PDF</p>
                                                            </div>
                                                        ) : (
                                                            <img
                                                                src={URL.createObjectURL(selectedFile)}
                                                                alt={`Selected ${docKey}`}
                                                                className="w-[235px] h-[235px] object-cover cursor-pointer shadow-md border border-gray-300 rounded"
                                                            />
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                }
                                return null;
                            })}
                        </div>
                        {customerViewData.status === 'In Progress' && (
                            <div className="mt-4 flex justify-end gap-4">
                                <button
                                    type="button"
                                    onClick={() => setSelectedFiles({})}
                                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                                    disabled={uploading}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleFileUpload}
                                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400"
                                    disabled={uploading}
                                >
                                    {uploading ? 'Uploading...' : 'Upload Documents'}
                                </button>
                            </div>
                        )}
                    </div>
                )}
                {isSubadmin && (
                    <div className="mt-6 bg-gray-100 p-4 border-t border-gray-200">
                        {customerViewData.status === 'In Progress' && JSON.parse(localStorage.getItem('user') || '{}').reject && (
                            <div className="mb-4 flex justify-end">
                                <button
                                    onClick={onReject}
                                    className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm"
                                >
                                    Reject Application
                                </button>
                            </div>
                        )}
                        {flowPermissions.ca_change !== 0 && (
                            <>
                                <h3 className="text-xl font-semibold mb-4 text-gray-800">Assign Chartered Accountant</h3>
                                {customerViewData.ca_id ? (
                                    <div className="flex flex-col gap-2">
                                        <label className="text-sm font-medium text-gray-700">Assigned CA</label>
                                        <div className="p-3 bg-white border border-gray-300 rounded-md text-gray-800 font-medium">
                                            <i className="fas fa-user-tie mr-2 text-blue-600"></i>
                                            {caList.find(ca => ca.id === customerViewData.ca_id)?.name || 'Assigned'}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Select CA to Assign</label>
                                            <select
                                                value={selectedCaId}
                                                onChange={(e) => setSelectedCaId(e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                                                disabled={assigningLoading}
                                            >
                                                <option value="">-- Choose CA --</option>
                                                {caList.map(ca => (
                                                    <option key={ca.id} value={ca.id}>{ca.name}</option>
                                                ))}
                                            </select>
                                            <div className="flex items-center mt-2 relative group w-fit">
                                                <input
                                                    type="checkbox"
                                                    id="agreeCondition"
                                                    checked={isAgreed}
                                                    onChange={(e) => setIsAgreed(e.target.checked)}
                                                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                                                />
                                                <label htmlFor="agreeCondition" className="ml-2 text-sm font-medium text-gray-900 cursor-pointer border-b border-dotted border-gray-500">
                                                    Agree on condition
                                                </label>

                                                <div className="absolute bottom-full left-0 mb-2 w-64 p-3 bg-gray-800 text-white text-xs rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none">
                                                    Checked all the information and then you assign the ca for once won't change it again and uploaded the correct document
                                                    <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-gray-800"></div>
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            onClick={async () => {
                                                if (!selectedCaId) {
                                                    Swal.fire({
                                                        icon: 'info',
                                                        title: 'Wait!',
                                                        text: 'Please select a CA first.',
                                                        confirmButtonColor: '#3085d6'
                                                    });
                                                    return;
                                                }

                                                const confirmResult = await Swal.fire({
                                                    title: 'Confirm Assignment',
                                                    text: 'Are you sure you want to assign this CA? This action will also update the ITR status to "Filled" and can only be done once.',
                                                    icon: 'question',
                                                    showCancelButton: true,
                                                    confirmButtonColor: '#3085d6',
                                                    cancelButtonColor: '#d33',
                                                    confirmButtonText: 'Yes, Assign CA!'
                                                });

                                                if (confirmResult.isConfirmed) {
                                                    setAssigningLoading(true);
                                                    try {
                                                        await onAssignCA(customerViewData.itr_id || customerViewData.id, selectedCaId);
                                                        await Swal.fire({
                                                            icon: 'success',
                                                            title: 'Assigned!',
                                                            text: 'CA assigned and status updated to Filled!',
                                                            confirmButtonColor: '#3085d6'
                                                        });
                                                        // Close the modal after successful assignment
                                                        onClose();
                                                    } catch (err) {
                                                        Swal.fire({
                                                            icon: 'error',
                                                            title: 'Failed',
                                                            text: 'Failed to assign CA. Please try again.',
                                                            confirmButtonColor: '#3085d6'
                                                        });
                                                    } finally {
                                                        setAssigningLoading(false);
                                                    }
                                                }
                                            }}
                                            disabled={assigningLoading || !selectedCaId || !isAgreed}
                                            className={`px-6 py-2 rounded-md text-white font-medium transition-colors ${assigningLoading || !selectedCaId || !isAgreed ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                                        >
                                            {assigningLoading ? 'Assigning...' : 'Assign CA & Mark as Filled'}
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                        {customerViewData.ca_id === null && flowPermissions.ca_change === 0 && (
                            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-600 text-sm italic">
                                <i className="fas fa-exclamation-triangle mr-2"></i>
                                CA assignment is restricted for your account.
                            </div>
                        )}
                    </div>
                )}
                <div className="flex justify-end gap-4 mt-4 pb-5 px-5">
                    {isSubadmin ? (customerViewData.status !== 'Filled' && customerViewData.status !== 'Completed' && customerViewData.status !== "E-verification" && <button
                        type="button"
                        onClick={() => {
                            openEditModal(customerViewData);
                            closeCustomerViewModal();
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                        Edit
                    </button>) : (!itrExistsForYear && <button
                        type="button"
                        onClick={() => {
                            openEditModal(customerViewData);
                            closeCustomerViewModal();
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                        Edit
                    </button>)}
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ViewCustomerModal;
