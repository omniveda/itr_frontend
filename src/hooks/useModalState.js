import { useState } from 'react';

export const useModalState = () => {
    // Edit customer modal state
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editFormData, setEditFormData] = useState({});

    // ITR edit modal state
    const [itrEditModalOpen, setItrEditModalOpen] = useState(false);
    const [itrEditFormData, setItrEditFormData] = useState({});

    // ITR view modal state
    const [itrViewModalOpen, setItrViewModalOpen] = useState(false);
    const [itrViewData, setItrViewData] = useState({});

    // Customer view modal state
    const [customerViewModalOpen, setCustomerViewModalOpen] = useState(false);
    const [customerViewData, setCustomerViewData] = useState({});

    // Payment modal state
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);

    // Verification modal state
    const [verificationModalOpen, setVerificationModalOpen] = useState(false);
    const [detailsChecked, setDetailsChecked] = useState(false);

    // Success modal state
    const [successModalOpen, setSuccessModalOpen] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    return {
        editModalOpen,
        setEditModalOpen,
        editFormData,
        setEditFormData,
        itrEditModalOpen,
        setItrEditModalOpen,
        itrEditFormData,
        setItrEditFormData,
        itrViewModalOpen,
        setItrViewModalOpen,
        itrViewData,
        setItrViewData,
        customerViewModalOpen,
        setCustomerViewModalOpen,
        customerViewData,
        setCustomerViewData,
        paymentModalOpen,
        setPaymentModalOpen,
        verificationModalOpen,
        setVerificationModalOpen,
        detailsChecked,
        setDetailsChecked,
        successModalOpen,
        setSuccessModalOpen,
        successMessage,
        setSuccessMessage,
        isProcessing,
        setIsProcessing
    };
};
