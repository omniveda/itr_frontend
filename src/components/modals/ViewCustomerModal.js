import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API from '../../api/axios';
import Swal from 'sweetalert2';
import { FaRegCopy, FaTrash } from "react-icons/fa";

const ViewCustomerModal = ({ isOpen, onClose, customerViewData, openEditModal, closeCustomerViewModal, setPreviewFile, setPreviewType, setShowModal, caList = [], onAssignCA, onReject, permissions = {}, flowPermissions = {} }) => {
    const [isSubadmin, setIsSubadmin] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState({});
    const [selectedCaId, setSelectedCaId] = useState('');
    const [assigningLoading, setAssigningLoading] = useState(false);
    const [isAgreed, setIsAgreed] = useState(false);
    const [requiredFields, setRequiredFields] = useState([]);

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
            alert('Please select at least one document to upload.');
            return;
        }

        if (!window.confirm('Are you sure you want to upload the selected documents?')) {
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
            alert('Documents uploaded successfully!');
            setSelectedFiles({});
            window.location.reload(); // Simple refresh to show updated data
        } catch (error) {
            console.error('Upload error:', error);
            alert('Failed to upload one or more documents.');
        } finally {
            setUploading(false);
        }
    };

    const handleRemoveDoc = async (docKey) => {
        if (!window.confirm(`Are you sure you want to remove ${docKey.replace(/_/g, ' ')}?`)) {
            return;
        }

        try {
            await API.delete(
                `/subadmin/remove-subadmin-doc/${customerViewData.itr_id}`,
                {
                    params: { docType: docKey }
                }
            );
            alert('Document removed successfully!');
            window.location.reload(); // Refresh to update preview
        } catch (error) {
            console.error('Error removing document:', error);
            alert(error.response?.data?.message || 'Failed to remove document.');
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

    const copyableFields = ['pan_number', 'adhar_number', 'account_number', 'ifsc_code', 'mail_id', 'mobile_no', 'password', "itr_password"];

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-5xl max-h-full overflow-auto">
                <h2 className="text-2xl font-semibold mb-4">View Customer Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Object.keys(customerViewData).map((key) => {
                        // Exclude only internal system metadata that is NOT in customer_form_fields
                        // Exclude only internal system metadata that is NOT relevant for display
                        const internalExclusions = ['id', 'agent_id', 'created_at', 'updated_at', 'customer_id', 'otp_check', 'ca_id', 'ca_upload', 'subadmin_send', 'superadmin_send', 'ca_send', 'agentedit', 'itr_id', 'customer_agent_id'];

                        if (internalExclusions.includes(key)) return null;

                        // Filtering logic:
                        // For subadmins, use the passed permissions object.
                        // For others (agents), use the requiredFields from the public config.
                        const isAllowed = isSubadmin
                            ? permissions[key] === 1
                            : requiredFields.includes(key);

                        if (!isAllowed) {
                            return null;
                        }

                        const isAttachment = key.startsWith('attachments_');

                        if (isAttachment && customerViewData[key]) {
                            const isPdf = customerViewData[key].toLowerCase().endsWith('.pdf');
                            return (
                                <div key={key} className=":col-span-2">
                                    <label className="block text-sm font-medium inline-block text-gray-700 mb-2">{key.replace(/_/g, ' ').charAt(0).toUpperCase() + key.replace(/_/g, ' ').slice(1).toLowerCase()}</label>
                                    <div className="mt-1 flex items-center space-x-2">
                                        {isPdf ? (
                                            <div
                                                onClick={() => {
                                                    setPreviewFile(`/api/uploads/${customerViewData[key]}`);
                                                    setPreviewType('pdf');
                                                    setShowModal(true);
                                                }}
                                                className="cursor-pointer flex items-center space-x-2"
                                            >
                                                <iframe
                                                    src={`/api/uploads/${customerViewData[key]}`}
                                                    className="w-[240px] h-[235px] shadow-md border border-gray-300 rounded"
                                                    title="PDF Preview"
                                                ></iframe>
                                                <p className='text-white rounded-md text-xs hover:bg-blue-800 px-3 py-1 bg-blue-500'>PDF</p>
                                            </div>
                                        ) : (
                                            <img
                                                src={`/api/uploads/${customerViewData[key]}`}
                                                alt={key}
                                                className="w-[235px] h-[235px] object-cover cursor-pointer shadow-md border border-gray-300 rounded"
                                                onClick={() => {
                                                    setPreviewFile(`/api/uploads/${customerViewData[key]}`);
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
                                    <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ').charAt(0).toUpperCase() + key.replace(/_/g, ' ').slice(1).toLowerCase()}</label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={customerViewData[key] || ''}
                                            disabled
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 pr-10"
                                        />
                                        <button
                                            onClick={() => copyToClipboard(customerViewData[key] || '')}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
                                            title={`Copy ${key.replace(/_/g, ' ')}`}
                                        >
                                            <FaRegCopy />
                                        </button>
                                    </div>
                                </div>
                            );
                        }
                        return (
                            <div key={key}>
                                <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ').charAt(0).toUpperCase() + key.replace(/_/g, ' ').slice(1).toLowerCase()}</label>
                                <input
                                    type="text"
                                    value={customerViewData[key] || ''}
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
                                            <label className="block text-sm font-medium text-gray-700 mb-2">{docKey.replace(/_/g, ' ')}</label>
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
                                                {isSubadminDoc && !customerViewData.ca_send && (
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
                                } else if (isSubadminDoc) {
                                    const selectedFile = selectedFiles[docKey];
                                    return (
                                        <div key={docKey}>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">{docKey.replace(/_/g, ' ')}</label>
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
                        <div className="mt-4 flex justify-end gap-4">
                            <button
                                type="button"
                                onClick={() => setSelectedFiles({})}
                                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                                disabled={uploading}
                            >
                                Cancel
                            </button>
                            {customerViewData.status !== 'Filled' && customerViewData.status !== 'Completed' && customerViewData.status !== "E-verification" && (
                                <button
                                    type="button"
                                    onClick={handleFileUpload}
                                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400"
                                    disabled={uploading}
                                >
                                    {uploading ? 'Uploading...' : 'Upload Documents'}
                                </button>
                            )}
                        </div>
                    </div>
                )}
                {isSubadmin && (
                    <div className="mt-6 bg-gray-100 p-4 border-t border-gray-200">
                        {customerViewData.status === 'In Progress' && flowPermissions.rejected !== 0 && JSON.parse(localStorage.getItem('user') || '{}').reject && (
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
                                        <div className="flex justify-end">
                                            <button
                                                onClick={async () => {
                                                    if (!selectedCaId) {
                                                        alert('Please select a CA first.');
                                                        return;
                                                    }
                                                    if (window.confirm('Are you sure you want to assign this CA? This action will also update the ITR status to "Filled" and can only be done once.')) {
                                                        setAssigningLoading(true);
                                                        try {
                                                            await onAssignCA(customerViewData.itr_id || customerViewData.id, selectedCaId);
                                                            alert('CA assigned and status updated to Filled!');
                                                        } catch (err) {
                                                            alert('Failed to assign CA. Please try again.');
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
                <div className="flex justify-end gap-4 mt-4">
                    {isSubadmin ? (customerViewData.status !== 'Filled' && customerViewData.status !== 'Completed' && customerViewData.status !== "E-verification" && <button
                        type="button"
                        onClick={() => {
                            openEditModal(customerViewData);
                            closeCustomerViewModal();
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                        Edit Customer
                    </button>) : <button
                        type="button"
                        onClick={() => {
                            openEditModal(customerViewData);
                            closeCustomerViewModal();
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                        Edit Customer
                    </button>}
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
