import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API from '../../api/axios';
import { IoMdClose } from 'react-icons/io';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

const EditCustomerModal = ({ isOpen, onClose, editFormData, handleEditChange, handleEditSubmit, setPreviewFile, setPreviewType, setShowModal, permissions = {} }) => {
    const [isSubadmin, setIsSubadmin] = useState(false);
    const [requiredFields, setRequiredFields] = useState([]);
    const [showPassword, setShowPassword] = useState({});

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        setIsSubadmin(user.issubadmin === true || user.issubadmin === 'subadmin' || user.issubadmin === 'true' || user.issubadmin === 1);

        const fetchFormFields = async () => {
            try {
                const response = await API.get('/superadmin/customer-form-fields/public');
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

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 px-2 bg-black/60 backdrop-blur-sm transition-opacity duration-300 pt-6 pb-6 flex justify-center items-center z-50">
            <div className="bg-white rounded-xl w-full max-w-5xl border max-h-full overflow-auto relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-white hover:text-gray-200 transition-colors z-10"
                >
                    <IoMdClose size={24} />
                </button>
                <h2 className="text-2xl font-semibold mb-4 text-white p-6 bg-[#7A306D]">Edit Customer</h2>
                <form onSubmit={handleEditSubmit} className="grid grid-cols-1 p-6 md:grid-cols-3 gap-6">
                    {(() => {
                        const allKeys = Array.from(new Set([...Object.keys(editFormData), 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'attachments_6']));
                        const internalExclusions = ['id', 'itr_id', 'agent_id', 'created_at', 'updated_at', 'customer_id', 'otp_check', 'ca_id', 'ca_upload', 'subadmin_send', 'superadmin_send', 'ca_send', 'agentedit', 'status', 'updated_date', 'customer_agent_id', 'profile_photo', 'password'];

                        return allKeys.map((key) => {
                            if (internalExclusions.includes(key)) return null;

                            const isAllowed = isSubadmin
                                ? (permissions[key] === 1 || key === 'asst_year')
                                : requiredFields.includes(key);

                            if (!isAllowed) return null;

                            if (key.startsWith('attachments_')) {
                                const attachmentValue = editFormData[key];
                                const isFileObject = attachmentValue instanceof File;
                                const isStringUrl = typeof attachmentValue === 'string' && attachmentValue !== '';

                                let previewUrl = null;
                                let isPdf = false;

                                if (isFileObject) {
                                    previewUrl = URL.createObjectURL(attachmentValue);
                                    isPdf = attachmentValue.type === 'application/pdf';
                                } else if (isStringUrl) {
                                    previewUrl = attachmentValue.startsWith('https') ? attachmentValue : `/api/uploads/${attachmentValue}`;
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
                                                </div>
                                            ) : (
                                                <div className="w-[150px] h-[100px] flex items-center justify-center border-2 border-dashed border-gray-300 rounded text-gray-400 text-xs">
                                                    No file uploaded
                                                </div>
                                            )}
                                            <input
                                                type="file"
                                                name={key}
                                                onChange={handleEditChange}
                                                className="text-xs file:mr-2 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                            />
                                        </div>
                                    </div>
                                );
                            }

                            const isReadOnly = key === 'name' || key === 'pan_number' || key === 'dob' || key === 'asst_year' || key === 'mobile_no' || key === 'apply_date';

                            const onInputChange = (e) => {
                                let { name, value } = e.target;
                                if (name === 'name' || name === 'father_name') {
                                    value = value.replace(/[^a-zA-Z\s]/g, '');
                                } else if (name === 'pan_number') {
                                    value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
                                } else if (name === 'ifsc_code') {
                                    value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
                                } else if (name === 'adhar_number') {
                                    value = value.replace(/[^0-9]/g, '').slice(0, 12);
                                } else if (name === 'mobile_no' || name === 'mobile_no_adhar_registered') {
                                    value = value.replace(/[^0-9]/g, '').slice(0, 10);
                                } else if (name === 'account_number') {
                                    value = value.replace(/[^0-9]/g, '');
                                }
                                e.target.value = value;
                                handleEditChange(e);
                            };

                            return (
                                <div key={key}>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">{key.replace(/_/g, ' ')}</label>
                                    {key === 'customer_type' ? (
                                        <select
                                            name={key}
                                            value={editFormData[key] || ''}
                                            onChange={handleEditChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="">Select</option>
                                            <option value="PRIME">PRIME</option>
                                            <option value="NON PRIME">NON PRIME</option>
                                        </select>
                                    ) : key === 'income_slab' ? (
                                        <select
                                            name={key}
                                            value={editFormData[key] || ''}
                                            onChange={handleEditChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="">Select</option>
                                            <option value="0 TO 3 LAC">0 TO 3 LAC</option>
                                            <option value="3 TO 5 LAC">3 TO 5 LAC</option>
                                            <option value="5 TO 7 LAC">5 TO 7 LAC</option>
                                            <option value="7 TO 12 LAC">7 TO 12 LAC</option>
                                            <option value="12 LAC ABOVE">12 LAC ABOVE</option>
                                        </select>
                                    ) : (
                                        <div className="relative">
                                            <input
                                                type={key.includes('password') ? (showPassword[key] ? 'text' : 'password') : key.includes('email') ? 'email' : key.includes('mobile') ? 'tel' : 'text'}
                                                name={key}
                                                value={key === 'dob' && editFormData[key] && !isNaN(new Date(editFormData[key]).getTime())
                                                    ? new Date(editFormData[key]).toISOString().split('T')[0]
                                                    : (editFormData[key] || '')}
                                                onChange={onInputChange}
                                                disabled={isReadOnly}
                                                className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${isReadOnly ? 'bg-gray-100 cursor-not-allowed' : ''} ${key.includes('password') ? 'pr-10' : ''}`}
                                            />
                                            {key.includes('password') && (
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(prev => ({ ...prev, [key]: !prev[key] }))}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                                                >
                                                    {showPassword[key] ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        });
                    })()}
                    <div className="md:col-span-2 flex justify-end gap-4 mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-300 rounded-md hover:bg-gray-400"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditCustomerModal;
