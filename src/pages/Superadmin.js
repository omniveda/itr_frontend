import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { IoMdClose } from "react-icons/io";
import Swal from 'sweetalert2';

import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell } from 'recharts';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getAgents, getSubadmins, getCAs, updateITRstatusAndOtp, getCustomers, getPayments, getDashboardStats, toggleAgentVerification, adjustAgentWallet, createSubadmin, updateSubadmin, deleteSubadmin, getSubadminPermissions, updateSubadminPermissions, getSubadminPassword, duplicateSubadmin, toggleSubadminStatus, toggleSubadminRejectPermission, createCA, updateCA, deleteCA, toggleCAStatus, updateAgent, getCustomerFormFields, updateCustomerFormField, getITRs, allotCustomersToSubadmin, removeCustomerAllotment, allotCustomersToCA, removeCustomerAllotmentFromCA, getCAPermissions, updateCAPermissions, getAgentPermissions, updateAgentPermissions, getSubadminAgentPermissions, updateSubadminAgentPermissions, getSubadminCustomerPermissions, updateSubadminCustomerPermissions, getCACustomerPermissions, updateCACustomerPermissions, updatefileCharge, assignCAtoITR, assignSubadmintoITR, deleteITRDocument, uploadITRDocument, toggleAgentDownloadStatus, toggleCaRejectPermission, toggleCaHistoryPermission, rejectITR, getITRFlowHistory, getSubadminItrPermissions, toggleSubadminItrPermission, getITRHistory, undoRejectITR, updateITR, updateCustomer, getAgentPassword, updateAgentPassword, toggleAgentCustomerTypePermission, updateDueAmount, getAgentDueHistory } from '../api/superadmin';
import { getSentMessages, getRecipients, sendMessage } from '../api/messages';
import { getAllAgentWallets, getAgentWalletTransactions } from '../api/wallet';
import AgentWalletList from '../components/wallet/AgentWalletList';
import RechargeModal from '../components/wallet/RechargeModal';
import Ratecard from '../components/Ratecard';
import SubadminChatSystem from './SubadminChatSystem';
import { CiWallet } from "react-icons/ci";
import { IoIosPerson } from "react-icons/io";
import { register as registerAgent, checkMobileExistence, checkEmailExistence } from '../api/auth';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '../utils/canvasUtils';
import { uploadImage } from '../api/upload';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

const DocumentDisplay = ({ label, fieldName, url, itrId, onUpdate, disableDelete }) => {
  const getFullUrl = (u) => {
    if (!u) return '';
    if (u.startsWith('http') || u.startsWith('blob:')) return u;
    // If it's a relative path (e.g., starts with backend/uploads or /backend/uploads)
    const baseUrl = '/api/uploads';
    return `${baseUrl}${u.startsWith('/') ? '' : '/'}${u}`;
  };

  const fullUrl = getFullUrl(url);
  const lowerUrl = (url || '').toLowerCase();
  const isPDF = lowerUrl.endsWith('.pdf');
  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(lowerUrl);

  const [isCropping, setIsCropping] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [tempImage, setTempImage] = useState(null);

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${label}?`)) {
      try {
        await deleteITRDocument(itrId, fieldName);
        onUpdate();
        alert(`${label} deleted successfully`);
      } catch (error) {
        console.error('Error deleting document:', error);
        alert(`Failed to delete ${label}`);
      }
    }
  };

  const onCropComplete = useCallback((_croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCropSave = async () => {
    try {
      const croppedImageBlob = await getCroppedImg(tempImage, croppedAreaPixels);
      const name = `${fieldName}.jpg`;
      const croppedFile = new File([croppedImageBlob], name, { type: 'image/jpeg' });

      setIsCropping(false);

      // Upload the cropped file
      await uploadITRDocument(itrId, fieldName, croppedFile);
      onUpdate();
      alert(`${label} uploaded successfully`);
      setTempImage(null);
    } catch (e) {
      console.error('Error cropping/uploading document:', e);
      setIsCropping(false);
      alert(`Failed to crop and upload ${label}`);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      // If it's an image, trigger the cropper instead of directly uploading
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          setTempImage(reader.result);
          setIsCropping(true);
        };
        reader.readAsDataURL(file);
      } else {
        // Direct upload for PDFs or non-images
        try {
          await uploadITRDocument(itrId, fieldName, file);
          onUpdate();
          alert(`${label} uploaded successfully`);
        } catch (error) {
          console.error('Error uploading document:', error);
          alert(`Failed to upload ${label}`);
        }
      }
    }
  };

  return (
    <div className="border border-gray-300 rounded-lg p-3 bg-white shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-center mb-2">
        <label className="block text-sm font-semibold text-gray-800">{label}</label>
        <div className="flex space-x-2">
          {url && (
            <>
              <a
                href={fullUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:text-indigo-800 text-xs font-medium underline"
              >
                View
              </a>
              <a
                href={fullUrl}
                download={url.split('/').pop()}
                className="text-green-600 hover:text-green-800 text-xs font-medium underline"
              >
                Download
              </a>
              {!disableDelete && (
                <button
                  onClick={handleDelete}
                  className="text-red-500 hover:text-red-700 text-xs font-medium"
                >
                  Delete
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {url ? (
        <div className="relative w-full h-40 border border-gray-200 rounded overflow-hidden bg-gray-50 flex items-center justify-center">
          {isPDF ? (
            <iframe
              src={fullUrl}
              className="w-full h-full border-none"
              title={`${label} Preview`}
            />
          ) : isImage ? (
            <img
              src={fullUrl}
              alt={label}
              className="max-w-full max-h-full object-contain"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.parentElement.querySelector('.fallback-preview').style.display = 'flex';
              }}
            />
          ) : (
            <div className="flex flex-col items-center text-gray-400 text-xs text-center p-2">
              <span className="text-2xl mb-1">📄</span>
              No preview available.<br />Click "View" to open.
            </div>
          )}
          <div className="fallback-preview hidden absolute inset-0 flex-col items-center justify-center bg-gray-50 text-gray-400 text-xs text-center p-2">
            <span className="text-2xl mb-1">⚠️</span>
            Preview fail.<br />Click "View" to open.
          </div>
        </div>
      ) : (
        <div className="w-full h-40 border-2 border-dashed border-gray-300 rounded flex flex-col items-center justify-center bg-gray-50 text-gray-500 hover:bg-gray-100 transition-colors relative">
          <input
            type="file"
            id={`upload-${itrId ? itrId : 'new'}-${fieldName}`}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={handleFileChange}
            accept=".jpg,.jpeg,.png,.webp,.pdf"
          />
          <div className="flex flex-col items-center pointer-events-none">
            <span className="text-3xl">+</span>
            <span className="text-sm font-medium">Upload {label}</span>
          </div>
        </div>
      )}

      {/* Embedded Image Cropper Modal */}
      {isCropping && tempImage && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-800">Crop {label}</h3>
              <button
                onClick={() => { setIsCropping(false); setTempImage(null); }}
                className="p-1 hover:bg-gray-200 rounded-full transition-colors text-gray-500"
              >
                <IoMdClose size={24} />
              </button>
            </div>

            <div className="relative h-[60vh] w-full bg-gray-900 flex-1">
              <Cropper
                image={tempImage}
                crop={crop}
                zoom={zoom}
                aspect={4 / 3}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>

            <div className="p-5 bg-gray-50 border-t border-gray-100">
              <div className="flex items-center gap-4 mb-4">
                <span className="text-sm font-medium text-gray-600">Zoom</span>
                <input
                  type="range"
                  value={zoom}
                  min={1}
                  max={3}
                  step={0.1}
                  aria-labelledby="Zoom"
                  onChange={(e) => setZoom(e.target.value)}
                  className="flex-1 accent-indigo-600"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => { setIsCropping(false); setTempImage(null); }}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCropSave}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg active:scale-95 flex items-center gap-2"
                >
                  <i className="fas fa-crop-alt"></i> Crop & Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Superadmin = () => {
  const { user, logout, isCollapsed, socket } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
  const [activeSection, setActiveSection] = useState('dashboard');

  const [agents, setAgents] = useState([]);
  const [currentPageAgents, setCurrentPageAgents] = useState(1);
  const [agentFilter, setAgentFilter] = useState('all');
  const [agentSortConfig, setAgentSortConfig] = useState({ key: 'register_date', direction: 'descending' });
  const [agentSearchQuery, setAgentSearchQuery] = useState('');
  const [agentLocalSearchQuery, setAgentLocalSearchQuery] = useState('');
  const [subadminSearchQuery, setSubadminSearchQuery] = useState('');
  const [subadminLocalSearchQuery, setSubadminLocalSearchQuery] = useState('');
  const [caSearchQuery, setCaSearchQuery] = useState('');
  const [caLocalSearchQuery, setCaLocalSearchQuery] = useState('');
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [customerLocalSearchQuery, setCustomerLocalSearchQuery] = useState('');
  const [itrSearchQuery, setItrSearchQuery] = useState('');
  const [itrLocalSearchQuery, setItrLocalSearchQuery] = useState('');

  const [subadmins, setSubadmins] = useState([]);
  const [currentPageSubadmins, setCurrentPageSubadmins] = useState(1);
  const [subadminSortConfig, setSubadminSortConfig] = useState({ key: '', direction: '' });
  const [cas, setCas] = useState([]);
  const [caSortConfig, setCaSortConfig] = useState({ key: '', direction: '' });
  const [customers, setCustomers] = useState([]);
  const [customerSortConfig, setCustomerSortConfig] = useState({ key: '', direction: '' });
  const [currentPageCustomers, setCurrentPageCustomers] = useState(1);
  const [customerFilter, setCustomerFilter] = useState('all');
  const [payments, setPayments] = useState([]);
  const [paymentSortConfig, setPaymentSortConfig] = useState({ key: '', direction: '' });
  const [currentPagePayments, setCurrentPagePayments] = useState(1);
  const [currentPageITR, setCurrentPageITR] = useState(1);
  const [itrSortConfig, setItrSortConfig] = useState({ key: '', direction: '' });
  const [customerStartDate, setCustomerStartDate] = useState('');
  const [customerEndDate, setCustomerEndDate] = useState('');
  const [customerAgentFilter, setCustomerAgentFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [dashboardStats, setDashboardStats] = useState({ agents: 0, subadmins: 0, cas: 0, customers: 0, totalRevenue: 0, itrpending: 0, itrcompleted: 0 });
  const [walletAmount, setWalletAmount] = useState({});
  const [showSubadminModal, setShowSubadminModal] = useState(false);
  const [editingSubadmin, setEditingSubadmin] = useState(null);
  const [subadminForm, setSubadminForm] = useState({ name: '', username: '', password: '', father_name: '', mobile_no: '', alternate_mobile_no: '', address: '' });
  const [isEditingITR, setIsEditingITR] = useState(false);
  const [itrEditForm, setItrEditForm] = useState({});
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [selectedSubadmin, setSelectedSubadmin] = useState(null);
  const [permissionsForm, setPermissionsForm] = useState([]);
  const [showCAModal, setShowCAModal] = useState(false);
  const [editingCA, setEditingCA] = useState(null);
  const [caForm, setCaForm] = useState({ name: '', username: '', email: '', mobile_no: '', password: '' });
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showEditCustomerModal, setShowEditCustomerModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [customerEditForm, setCustomerEditForm] = useState({});
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [sentMessages, setSentMessages] = useState([]);
  const [recipients, setRecipients] = useState({ subadmins: [], agents: [], cas: [] });
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageForm, setMessageForm] = useState({ recipientType: '', recipientId: '', message: '' });
  const [editingAgent, setEditingAgent] = useState(null);
  const [agentForm, setAgentForm] = useState({ name: '', mobile_no: '', mail_id: '', father_name: '', address: '', alternate_mobile_no: '', isagent: '', profile_photo: '', wbalance: '' });
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [showAgentViewModal, setShowAgentViewModal] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [showAgentCreateModal, setShowAgentCreateModal] = useState(false);
  const [showDueHistoryModal, setShowDueHistoryModal] = useState(false);
  const [dueHistoryAgent, setDueHistoryAgent] = useState(null);
  const [dueHistoryList, setDueHistoryList] = useState([]);
  const [loadingDueHistory, setLoadingDueHistory] = useState(false);
  const [dueAmountInputModal, setDueAmountInputModal] = useState('');
  const [agentCreateForm, setAgentCreateForm] = useState({ name: '', father_name: '', mobile_no: '', mail_id: '', address: '', password: '', alternate_mobile_no: '' });
  const [agentCreateErrors, setAgentCreateErrors] = useState({});
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [tempAgentImage, setTempAgentImage] = useState(null);
  const [showAgentCropper, setShowAgentCropper] = useState(false);
  const [agentCrop, setAgentCrop] = useState({ x: 0, y: 0 });
  const [agentZoom, setAgentZoom] = useState(1);
  const [agentCroppedAreaPixels, setAgentCroppedAreaPixels] = useState(null);
  const [customerFormFields, setCustomerFormFields] = useState([]);
  const [originalCustomerFormFields, setOriginalCustomerFormFields] = useState([]);
  const [showCustomerFormFieldsModal, setShowCustomerFormFieldsModal] = useState(false);
  const [selectedCustomerFormField, setSelectedCustomerFormField] = useState(null);
  const [customerFormFieldForm, setCustomerFormFieldForm] = useState({ label: '', type: 'text', required: false });
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showViewPasswordModal, setShowViewPasswordModal] = useState(false);
  const [duplicateForm, setDuplicateForm] = useState({ username: '', password: '' });
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [rechargeModalOpen, setRechargeModalOpen] = useState(false);
  const [selectedWalletAgent, setSelectedWalletAgent] = useState(null);
  const [changePasswordForm, setChangePasswordForm] = useState({ password: '' });
  const [viewPasswordData, setViewPasswordData] = useState({ username: '', password: '' });
  const [showAgentViewPasswordModal, setShowAgentViewPasswordModal] = useState(false);
  const [agentViewPasswordData, setAgentViewPasswordData] = useState({ username: '', password: '' });
  const [showAgentChangePasswordModal, setShowAgentChangePasswordModal] = useState(false);
  const [agentChangePasswordForm, setAgentChangePasswordForm] = useState({ password: '' });
  const [itrs, setItrs] = useState([]);
  const [totalItrsCount, setTotalItrsCount] = useState(0);
  const [itrTotals, setItrTotals] = useState({
    completed: 0,
    inprogress: 0,
    everification: 0,
    rejected: 0,
    pending: 0,
    filled: 0,
    total: 0
  });
  const [itrFilter, setItrFilter] = useState('all');
  const [itrStartDate, setItrStartDate] = useState('');
  const [itrEndDate, setItrEndDate] = useState('');
  const [itrFillingTypeFilter, setItrFillingTypeFilter] = useState('all');
  const [itrCustomerTypeFilter, setItrCustomerTypeFilter] = useState('all');
  const [itrAsstYearFilter, setItrAsstYearFilter] = useState('all');
  const [showCustomerAllotModal, setShowCustomerAllotModal] = useState(false);
  const [selectedSubadminForAllot, setSelectedSubadminForAllot] = useState(null);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [dropdownSubadminId, setDropdownSubadminId] = useState(null);
  const [dropdownCAId, setDropdownCAId] = useState(null);
  const [showCAPermissionsModal, setShowCAPermissionsModal] = useState(false);
  const [selectedCA, setSelectedCA] = useState(null);
  const [caPermissionsForm, setCaPermissionsForm] = useState([]);
  const [showCACustomerAllotModal, setShowCACustomerAllotModal] = useState(false);
  const [selectedCAForAllot, setSelectedCAForAllot] = useState(null);
  const [selectedCustomersForCA, setSelectedCustomersForCA] = useState([]);
  const [customersForCA, setCustomersForCA] = useState([]);
  const [showAgentPermissionsModal, setShowAgentPermissionsModal] = useState(false);
  const [selectedAgentForPermissions, setSelectedAgentForPermissions] = useState(null);
  const [agentPermissionsForm, setAgentPermissionsForm] = useState([]);
  const [showSubadminAgentPermissionsModal, setShowSubadminAgentPermissionsModal] = useState(false);
  const [subadminAgentPermissionsForm, setSubadminAgentPermissionsForm] = useState({});
  const [showSubadminCustomerPermissionsModal, setShowSubadminCustomerPermissionsModal] = useState(false);
  const [subadminCustomerPermissionsForm, setSubadminCustomerPermissionsForm] = useState({});
  const [showCACustomerPermissionsModal, setShowCACustomerPermissionsModal] = useState(false);
  const [caCustomerPermissionsForm, setCaCustomerPermissionsForm] = useState({});
  const [showITRModal, setShowITRModal] = useState(false);
  const [selectedITR, setSelectedITR] = useState(null);

  // ITR Edit validation states
  const [itrEditErrors, setItrEditErrors] = useState({});
  const [showItrValidationPopup, setShowItrValidationPopup] = useState(false);
  const [itrValidationMessage, setItrValidationMessage] = useState('');
  const [showITRFlowModal, setShowITRFlowModal] = useState(false);
  const [selectedITRFlow, setSelectedITRFlow] = useState(null);
  const [itrFlowHistory, setItrFlowHistory] = useState(null);
  const [newFileCharge, setNewFileCharge] = useState('');
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [showOtpCheckModal, setShowOtpCheckModal] = useState(false);
  const [selectedITRForOtp, setSelectedITRForOtp] = useState(null);
  const [otpCheckForm, setOtpCheckForm] = useState({ otpChecked: false, document: null, documentUrl: null });
  const [showFilledDocumentModal, setShowFilledDocumentModal] = useState(false);
  const [selectedFilledDocument, setSelectedFilledDocument] = useState(null);
  const [showCAViewModal, setShowCAViewModal] = useState(false);
  const [selectedCAForView, setSelectedCAForView] = useState(null);
  const [showSubadminViewModal, setShowSubadminViewModal] = useState(false);
  const [selectedSubadminForView, setSelectedSubadminForView] = useState(null);
  const [subadminItrPermissions, setSubadminItrPermissions] = useState(null);
  const [itrHistoryModalOpen, setItrHistoryModalOpen] = useState(false);
  const [selectedItrHistory, setSelectedItrHistory] = useState(null);
  const [undoStatusId, setUndoStatusId] = useState(null);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [selectedForReject, setSelectedForReject] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectType, setRejectType] = useState('reason_only'); // 'reason_only' or 'reason_extra'
  const [extraCharge, setExtraCharge] = useState('');
  const [rejectChecked, setRejectChecked] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [itrHistoryData, setItrHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [revenueTab, setRevenueTab] = useState('daily');
  const [walletAgentHistoryId, setWalletAgentHistoryId] = useState(null);
  const [showAgentHistoryModal, setShowAgentHistoryModal] = useState(false);
  const [agentHistoryItrs, setAgentHistoryItrs] = useState([]);
  const [currentPageAgentHistory, setCurrentPageAgentHistory] = useState(1);
  const [agentHistorySearchQuery, setAgentHistorySearchQuery] = useState('');
  const [agentHistoryStatusFilter, setAgentHistoryStatusFilter] = useState('');
  const [showAgentTransactionModal, setShowAgentTransactionModal] = useState(false);
  const [agentTransactions, setAgentTransactions] = useState([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [showTxDetailModal, setShowTxDetailModal] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [transactionPage, setTransactionPage] = useState(1);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [paymentFilters, setPaymentFilters] = useState({ mobile: '', pan: '', agent: '', method: '' });
  const [isCropping, setIsCropping] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [tempImage, setTempImage] = useState(null);
  const [fetchedSections, setFetchedSections] = useState(new Set(['dashboard']));


  const onCropComplete = useCallback((_croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleAgentFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        alert('Only JPG and PNG files are allowed');
        return;
      }

      setAgentForm({ ...agentForm, profile_photo: file });
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setTempImage(reader.result);
        setIsCropping(true);
      });
      reader.readAsDataURL(file);
    }
  };

  const handleAgentCropSave = async () => {
    try {
      const croppedImageBlob = await getCroppedImg(tempImage, croppedAreaPixels);
      const croppedFile = new File([croppedImageBlob], agentForm.profile_photo.name, {
        type: 'image/jpeg',
      });

      setAgentForm({ ...agentForm, profile_photo: croppedFile });
      setIsCropping(false);
    } catch (e) {
      console.error(e);
      setIsCropping(false);
    }
  };

  const onAgentCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setAgentCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleAgentCreateCropSave = async () => {
    try {
      const croppedImageFile = await getCroppedImg(tempAgentImage, agentCroppedAreaPixels);
      setAgentCreateForm((prev) => ({ ...prev, profile_photo: croppedImageFile }));
      setShowAgentCropper(false);
      setTempAgentImage(null);
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Failed to crop image.', 'error');
    }
  };

  // const [showAgentImportModal, setShowAgentImportModal] = useState(false);
  // const [agentImportFile, setAgentImportFile] = useState(null);
  // const [isImportingAgents, setIsImportingAgents] = useState(false);

  const maxDobDate = useMemo(() => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 18);
    return date.toISOString().split('T')[0];
  }, []);
  const minDobDate = "1920-01-01";

  const filteredPayments = useMemo(() => {
    let result = payments.filter(payment => {
      const matchesMobile = !paymentFilters.mobile || payment.customer_mobile?.includes(paymentFilters.mobile);
      const matchesPAN = !paymentFilters.pan || payment.customer_pan?.toLowerCase().includes(paymentFilters.pan.toLowerCase());
      const matchesAgent = !paymentFilters.agent || payment.agent_name?.toLowerCase().includes(paymentFilters.agent.toLowerCase());
      const matchesMethod = !paymentFilters.method || payment.payment_method === paymentFilters.method;
      return matchesMobile && matchesPAN && matchesAgent && matchesMethod;
    });

    if (paymentSortConfig.key) {
      result.sort((a, b) => {
        let aValue = a[paymentSortConfig.key];
        let bValue = b[paymentSortConfig.key];

        if (paymentSortConfig.key === 'created_at') {
          aValue = new Date(aValue);
          bValue = new Date(bValue);
        } else if (typeof aValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        if (aValue < bValue) {
          return paymentSortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return paymentSortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return result;
  }, [payments, paymentFilters, paymentSortConfig]);

  // Calculate Weekly Trends
  const weeklyTrends = useMemo(() => {
    if (dashboardStats.analytics?.weeklyTrends) {
      return dashboardStats.analytics.weeklyTrends;
    }

    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    return last7Days.map(date => {
      const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
      const count = itrs.filter(itr => itr.created_at && itr.created_at.startsWith(date)).length;
      return { name: dayName, value: count };
    });
  }, [dashboardStats.analytics?.weeklyTrends, itrs]);

  // Calculate Top Agents
  const topAgents = useMemo(() => {
    if (dashboardStats.analytics?.topAgents) {
      return dashboardStats.analytics.topAgents;
    }

    const agentItrCounts = agents.map(agent => {
      const count = itrs.filter(itr => itr.agent_id == agent.id).length;
      return { name: agent.name, value: count };
    });
    return agentItrCounts.sort((a, b) => b.value - a.value).slice(0, 5);
  }, [dashboardStats.analytics?.topAgents, agents, itrs]);

  const revenueStats = useMemo(() => {
    const stats = {
      daily: [],
      weekly: [],
      monthly: [],
      yearly: [],
      methodDistribution: []
    };

    if (!payments.length) return stats;

    const now = new Date();

    // Daily (Last 7 days)
    const dailyMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      dailyMap.set(key, 0);
    }

    // Weekly (Last 4 weeks)
    const weeklyMap = new Map();
    for (let i = 3; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - (i * 7));
      // Get week start (Sunday)
      d.setDate(d.getDate() - d.getDay());
      const key = `Week ${d.getDate()}/${d.getMonth() + 1}`;
      weeklyMap.set(key, 0);
    }

    // Monthly (Last 12 months)
    const monthlyMap = new Map();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      monthlyMap.set(key, 0);
    }

    // Yearly (Last 5 years)
    const yearlyMap = new Map();
    for (let i = 4; i >= 0; i--) {
      const key = (now.getFullYear() - i).toString();
      yearlyMap.set(key, 0);
    }

    const methodMap = new Map();

    payments.forEach(p => {
      if (!p.paid) return;
      const amount = parseFloat(p.amount) || 0;
      const date = new Date(p.created_at);

      // Daily
      const dKey = date.toISOString().split('T')[0];
      if (dailyMap.has(dKey)) dailyMap.set(dKey, dailyMap.get(dKey) + amount);

      // Weekly
      const wD = new Date(date);
      wD.setDate(wD.getDate() - wD.getDay());
      const wKey = `Week ${wD.getDate()}/${wD.getMonth() + 1}`;
      if (weeklyMap.has(wKey)) weeklyMap.set(wKey, weeklyMap.get(wKey) + amount);

      // Monthly
      const mKey = date.toLocaleString('default', { month: 'short', year: '2-digit' });
      if (monthlyMap.has(mKey)) monthlyMap.set(mKey, monthlyMap.get(mKey) + amount);

      // Yearly
      const yKey = date.getFullYear().toString();
      if (yearlyMap.has(yKey)) yearlyMap.set(yKey, yearlyMap.get(yKey) + amount);

      // Method
      const method = p.payment_method || 'other';
      methodMap.set(method, (methodMap.get(method) || 0) + amount);
    });

    stats.daily = Array.from(dailyMap).map(([name, value]) => ({ name, value }));
    stats.weekly = Array.from(weeklyMap).map(([name, value]) => ({ name, value }));
    stats.monthly = Array.from(monthlyMap).map(([name, value]) => ({ name, value }));
    stats.yearly = Array.from(yearlyMap).map(([name, value]) => ({ name, value }));
    stats.methodDistribution = Array.from(methodMap).map(([name, value]) => ({ name, value }));

    return stats;
  }, [payments]);

  const dashboardAnalytics = useMemo(() => {
    if (dashboardStats.analytics) {
      return dashboardStats.analytics;
    }

    // Fallback parsing (though backend should now provide this)
    const stats = {
      verification: {
        agents: [
          { name: 'Verified', value: agents.filter(a => a.isagent === 'verified').length },
          { name: 'Unverified', value: agents.filter(a => a.isagent !== 'verified').length }
        ],
        cas: [
          { name: 'Active', value: cas.filter(c => c.isca).length },
          { name: 'Inactive', value: cas.filter(c => !c.isca).length }
        ],
        subadmins: [
          { name: 'Active', value: subadmins.filter(s => s.issubadmin).length },
          { name: 'Inactive', value: subadmins.filter(s => !s.issubadmin).length }
        ],
        customers: [
          { name: 'Active', value: customers.length },
          { name: 'Inactive', value: 0 }
        ]
      },
      itrAY: [],
      itr2025Count: itrs.filter(i => i.asst_year === '2025-26').length,
      itrStatus: [
        { name: 'Pending', value: itrs.filter(i => i.status !== 'completed' && i.status !== 'rejected').length },
        { name: 'Completed', value: itrs.filter(i => i.status === 'completed').length },
        { name: 'Rejected', value: itrs.filter(i => i.status === 'rejected').length },
      ],
      revenueGrowth: revenueStats.monthly.slice(-6)
    };

    const ayMap = {};
    itrs.forEach(i => {
      const ay = i.asst_year || 'N/A';
      ayMap[ay] = (ayMap[ay] || 0) + 1;
    });
    stats.itrAY = Object.entries(ayMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.name.localeCompare(a.name));

    return stats;
  }, [agents, cas, subadmins, itrs, revenueStats, customers, dashboardStats.analytics]);

  const itrCounts = useMemo(() => {
    return itrTotals;
  }, [itrTotals]);

  const uniqueAsstYears = useMemo(() => {
    const predefined = ['2023-24', '2024-25', '2025-26', '2026-27', '2027-28'];
    const yearsFromItrs = itrs.map(i => i.asst_year).filter(Boolean);
    const combined = new Set([...predefined, ...yearsFromItrs]);
    return [...combined].sort((a, b) => b.localeCompare(a));
  }, [itrs]);

  const filteredItrs = useMemo(() => {
    return itrs;
  }, [itrs]);

  const sortedItrs = useMemo(() => {
    return [...filteredItrs].sort((a, b) => {
      if (!itrSortConfig.key) return 0;
      let aValue = a[itrSortConfig.key];
      let bValue = b[itrSortConfig.key];

      if (itrSortConfig.key === 'created_at') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      } else {
        aValue = (aValue || '').toString().toLowerCase();
        bValue = (bValue || '').toString().toLowerCase();
      }

      if (aValue < bValue) {
        return itrSortConfig.direction === 'ascending' ? -1 : 1;
      }
      if (aValue > bValue) {
        return itrSortConfig.direction === 'ascending' ? 1 : -1;
      }
      return 0;
    });
  }, [filteredItrs, itrSortConfig]);


  const filteredAgentHistoryItrs = useMemo(() => {
    return agentHistoryItrs.filter(itr => {
      const matchesSearch = !agentHistorySearchQuery || 
        itr.customer_name?.toLowerCase().includes(agentHistorySearchQuery.toLowerCase()) ||
        itr.pan_number?.toLowerCase().includes(agentHistorySearchQuery.toLowerCase());
      
      const statusLower = (itr.status || 'pending').toLowerCase();
      const matchesStatus = !agentHistoryStatusFilter || statusLower === agentHistoryStatusFilter.toLowerCase();
      
      return matchesSearch && matchesStatus;
    });
  }, [agentHistoryItrs, agentHistorySearchQuery, agentHistoryStatusFilter]);

  const reportsAnalytics = useMemo(() => {
    return {
      entityDistribution: [
        { name: 'Agents', value: agents.length, color: '#6366f1' },
        { name: 'Subadmins', value: subadmins.length, color: '#10b981' },
        { name: 'CAs', value: cas.length, color: '#8b5cf6' },
        { name: 'Customers', value: customers.length, color: '#f59e0b' },
      ],
      itrPerformance: [
        { name: 'Pending', count: dashboardStats.itrpending || 0 },
        { name: 'Completed', count: dashboardStats.itrcompleted || 0 },
      ],
      financialSummary: [
        { name: 'Payments', count: payments.length },
        { name: 'Revenue (k)', count: (dashboardStats.totalRevenue / 1000) || 0 },
      ]
    };
  }, [agents, subadmins, cas, customers, dashboardStats, payments]);

  const DashboardCard = ({ title, value, icon, color, onClick }) => (
    <div
      onClick={onClick}
      className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all cursor-pointer group flex items-center gap-6"
    >
      <div className={`${color} w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg group-hover:scale-110 transition-transform`}>
        {icon}
      </div>
      <div>
        <h4 className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">{title}</h4>
        <div className="text-3xl font-black text-gray-800">{value}</div>
      </div>
    </div>
  );

  const handleRejectITR = async () => {
    if (!rejectReason) {
      alert('Please provide a reason for rejection');
      return;
    }
    if (rejectType === 'reason_extra' && (!extraCharge || isNaN(extraCharge))) {
      alert('Please provide a valid extra charge amount');
      return;
    }
    if (!rejectChecked) {
      alert('Please confirm the rejection by checking the box');
      return;
    }

    try {
      setIsRejecting(true);
      await rejectITR(selectedForReject.id, rejectReason, rejectType === 'reason_extra' ? parseFloat(extraCharge) : null);
      // Refresh ITRs list and details
      await refreshSelectedITR();
      setIsRejectOpen(false);
      setShowITRModal(false);
      setSelectedForReject(null);
      setRejectReason('');
      setRejectType('reason_only');
      setExtraCharge('');
      setRejectChecked(false);
      alert('ITR rejected successfully');
    } catch (error) {
      console.error('Error rejecting ITR:', error);
      alert('Failed to reject ITR');
    } finally {
      setIsRejecting(false);
    }
  };

  const handleUpdateFileCharge = async () => {
    if (!newFileCharge || isNaN(newFileCharge) || parseFloat(newFileCharge) < 0) {
      alert('Please enter a valid non-negative file charge');
      return;
    }
    try {
      await updatefileCharge(selectedAgent.id, parseFloat(newFileCharge));
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      // Update the selected agent in the modal
      const updatedAgent = agentsData.find(a => a.id === selectedAgent.id);
      if (updatedAgent) {
        setSelectedAgent(updatedAgent);
      }
      setNewFileCharge('');
      alert('File charge updated successfully');
    } catch (error) {
      console.error('Error updating file charge:', error);
    }
  };

  const handleDownloadAllDocuments = async (itr) => {
    if (!itr) return;
    
    Swal.fire({
      title: 'Preparing Download...',
      text: 'Fetching and compressing documents, please wait...',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    try {
      const zip = new JSZip();
      
      const documentsToDownload = [
        { field: 'Superadmin_doc1', name: 'Superadmin_Verified_Acknowledgment' },
        { field: 'Ca_doc1', name: 'CA_Acknowledgement' },
        { field: 'Ca_doc2', name: 'CA_Balance_Sheet' },
        { field: 'Ca_doc3', name: 'CA_Computation' },
        { field: 'Subadmin_doc1', name: 'Tax_26_AS' },
        { field: 'Subadmin_doc2', name: 'Form_16' },
      ];

      const getFullUrl = (u) => {
        if (!u) return '';
        if (u.startsWith('http') || u.startsWith('blob:')) return u;
        const baseUrl = '/api/uploads';
        return `${baseUrl}${u.startsWith('/') ? '' : '/'}${u}`;
      };

      let addedFilesCount = 0;

      for (const doc of documentsToDownload) {
        const fileUrl = itr[doc.field];
        if (fileUrl) {
          const fullUrl = getFullUrl(fileUrl);
          try {
            const response = await fetch(fullUrl);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const blob = await response.blob();
            
            // Get file extension from url or content-type
            let ext = 'pdf';
            const urlPath = fileUrl.split('?')[0];
            const match = urlPath.match(/\.([a-zA-Z0-9]+)$/);
            if (match) {
              ext = match[1];
            } else {
              const contentType = response.headers.get('content-type');
              if (contentType) {
                if (contentType.includes('image/jpeg')) ext = 'jpg';
                else if (contentType.includes('image/png')) ext = 'png';
                else if (contentType.includes('application/pdf')) ext = 'pdf';
              }
            }

            zip.file(`${doc.name}.${ext}`, blob);
            addedFilesCount++;
          } catch (fetchErr) {
            console.error(`Failed to fetch document ${doc.field} from ${fullUrl}:`, fetchErr);
          }
        }
      }

      if (addedFilesCount === 0) {
        Swal.fire({
          icon: 'warning',
          title: 'No Documents Found',
          text: 'There are no uploaded documents to download for this record.',
          confirmButtonColor: '#3085d6'
        });
        return;
      }

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `ITR_Documents_${itr.customer_name || 'Record'}_${itr.id}.zip`);
      Swal.close();
    } catch (err) {
      console.error('Error creating zip file:', err);
      Swal.fire({
        icon: 'error',
        title: 'Download Failed',
        text: 'An error occurred while creating the ZIP folder. Please try again.',
        confirmButtonColor: '#3085d6'
      });
    }
  };

  // const handleImportAgentsSubmit = async (e) => {
  //   e.preventDefault();
  //   if (!agentImportFile) {
  //     alert('Please select a CSV file');
  //     return;
  //   }

  //   setIsImportingAgents(true);
  //   try {
  //     const { importAgents } = await import('../api/superadmin');
  //     const result = await importAgents(agentImportFile);
  //     alert(`Successfully imported ${result.count} agents. Any existing agents were skipped.`);
  //     setShowAgentImportModal(false);
  //     setAgentImportFile(null);
  //     // Refresh agents list
  //     const agentsData = await getAgents();
  //     setAgents(agentsData);
  //   } catch (error) {
  //     console.error('Error importing agents:', error);
  //     alert(error.response?.data?.error || 'Failed to import agents. Please check the file format.');
  //   } finally {
  //     setIsImportingAgents(false);
  //   }
  // };

  // const downloadAgentTemplate = () => {
  //   const headers = ['name', 'mobile_no', 'mail_id', 'father_name', 'address', 'alternate_mobile_no', 'password'];
  //   const csvContent = "data:text/csv;charset=utf-8," + headers.join(",");
  //   const encodedUri = encodeURI(csvContent);
  //   const link = document.createElement("a");
  //   link.setAttribute("href", encodedUri);
  //   link.setAttribute("download", "agent_import_template.csv");
  //   document.body.appendChild(link);
  //   link.click();
  //   document.body.removeChild(link);
  // };

  const ReportTable = ({ title, icon, data, columns, onViewAll }) => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col">
      <div className="px-8 py-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
            <i className={`fas ${icon}`}></i>
          </div>
          <h3 className="text-lg font-black text-gray-800 tracking-tight">{title}</h3>
        </div>
        <button
          onClick={onViewAll}
          className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest transition-colors"
        >
          View All
        </button>
      </div>
      <div className="overflow-hidden hover:overflow-visible">
        <table className="w-full">
          <thead>
            <tr className="bg-white">
              {columns.map((col, idx) => (
                <th key={idx} className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-indigo-50/30 transition-colors group">
                {columns.map((col, colIdx) => (
                  <td key={colIdx} className="px-8 py-4 whitespace-nowrap">
                    {col.badge ? (
                      <span className={`px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-widest ${(row[col.key] === 'verified' || row[col.key] === true || col.constant === 'Active')
                        ? 'bg-green-100 text-green-700'
                        : 'bg-amber-100 text-amber-700'
                        }`}>
                        {col.constant || (col.boolean ? (row[col.key] ? 'Active' : 'Inactive') : row[col.key])}
                      </span>
                    ) : col.currency ? (
                      <div className="text-sm font-bold text-gray-700 italic">₹{(row[col.key] || 0).toLocaleString()}</div>
                    ) : col.array ? (
                      <div className="flex flex-wrap gap-1">
                        {row[col.key]?.slice(0, 2).map((item, i) => (
                          <span key={i} className="px-1.5 py-0.5 bg-gray-100 rounded-[4px] text-[9px] font-bold text-gray-500">{item}</span>
                        ))}
                        {row[col.key]?.length > 2 && <span className="text-[9px] text-gray-400">+{row[col.key].length - 2}</span>}
                      </div>
                    ) : (
                      <div className={`text-sm ${col.bold ? 'font-black text-gray-800' : 'font-medium text-gray-500'}`}>
                        {row[col.key] || 'N/A'}
                      </div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const PaymentHistoryModal = ({ isOpen, onClose, historyData, loading }) => {
    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 px-2 bg-black/60 backdrop-blur-sm transition-opacity duration-300 flex items-center justify-center z-[80]">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <div>
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <i className="fas fa-history text-purple-600"></i>
                ITR Payment & Rejection History
              </h3>
              {historyData && (
                <p className="text-xs text-gray-500 mt-1">
                  ITR ID: #{historyData.itrDetails.itrId} | Asst. Year: {historyData.itrDetails.asst_year}
                </p>
              )}
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-1 bg-white">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600 mb-4"></div>
                <p className="text-gray-500">Loading history...</p>
              </div>
            ) : historyData && historyData.history.length > 0 ? (
              <div className="relative">
                {/* Timeline vertical line */}
                <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-gray-200"></div>

                <div className="space-y-8">
                  {historyData.history.map((item, idx) => (
                    <div key={idx} className="relative pl-10">
                      {/* Timeline dot */}
                      <div className={`absolute left-0 w-8 h-8 rounded-full flex items-center justify-center z-10 -ml-0
                        ${item.type === 'payment' ? 'bg-green-100' : 'bg-red-100'}`}>
                        <i className={`fas ${item.type === 'payment' ? 'fa-wallet text-green-600' : 'fa-exclamation-circle text-red-600'} text-xs`}></i>
                      </div>

                      <div className={`p-4 rounded-lg border shadow-sm
                        ${item.type === 'payment' ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                        <div className="flex justify-between items-start mb-2">
                          <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded-full
                            ${item.type === 'payment' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                            {item.type === 'payment' ? (item.amount > 0 ? 'Payment Received' : 'Payment Status') : 'Rejection Recorded'}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(item.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                          </span>
                        </div>

                        {item.type === 'payment' ? (
                          <div className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-sm font-semibold text-gray-700">Amount:</span>
                              <span className="text-sm font-bold text-green-700">₹{item.amount}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-gray-600">Method:</span>
                              <span className="text-sm font-medium text-gray-700 capitalize">{item.payment_method}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-gray-600">Status:</span>
                              <span className={`text-sm font-bold ${item.paid ? 'text-green-600' : 'text-red-600'}`}>
                                {item.paid ? 'Success' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-semibold text-gray-700">Rejected by:</span>
                              <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-gray-200 text-gray-700">
                                {item.rejected_by_type === 'superadmin' ? 'JBA' : item.rejected_by_type}
                              </span>
                            </div>
                            <div>
                              <span className="text-sm font-semibold text-gray-700 block mb-1">Reason:</span>
                              <p className="text-sm text-gray-600 bg-white p-2 rounded border border-red-50 italic">
                                "{item.reason}"
                              </p>
                            </div>
                            {item.extra_charge && (
                              <div className="flex justify-between items-center bg-red-100 px-3 py-1 rounded">
                                <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Extra Charge Set:</span>
                                <span className="text-sm font-bold text-red-700">₹{item.extra_charge}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-10">
                <i className="fas fa-info-circle text-4xl text-gray-300 mb-4"></i>
                <p className="text-gray-500">No payment or rejection history found for this ITR.</p>
              </div>
            )}
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition-colors shadow-md">
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  const fetchDashboardData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const statsData = await getDashboardStats();
      setDashboardStats(statsData || { agents: 0, subadmins: 0, cas: 0, customers: 0, totalRevenue: 0, itrpending: 0, itrcompleted: 0 });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      setFetchError('Failed to fetch dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const fetchItrs = useCallback(async (forcedParams = {}) => {
    try {
      const params = {
        page: currentPageITR,
        limit: 10,
        q: itrSearchQuery,
        status: itrFilter,
        start_date: itrStartDate,
        end_date: itrEndDate,
        filling_type: itrFillingTypeFilter,
        customer_type: itrCustomerTypeFilter,
        asst_year: itrAsstYearFilter,
        ...forcedParams
      };
      const response = await getITRs(params);
      setItrs(response.itrs || []);
      setTotalItrsCount(response.total || 0);
      setItrTotals(response.counts || { completed: 0, inprogress: 0, everification: 0, rejected: 0, pending: 0, filled: 0, total: 0 });
      return response;
    } catch (error) {
      console.error('Error fetching ITRs:', error);
      throw error;
    }
  }, [currentPageITR, itrSearchQuery, itrFilter, itrStartDate, itrEndDate, itrFillingTypeFilter, itrCustomerTypeFilter, itrAsstYearFilter]);

  const refreshSelectedITR = useCallback(async () => {
    if (!selectedITR) return;
    try {
      const response = await fetchItrs();
      const updated = response.itrs.find(i => i.id == selectedITR.id);
      if (updated) {
        setSelectedITR(updated);
      }
    } catch (error) {
      console.error('Error refreshing ITR data:', error);
    }
  }, [selectedITR, fetchItrs]);

  const fetchSectionData = useCallback(async (section) => {
    if (!user || fetchedSections.has(section)) return;

    setLoading(true);
    try {
      switch (section) {
        case 'agents':
          const agentsData = await getAgents();
          setAgents(agentsData);
          break;
        case 'subadmins':
          const subadminsData = await getSubadmins();
          setSubadmins(subadminsData || []);
          break;
        case 'cas':
          const casData = await getCAs();
          setCas(casData || []);
          break;
        case 'customers':
          const [customersData, custAgentsData] = await Promise.all([
            getCustomers(),
            getAgents()
          ]);
          setCustomers(customersData || []);
          setAgents(custAgentsData || []);
          break;
        case 'payments':
          const paymentsData = await getPayments();
          setPayments(paymentsData || []);
          break;
        case 'itr':
          const [allCas, allSubadmins] = await Promise.all([
            getCAs(),
            getSubadmins()
          ]);
          await fetchItrs();
          setCas(allCas || []);
          setSubadmins(allSubadmins || []);
          break;
        case 'reports':
          const [aData, sData, cData, custData, pData, iData] = await Promise.all([
            getAgents(),
            getSubadmins(),
            getCAs(),
            getCustomers(),
            getPayments(),
            getITRs()
          ]);
          setAgents(aData);
          setSubadmins(sData || []);
          setCas(cData || []);
          setCustomers(custData || []);
          setPayments(pData || []);
          setItrs(iData.itrs || []);
          if (iData.counts) setItrTotals(iData.counts);
          if (iData.total) setTotalItrsCount(iData.total);
          break;
        case 'customer-form-fields':

          const fieldData = await getCustomerFormFields();
          const convertedFields = (fieldData || []).map(field => ({
            ...field,
            is_required: Boolean(field.is_required),
            is_recommended: Boolean(field.is_recommended)
          }));
          setCustomerFormFields(convertedFields);
          setOriginalCustomerFormFields(JSON.parse(JSON.stringify(convertedFields)));
          break;
        default:
          break;
      }
      setFetchedSections(prev => new Set([...prev, section]));
    } catch (error) {
      console.error(`Error fetching ${section} data:`, error);
      setFetchError(`Failed to fetch ${section} data.`);
    } finally {
      setLoading(false);
    }
  }, [user, fetchedSections]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    await fetchDashboardData();
  }, [user, fetchDashboardData]);

  const fetchMessagesData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [messages, recipients] = await Promise.all([
        getSentMessages(),
        getRecipients()
      ]);
      setSentMessages(messages);
      setRecipients(recipients);
    } catch (error) {
      console.error('Error fetching messages:', error);
      setFetchError('Failed to fetch messages.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const path = location.pathname;
    let section = 'dashboard';

    if (path === '/superadmin') section = 'dashboard';
    else if (path === '/superadmin/agents') section = 'agents';
    else if (path === '/superadmin/subadmins') section = 'subadmins';
    else if (path === '/superadmin/cas') section = 'cas';
    else if (path === '/superadmin/customers') section = 'customers';
    else if (path === '/superadmin/payments') section = 'payments';
    else if (path === '/superadmin/reports') section = 'reports';
    else if (path === '/superadmin/messages') section = 'messages';
    else if (path === '/superadmin/customer-form-fields') section = 'customer-form-fields';
    else if (path === '/superadmin/wallets') section = 'wallets';
    else if (path === '/superadmin/ITR') section = 'itr';
    else if (path === '/superadmin/chat-rooms') section = 'chat-rooms';
    else if (path === '/superadmin/ratecard') section = 'ratecard';

    setActiveSection(section);
    if (section !== 'dashboard') {
      fetchSectionData(section);
    }
  }, [location.pathname, fetchSectionData]);


  // console.log("subadmins", subadmins);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    fetchMessagesData();
  }, [fetchMessagesData]);

  useEffect(() => {
    if (activeSection === 'itr') {
      fetchItrs();
    }
  }, [activeSection, itrFilter, itrSearchQuery, currentPageITR, itrStartDate, itrEndDate, itrFillingTypeFilter, itrCustomerTypeFilter, itrAsstYearFilter, fetchItrs]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setItrSearchQuery(itrLocalSearchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [itrLocalSearchQuery]);

  // Socket listener for real-time ITR updates
  useEffect(() => {
    if (socket) {
      const handleItrAssigned = (data) => {
        console.log('--- REAL-TIME REFRESH TRIGGER ---');
        console.log('Event: itr_assigned', data);

        // Always refresh dashboard stats for status counts
        fetchDashboardData();

        // If we are in the ITR section, refresh the list
        if (activeSection === 'itr') {
          fetchItrs().catch(err => console.error('Socket refresh ITR error:', err));
        }

        // If a specific ITR modal is open, refresh it if it's the one affected
        // refreshSelectedITR is defined below but hoisted if it were a function declaration.
        // Since it's a const, we rely on the fact that this effect runs after the component is fully defined.
        if (selectedITR && (selectedITR.id == data.itrId)) {
          // Note: refreshSelectedITR might be defined later in the file.
          // In React components, all functions defined in the body are available in effects.
          if (typeof refreshSelectedITR === 'function') {
            refreshSelectedITR();
          }
        }
      };

      socket.on('itr_assigned', handleItrAssigned);
      socket.on('itr_assessment_uploaded', handleItrAssigned); // Reuse the same refresh logic

      return () => {
        socket.off('itr_assigned', handleItrAssigned);
        socket.off('itr_assessment_uploaded', handleItrAssigned);
      };
    }
  }, [socket, activeSection, selectedITR, fetchDashboardData, refreshSelectedITR]);

  useEffect(() => {
    if (location.state) {
      if (location.state.openITRModal && location.state.itrData) {
        setSelectedITR(location.state.itrData);
        setShowITRModal(true);
        // Clean up navigation state to prevent re-opening on manual refresh/navigation
        window.history.replaceState({}, document.title);
      } else if (location.state.openCustomerModal && location.state.customerData) {
        setSelectedCustomer(location.state.customerData);
        setShowCustomerModal(true);
        // Clean up navigation state
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state]);

  const getPaginationRange = (currentPage, totalPages) => {

    const delta = window.innerWidth < 640 ? 1 : 2;
    const range = [];
    const rangeWithDots = [];
    let l;

    range.push(1);

    if (totalPages <= 1) return range;

    for (let i = currentPage - delta; i <= currentPage + delta; i++) {
      if (i < totalPages && i > 1) {
        range.push(i);
      }
    }

    if (totalPages > 1) {
      range.push(totalPages);
    }

    for (let i of range) {
      if (l) {
        if (i - l === 2) {
          rangeWithDots.push(l + 1);
        } else if (i - l !== 1) {
          rangeWithDots.push('...');
        }
      }
      rangeWithDots.push(i);
      l = i;
    }

    return rangeWithDots;
  };

  const handleSectionChange = (section) => {
    setActiveSection(section);
    setCurrentPageAgents(1);
    setCurrentPageCustomers(1);
    setCurrentPagePayments(1);
    setCurrentPageITR(1);
    setWalletAgentHistoryId(null);
    fetchSectionData(section);
    navigate(`/superadmin${section === 'dashboard' ? '' : `/${section}`}`);
  };


  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleToggleVerification = async (agentId) => {
    try {
      await toggleAgentVerification(agentId);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      // Update the selected agent in the modal
      const updatedAgent = agentsData.find(a => a.id === agentId);
      if (updatedAgent) {
        setSelectedAgent(updatedAgent);
      }
      window.alert("Status of Agent is updated.");
    } catch (error) {
      console.error('Error toggling verification:', error);
      alert('Failed to toggle verification status');
    }
  };

  const handleToggleDownloadStatus = async (agentId) => {
    try {
      await toggleAgentDownloadStatus(agentId);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      // Update the selected agent in the modal
      const updatedAgent = agentsData.find(a => a.id === agentId);
      if (updatedAgent) {
        setSelectedAgent(updatedAgent);
      }
      window.alert("Download status of Agent is updated.");
    } catch (error) {
      console.error('Error toggling download status:', error);
      alert('Failed to toggle download status');
    }
  };

  const handleToggleCustomerTypePermission = async (agentId) => {
    try {
      await toggleAgentCustomerTypePermission(agentId);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      // Update the selected agent in the modal
      const updatedAgent = agentsData.find(a => a.id === agentId);
      if (updatedAgent) {
        setSelectedAgent(updatedAgent);
      }
      window.alert("Customer type permission of Agent is updated.");
    } catch (error) {
      console.error('Error toggling customer type permission:', error);
      alert('Failed to toggle customer type permission');
    }
  };

  const handleWalletAdjustment = async (agentId) => {
    const amount = walletAmount[agentId];
    if (!amount || isNaN(amount)) {
      alert('Please enter a valid amount');
      return;
    }
    try {
      await adjustAgentWallet(agentId, parseFloat(amount));
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      // Update the selected agent in the modal
      const updatedAgent = agentsData.find(a => a.id === agentId);
      if (updatedAgent) {
        setSelectedAgent(updatedAgent);
      }
      setWalletAmount({ ...walletAmount, [agentId]: '' });
      alert('Wallet balance updated successfully');
    } catch (error) {
      console.error('Error adjusting wallet:', error);
      alert('Failed to adjust wallet balance');
    }
  };

  const handleEditAgent = (agent) => {
    setEditingAgent(agent);
    setAgentForm({
      name: agent.name,
      father_name: agent.father_name,
      mobile_no: agent.mobile_no,
      mail_id: agent.mail_id,
      address: agent.address,
      alternate_mobile_no: agent.alternate_mobile_no,
      isagent: agent.isagent,
      profile_photo: agent.profile_photo,
      wbalance: agent.wbalance
    });
    setShowAgentModal(true);
    // setShowAgentViewModal(false);
  };

  const handleUpdateAgent = async () => {
    // Basic validation
    const trimmedName = (agentForm.name || '').trim();
    const trimmedFatherName = (agentForm.father_name || '').trim();
    if (!trimmedName || !trimmedFatherName || !agentForm.mobile_no || !agentForm.mail_id) {
      alert('Please fill in required fields: name, father\'s name, mobile number, and email');
      return;
    }

    // Strict 10-digit mobile validation
    if (agentForm.mobile_no.length !== 10) {
      alert('Mobile number must be exactly 10 digits');
      return;
    }
    if (agentForm.alternate_mobile_no && agentForm.alternate_mobile_no.length !== 10) {
      alert('Alternate mobile number must be exactly 10 digits');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(agentForm.mail_id)) {
      alert('Please enter a valid email address');
      return;
    }

    try {
      let finalData = { ...agentForm };

      // Trim whitespace and validate
      finalData.name = (finalData.name || '').trim();
      finalData.father_name = (finalData.father_name || '').trim();

      if (!finalData.name) {
        alert('Name cannot be empty or just whitespace');
        return;
      }

      // If there's a new file to upload, do it first
      if (agentForm.profile_photo && (agentForm.profile_photo instanceof File || agentForm.profile_photo instanceof Blob)) {
        Swal.fire({
          title: 'Updating Photo...',
          allowOutsideClick: false,
          didOpen: () => {
            Swal.showLoading();
          }
        });
        const uploadResult = await uploadImage(agentForm.profile_photo);
        finalData.profile_photo = uploadResult.url;
        Swal.close();
      }

      await updateAgent(editingAgent.id, finalData);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      // Update the selected agent if it was the one being viewed
      if (selectedAgent && selectedAgent.id === editingAgent.id) {
        const updatedAgent = agentsData.find(a => a.id === editingAgent.id);
        if (updatedAgent) {
          setSelectedAgent(updatedAgent);
        }
      }
      setShowAgentModal(false);
      setEditingAgent(null);
      setAgentForm({ name: '', mobile_no: '', mail_id: '', father_name: '', address: '', alternate_mobile_no: '', isagent: '', profile_photo: '', wbalance: '' });
      alert('Agent updated successfully');
    } catch (error) {
      console.error('Error updating agent:', error);
      alert('Failed to update agent');
    }
  };

  const handleEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setCustomerEditForm({
      name: customer.name || '',
      father_name: customer.father_name || '',
      dob: customer.dob ? new Date(customer.dob).toISOString().split('T')[0] : '',
      mobile_no: customer.mobile_no || '',
      mail_id: customer.mail_id || '',
      pan_number: customer.pan_number || '',
      adhar_number: customer.adhar_number || '',
      account_number: customer.account_number || '',
      bank_name: customer.bank_name || '',
      ifsc_code: customer.ifsc_code || '',
      itr_password: customer.itr_password || '',
      income_type: customer.income_type || '',
      income_slab: customer.income_slab || '',
      filling_type: customer.filling_type || '',
      tds_amount: customer.tds_amount || 0,
      last_ay_income: customer.last_ay_income || 0,
      comment_box: customer.comment_box || '',
      customer_type: customer.customer_type || ''
    });
    setShowEditCustomerModal(true);
    setShowCustomerModal(false);
  };

  const handleUpdateCustomer = async () => {
    try {
      setLoading(true);
      await updateCustomer(editingCustomer.id, customerEditForm);

      // Refresh customers list
      const customersData = await getCustomers();
      setCustomers(customersData);

      // Update selected customer if it was being viewed
      if (selectedCustomer && selectedCustomer.id === editingCustomer.id) {
        const updated = customersData.find(c => c.id === editingCustomer.id);
        if (updated) setSelectedCustomer(updated);
      }

      setShowEditCustomerModal(false);
      setEditingCustomer(null);
      alert('Customer updated successfully');
    } catch (error) {
      console.error('Error updating customer:', error);
      alert(error.response?.data?.error || 'Failed to update customer');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAgent = async () => {
    // Basic required fields check
    const trimmedName = (agentCreateForm.name || '').trim();
    const trimmedFatherName = (agentCreateForm.father_name || '').trim();
    if (!trimmedName || !trimmedFatherName || !agentCreateForm.mobile_no || !agentCreateForm.password) {
      alert('Please fill in Name, Father\'s Name, Mobile No, and Password');
      return;
    }

    // Strict 10-digit mobile validation
    if (agentCreateForm.mobile_no.length !== 10) {
      alert('Mobile number must be exactly 10 digits');
      return;
    }

    // Email validation (optional but if provided must be valid)
    if (agentCreateForm.mail_id) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(agentCreateForm.mail_id)) {
        alert('Please enter a valid email address with @ and .');
        return;
      }
    }

    try {
      let finalData = { ...agentCreateForm };

      // Trim whitespace and validate
      finalData.name = (finalData.name || '').trim();
      finalData.father_name = (finalData.father_name || '').trim();

      if (!finalData.name) {
        alert('Name cannot be empty or just whitespace');
        return;
      }

      // If there's a file to upload, do it first
      if (agentCreateForm.profile_photo && (agentCreateForm.profile_photo instanceof File || agentCreateForm.profile_photo instanceof Blob)) {
        Swal.fire({
          title: 'Uploading Photo...',
          allowOutsideClick: false,
          didOpen: () => {
            Swal.showLoading();
          }
        });
        const uploadResult = await uploadImage(agentCreateForm.profile_photo);
        finalData.profile_photo = uploadResult.url;
        Swal.close();
      }

      await registerAgent(finalData);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      setShowAgentCreateModal(false);
      setAgentCreateForm({ name: '', father_name: '', mobile_no: '', mail_id: '', address: '', password: '', alternate_mobile_no: '' });
      alert('Agent created successfully');
    } catch (error) {
      console.error('Error creating agent:', error);
      alert(typeof error === 'string' ? error : 'Failed to create agent');
    }
  };

  const handleViewAgent = (agent) => {
    setSelectedAgent(agent);
    setShowAgentViewModal(true);
  };

  const handleOpenDueHistory = async (agent) => {
    setDueHistoryAgent(agent);
    setShowDueHistoryModal(true);
    setLoadingDueHistory(true);
    setDueAmountInputModal('');
    try {
      const historyData = await getAgentDueHistory(agent.id);
      setDueHistoryList(historyData);
    } catch (error) {
      console.error('Failed to fetch due history:', error);
      Swal.fire('Error', 'Failed to fetch due payment history', 'error');
    } finally {
      setLoadingDueHistory(false);
    }
  };

  const handleUpdateDueInModal = async () => {
    const amountVal = parseFloat(dueAmountInputModal);
    if (isNaN(amountVal)) {
      Swal.fire('Error', 'Please enter a valid number', 'error');
      return;
    }
    try {
      const response = await updateDueAmount(dueHistoryAgent.id, amountVal);
      Swal.fire('Success', 'Due amount updated successfully', 'success');
      
      // Refresh agents list in table
      const agentsData = await getAgents();
      setAgents(agentsData);

      // Refresh the selected agent's data in the modal
      const updatedAgent = agentsData.find(a => a.id === dueHistoryAgent.id);
      if (updatedAgent) {
        setDueHistoryAgent(updatedAgent);
      }

      // Refresh due history log
      const historyData = await getAgentDueHistory(dueHistoryAgent.id);
      setDueHistoryList(historyData);
      setDueAmountInputModal('');
    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'Failed to update due amount', 'error');
    }
  };

  const handleViewCA = (ca) => {
    setSelectedCAForView(ca);
    setShowCAViewModal(true);
  };

  const handleViewSubadmin = async (subadmin) => {
    setSelectedSubadminForView(subadmin);
    setShowSubadminViewModal(true);
    try {
      const permissions = await getSubadminItrPermissions(subadmin.id);
      setSubadminItrPermissions(permissions);
    } catch (error) {
      console.error('Error fetching ITR permissions:', error);
    }
  };

  const handleToggleItrPermission = async (subadminId, field) => {
    try {
      const updatedPermissions = await toggleSubadminItrPermission(subadminId, field);
      setSubadminItrPermissions(updatedPermissions);
    } catch (error) {
      console.error('Error toggling ITR permission:', error);
      alert('Failed to update permission');
    }
  };

  const handleCreateSubadmin = async () => {
    if (!subadminForm.username || !subadminForm.password) {
      alert('Please fill in all fields');
      return;
    }
    try {
      await createSubadmin(subadminForm);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowSubadminModal(false);
      setSubadminForm({ username: '', password: '' });
      alert('Subadmin created successfully');
    } catch (error) {
      console.error('Error creating subadmin:', error);
      alert('Failed to create subadmin');
    }
  };

  const handleEditSubadmin = (subadmin) => {
    setEditingSubadmin(subadmin);
    setSubadminForm({
      name: subadmin.name || '',
      username: subadmin.username,
      password: '',
      father_name: subadmin.father_name || '',
      mobile_no: subadmin.mobile_no || '',
      alternate_mobile_no: subadmin.alternate_mobile_no || '',
      address: subadmin.address || ''
    });
    setShowSubadminModal(true);
  };

  const handleUpdateSubadmin = async () => {
    if (!subadminForm.username) {
      alert('Username is required');
      return;
    }
    try {
      await updateSubadmin(editingSubadmin.id, subadminForm);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowSubadminModal(false);
      setEditingSubadmin(null);
      setSubadminForm({ username: '', password: '' });
      alert('Subadmin updated successfully');
    } catch (error) {
      console.error('Error updating subadmin:', error);
      alert('Failed to update subadmin');
    }
  };

  const handleDeleteSubadmin = async (subadminId) => {
    if (!window.confirm('Are you sure you want to delete this subadmin?')) {
      return;
    }
    try {
      await deleteSubadmin(subadminId);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      alert('Subadmin deleted successfully');
    } catch (error) {
      console.error('Error deleting subadmin:', error);
      alert('Failed to delete subadmin');
    }
  };

  const handleManagePermissions = async (subadmin) => {
    setSelectedSubadmin(subadmin);
    try {
      const permissions = await getSubadminPermissions(subadmin.id);
      setPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching permissions:', error);
      setPermissionsForm([]);
    }
    setShowPermissionsModal(true);
  };

  const handleManageSubadminAgentPermissions = async (subadmin) => {
    setSelectedSubadmin(subadmin);
    try {
      const permissions = await getSubadminAgentPermissions(subadmin.id);
      setSubadminAgentPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching subadmin agent permissions:', error);
      setSubadminAgentPermissionsForm({ name: 0, father_name: 0, mobile_no: 0, mail_id: 0, address: 0, profile_photo: 0, alternate_mobile_no: 0, password: 0, wbalance: 0 });
    }
    setShowSubadminAgentPermissionsModal(true);
  };

  const handleUpdateSubadminAgentPermissions = async () => {
    if (!selectedSubadmin) return;
    try {
      await updateSubadminAgentPermissions(selectedSubadmin.id, subadminAgentPermissionsForm);
      setShowSubadminAgentPermissionsModal(false);
      // Refresh subadmins list and view modal if open
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      if (selectedSubadminForView && selectedSubadminForView.id === selectedSubadmin.id) {
        const updated = subadminsData.find(s => s.id === selectedSubadmin.id);
        if (updated) setSelectedSubadminForView(updated);
      }
      setSelectedSubadmin(null);
      setSubadminAgentPermissionsForm({});
      alert('Subadmin agent permissions updated successfully');
    } catch (error) {
      console.error('Error updating subadmin agent permissions:', error);
      alert('Failed to update subadmin agent permissions');
    }
  };

  const handleManageSubadminCustomerPermissions = async (subadmin) => {
    setSelectedSubadmin(subadmin);
    try {
      const permissions = await getSubadminCustomerPermissions(subadmin.id);
      setSubadminCustomerPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching subadmin customer permissions:', error);
      setSubadminCustomerPermissionsForm({ name: 0, father_name: 0, dob: 0, pan_number: 0, adhar_number: 0, account_number: 0, bank_name: 0, ifsc_code: 0, tds_amount: 0, itr_password: 0, asst_year_3yr: 0, income_type: 0, mobile_no: 0, mail_id: 0, filling_type: 0, last_ay_income: 0, profile_photo: 0, user_id: 0, password: 0, attachments_1: 0, attachments_2: 0, attachments_3: 0, attachments_4: 0, attachments_5: 0, file_charge: 0, apply_date: 0, updated_date: 0, income_slab: 0, comment_box: 0, customer_type: 0 });
    }
    setShowSubadminCustomerPermissionsModal(true);
  };

  const handleUpdateSubadminCustomerPermissions = async () => {
    if (!selectedSubadmin) return;
    try {
      await updateSubadminCustomerPermissions(selectedSubadmin.id, subadminCustomerPermissionsForm);
      setShowSubadminCustomerPermissionsModal(false);
      // Refresh subadmins list and view modal if open
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      if (selectedSubadminForView && selectedSubadminForView.id === selectedSubadmin.id) {
        const updated = subadminsData.find(s => s.id === selectedSubadmin.id);
        if (updated) setSelectedSubadminForView(updated);
      }
      setSelectedSubadmin(null);
      setSubadminCustomerPermissionsForm({});
      alert('Subadmin customer permissions updated successfully');
    } catch (error) {
      console.error('Error updating subadmin customer permissions:', error);
      alert('Failed to update subadmin customer permissions');
    }
  };

  const handleManageCACustomerPermissions = async (ca) => {
    setSelectedCA(ca);
    try {
      const permissions = await getCACustomerPermissions(ca.id);
      setCaCustomerPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching CA customer permissions:', error);
      setCaCustomerPermissionsForm({ name: 0, father_name: 0, dob: 0, pan_number: 0, adhar_number: 0, account_number: 0, bank_name: 0, ifsc_code: 0, tds_amount: 0, itr_password: 0, asst_year_3yr: 0, income_type: 0, mobile_no: 0, mail_id: 0, filling_type: 0, last_ay_income: 0, profile_photo: 0, user_id: 0, password: 0, attachments_1: 0, attachments_2: 0, attachments_3: 0, attachments_4: 0, attachments_5: 0, file_charge: 0, apply_date: 0, updated_date: 0, income_slab: 0, comment_box: 0, customer_type: 0 });
    }
    setShowCACustomerPermissionsModal(true);
  };

  const handleUpdateCACustomerPermissions = async () => {
    if (!selectedCA) return;
    try {
      await updateCACustomerPermissions(selectedCA.id, caCustomerPermissionsForm);
      setShowCACustomerPermissionsModal(false);
      setSelectedCA(null);
      setCaCustomerPermissionsForm({});
      alert('CA customer permissions updated successfully');
    } catch (error) {
      console.error('Error updating CA customer permissions:', error);
      alert('Failed to update CA customer permissions');
    }
  };

  const handleUpdatePermissions = async () => {
    if (!selectedSubadmin) return;
    try {
      await updateSubadminPermissions(selectedSubadmin.id, permissionsForm);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      // Update viewing subadmin if it matches
      if (selectedSubadminForView && selectedSubadminForView.id === selectedSubadmin.id) {
        const updatedSubadmin = subadminsData.find(s => s.id === selectedSubadmin.id);
        if (updatedSubadmin) setSelectedSubadminForView(updatedSubadmin);
      }
      setShowPermissionsModal(false);
      setSelectedSubadmin(null);
      setPermissionsForm([]);
      alert('Permissions updated successfully');
    } catch (error) {
      console.error('Error updating permissions:', error);
      alert('Failed to update permissions');
    }
  };

  const handleManageCAPermissions = async (ca) => {
    setSelectedCA(ca);
    try {
      const permissions = await getCAPermissions(ca.id);
      setCaPermissionsForm(permissions);
    } catch (error) {
      console.error('Error fetching CA permissions:', error);
      setCaPermissionsForm([]);
    }
    setShowCAPermissionsModal(true);
  };

  const handleUpdateCAPermissions = async () => {
    if (!selectedCA) return;
    try {
      await updateCAPermissions(selectedCA.id, caPermissionsForm);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
      setShowCAPermissionsModal(false);
      setSelectedCA(null);
      setCaPermissionsForm([]);
      alert('CA permissions updated successfully');
    } catch (error) {
      console.error('Error updating CA permissions:', error);
      alert('Failed to update CA permissions');
    }
  };

  const handleManageAgentPermissions = async (agent) => {
    setSelectedAgentForPermissions(agent);
    Swal.fire({
      title: 'Consulting Permissions...',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });
    try {
      const permissions = await getAgentPermissions(agent.id);
      setAgentPermissionsForm(permissions);
      Swal.close();
    } catch (error) {
      console.error('Error fetching agent permissions:', error);
      setAgentPermissionsForm([]);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to fetch agent permissions'
      });
    }
    setShowAgentPermissionsModal(true);
  };

  const handleUpdateAgentPermissions = async () => {
    if (!selectedAgentForPermissions) return;
    try {
      await updateAgentPermissions(selectedAgentForPermissions.id, agentPermissionsForm);
      // Refresh agents list
      const agentsData = await getAgents();
      setAgents(agentsData);
      setShowAgentPermissionsModal(false);
      setSelectedAgentForPermissions(null);
      setAgentPermissionsForm([]);
      alert('Agent permissions updated successfully');
    } catch (error) {
      console.error('Error updating agent permissions:', error);
      alert('Failed to update agent permissions');
    }
  };

  const handleDuplicateSubadmin = async () => {
    if (!selectedSubadmin || !duplicateForm.username || !duplicateForm.password) {
      alert('Please fill in all fields');
      return;
    }
    try {
      await duplicateSubadmin(selectedSubadmin.id, duplicateForm.username, duplicateForm.password);
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowDuplicateModal(false);
      setSelectedSubadmin(null);
      setDuplicateForm({ username: '', password: '' });
      alert('Subadmin duplicated successfully');
    } catch (error) {
      console.error('Error duplicating subadmin:', error);
      alert('Failed to duplicate subadmin');
    }
  };

  const handleChangePassword = async () => {
    if (!selectedSubadmin || !changePasswordForm.password) {
      alert('Please enter a new password');
      return;
    }
    try {
      await updateSubadmin(selectedSubadmin.id, {
        username: selectedSubadmin.username,
        password: changePasswordForm.password
      });
      // Refresh subadmins list
      const subadminsData = await getSubadmins();
      setSubadmins(subadminsData);
      setShowChangePasswordModal(false);
      setSelectedSubadmin(null);
      setChangePasswordForm({ password: '' });
      alert('Password changed successfully');
    } catch (error) {
      console.error('Error changing password:', error);
      alert('Failed to change password');
    }
  };

  const handleAgentViewPassword = async (agent) => {
    try {
      const data = await getAgentPassword(agent.id);
      setAgentViewPasswordData(data);
      setShowAgentViewPasswordModal(true);
    } catch (error) {
      console.error('Error fetching agent password:', error);
      alert('Failed to fetch agent password');
    }
  };

  const handleAgentChangePassword = async () => {
    if (!selectedAgent || !agentChangePasswordForm.password) {
      alert('Please enter a new password');
      return;
    }
    try {
      await updateAgentPassword(selectedAgent.id, agentChangePasswordForm.password);
      setShowAgentChangePasswordModal(false);
      setAgentChangePasswordForm({ password: '' });
      alert('Agent password updated successfully');
    } catch (error) {
      console.error('Error changing agent password:', error);
      alert('Failed to change agent password');
    }
  };

  const openCreateModal = () => {
    setEditingSubadmin(null);
    setSubadminForm({ username: '', password: '' });
    setShowSubadminModal(true);
  };

  const handleCreateCA = async () => {
    if (!caForm.name || !caForm.username || !caForm.email || !caForm.mobile_no || !caForm.password) {
      alert('Please fill in all fields');
      return;
    }
    try {
      await createCA(caForm.name, caForm.username, caForm.email, caForm.mobile_no, caForm.password);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
      setShowCAModal(false);
      setCaForm({ name: '', username: '', email: '', mobile_no: '', password: '' });
      alert('CA created successfully');
    } catch (error) {
      console.error('Error creating CA:', error);
      alert('Failed to create CA');
    }
  };

  const handleEditCA = (ca) => {
    setEditingCA(ca);
    setCaForm({ name: ca.name, username: ca.username, email: ca.email, mobile_no: ca.mobile_no || '', password: '' });
    setShowCAModal(true);
  };

  const handleUpdateCA = async () => {
    if (!caForm.name || !caForm.username || !caForm.email || !caForm.mobile_no) {
      alert('Please fill in all required fields');
      return;
    }
    try {
      await updateCA(editingCA.id, caForm.name, caForm.username, caForm.email, caForm.mobile_no, caForm.password || undefined);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
      setShowCAModal(false);
      setEditingCA(null);
      setCaForm({ name: '', username: '', email: '', mobile_no: '', password: '' });
      alert('CA updated successfully');
    } catch (error) {
      console.error('Error updating CA:', error);
      alert('Failed to update CA');
    }
  };

  const handleDeleteCA = async (caId) => {
    if (!window.confirm('Are you sure you want to delete this CA?')) {
      return;
    }
    try {
      await deleteCA(caId);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
      alert('CA deleted successfully');
    } catch (error) {
      console.error('Error deleting CA:', error);
      alert('Failed to delete CA');
    }
  };

  const handleToggleCAStatus = async (caId) => {
    try {
      await toggleCAStatus(caId);
      // Refresh CAs list
      const casData = await getCAs();
      setCas(casData);
    } catch (error) {
      console.error('Error toggling CA status:', error);
      alert('Failed to toggle CA status');
    }
  };

  const openCreateCAModal = () => {
    setEditingCA(null);
    setCaForm({ name: '', username: '', email: '', mobile_no: '', password: '' });
    setShowCAModal(true);
  };

  const renderDashboard = () => (
    <div className=" mx-auto py-8 px-4 sm:px-6 lg:px-8 bg-gray-50/30">
      <div className="flex flex-col gap-10">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-black text-gray-900 leading-tight">Superadmin Dashboard</h1>
            <p className="text-gray-500 font-medium">System-wide performance and user analytics overview.</p>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-xs font-bold text-gray-600 uppercase tracking-widest">Online</span>
          </div>
        </div>

        {/* Top Highlight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard
            title="Total Agents"
            value={dashboardStats.agents || 0}
            icon={<i className="fas fa-users"></i>}
            color="bg-gradient-to-br from-blue-500 to-indigo-600"
            onClick={() => setActiveSection('agents')}
          />
          <DashboardCard
            title="Active Subadmins"
            value={dashboardStats.subadmins || 0}
            icon={<i className="fas fa-user-shield"></i>}
            color="bg-gradient-to-br from-green-500 to-emerald-600"
            onClick={() => setActiveSection('subadmins')}
          />
          <DashboardCard
            title="Chartered Accountants"
            value={dashboardStats.cas || 0}
            icon={<i className="fas fa-user-tie"></i>}
            color="bg-gradient-to-br from-purple-500 to-violet-600"
            onClick={() => setActiveSection('cas')}
          />
          <DashboardCard
            title="Total ITR Cases"
            value={dashboardStats.itrs || 0}
            icon={<i className="fas fa-file-invoice-dollar"></i>}
            color="bg-gradient-to-br from-amber-500 to-orange-600"
            onClick={() => setActiveSection('itr')}
          />
        </div>


        {/* Analytics Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ITR Breakdown */}
          <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-10">
              <h3 className="text-xl font-bold text-gray-800">ITR Performance Metrics</h3>
              <div className="flex gap-2">
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 uppercase">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Status Breakdown
                </span>
              </div>
            </div>
            <div className="flex flex-col md:grid md:grid-cols-2 gap-8 md:h-80">
              <div className="h-80 md:h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboardAnalytics.itrStatus}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '15px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={40}>
                      {dashboardAnalytics.itrStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.name === 'Completed' ? '#10b981' : entry.name === 'Rejected' ? '#ef4444' : '#6366f1'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="h-80 md:h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboardAnalytics.itrAY}
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {dashboardAnalytics.itrAY.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '15px' }} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* New Charts Section: Trends & Performance */}
            <div className="mt-10 pt-10 border-t border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-6">Trends & Performance</h3>
              <div className="flex flex-col md:grid md:grid-cols-2 gap-8 md:h-80">
                {/* Weekly Trends */}
                <div className="h-80 md:h-full bg-indigo-50/30 rounded-2xl p-4 border border-indigo-50 overflow-hidden relative">
                  <h4 className="text-sm font-bold text-gray-500 uppercase mb-4">Weekly Application Trends</h4>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dashboardAnalytics.weeklyTrends || []}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0e7ff" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                    </AreaChart>
                  </ResponsiveContainer>

                </div>

                {/* Top Agents */}
                <div className="h-80 md:h-full bg-emerald-50/30 rounded-2xl p-4 border border-emerald-50 overflow-hidden relative">
                  <h4 className="text-sm font-bold text-gray-500 uppercase mb-4">Top Performing Agents</h4>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboardAnalytics.topAgents || []} layout="vertical" margin={{ left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#d1fae5" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11, fontWeight: 600, fill: '#374151' }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: '#ecfdf5' }} contentStyle={{ borderRadius: '12px', border: 'none' }} />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                        {(dashboardAnalytics.topAgents || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5'][index % 5]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>

                </div>
              </div>
            </div>
          </div>

          {/* User Verification Pie Charts */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col">
            <h3 className="text-xl font-bold text-gray-800 mb-2">User Verifications</h3>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-8">Verification split by Role</p>

            <div className="flex-1 grid grid-cols-1 gap-6 overflow-y-auto pr-2">
              {Object.entries(dashboardAnalytics.verification).map(([role, data]) => (
                <div key={role} className="flex flex-col border-b border-gray-50 pb-4 last:border-0">
                  <div className="flex justify-between items-center mb-2 px-2">
                    <span className="text-sm font-bold text-gray-700 capitalize">{role}</span>
                    <span className="text-xs font-bold text-indigo-600">{(data[0].value / (data[0].value + data[1].value) * 100 || 0).toFixed(0)}% Verified</span>
                  </div>
                  <div className="h-24">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data}
                          innerRadius={25}
                          outerRadius={40}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          <Cell fill="#10b981" />
                          <Cell fill="#f1f5f9" />
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: '10px', fontSize: '10px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Management Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Manage Wallets', icon: 'fa-wallet', section: 'wallets', color: 'hover:bg-amber-600 bg-amber-500' },
            { label: 'System Settings', icon: 'fa-cog', section: 'settings', color: 'hover:bg-gray-700 bg-gray-600' },
            { label: 'Communications', icon: 'fa-envelope', section: 'messages', color: 'hover:bg-indigo-600 bg-indigo-500' },
            { label: 'Revenue Logs', icon: 'fa-chart-line', section: 'payments', color: 'hover:bg-purple-600 bg-purple-500' },
          ].map((link, idx) => (
            <button
              key={idx}
              onClick={() => handleSectionChange(link.section)}
              className={`${link.color} text-white p-4 rounded-2xl flex items-center justify-between group transition-all transform hover:-translate-y-1 shadow-lg`}
            >
              <div className="flex items-center gap-3">
                <i className={`fas ${link.icon} text-lg`}></i>
                <span className="font-bold text-sm tracking-tight">{link.label}</span>
              </div>
              <i className="fas fa-chevron-right text-xs opacity-0 group-hover:opacity-100 transition-opacity"></i>
            </button>
          ))}
        </div>

        {/* Recent Activity Mini-Tables */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Recent ITRs */}
          <div className="xl:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-black text-gray-800">Recent ITR Applications</h3>
              <button onClick={() => setActiveSection('itr')} className="text-xs font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-widest">View All</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-white">
                    <th className="px-4 md:px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">ID</th>
                    <th className="px-4 md:px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Customer</th>
                    <th className="px-4 md:px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">AY</th>
                    <th className="px-4 md:px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                    <th className="px-4 md:px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(dashboardStats.recentItrs || []).map((itr) => (
                    <tr key={itr.id} className="hover:bg-indigo-50/30 transition-colors group">
                      <td className="px-4 md:px-8 py-4 whitespace-nowrap text-sm font-bold text-gray-800">#{itr.id}</td>
                      <td className="px-4 md:px-8 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-700">{itr.customer_name || 'N/A'}</div>
                        <div className="text-[10px] text-gray-400 font-medium">Agent ID: {itr.agent_id}</div>
                      </td>
                      <td className="px-4 md:px-8 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 bg-gray-100 rounded text-[10px] font-black text-gray-600">{itr.asst_year}</span>
                      </td>
                      <td className="px-4 md:px-8 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-widest ${itr.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {itr.status || 'Pending'}
                        </span>
                      </td>
                      <td className="px-4 md:px-8 py-4 whitespace-nowrap text-[11px] font-bold text-gray-500">
                        {new Date(itr.created_at).toLocaleDateString('en-GB')}
                      </td>
                    </tr>
                  ))}

                </tbody>
              </table>
            </div>
          </div>

          {/* User Status Summary */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
            <div className="px-8 py-6 border-b border-gray-50 bg-gray-50/50">
              <h3 className="text-lg font-black text-gray-800">Quick Stats</h3>
            </div>
            <div className="p-8 flex flex-col gap-6">
              {[
                { label: 'Verified Agents', count: (dashboardAnalytics.verification?.agents?.[0]?.value || 0), total: (dashboardStats.agents || 0), color: 'bg-indigo-600' },
                { label: 'Active Subadmins', count: (dashboardAnalytics.verification?.subadmins?.[0]?.value || 0), total: (dashboardStats.subadmins || 0), color: 'bg-green-600' },
                { label: 'Active CAs', count: (dashboardAnalytics.verification?.cas?.[0]?.value || 0), total: (dashboardStats.cas || 0), color: 'bg-purple-600' },
              ].map((stat, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-xs font-black uppercase tracking-widest">
                    <span className="text-gray-500">{stat.label}</span>
                    <span className="text-gray-800">{stat.count}/{stat.total}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`${stat.color} h-full transition-all duration-1000`}
                      style={{ width: `${(stat.count / (stat.total || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}

            </div>
            <div className="mt-auto p-8 border-t border-gray-50">
              <div className="flex items-center gap-4 text-xs font-black text-gray-400 uppercase tracking-widest mb-4">
                <i className="fas fa-info-circle"></i>
                System Utilization
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-2xl">
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Success Rate</div>
                  <div className="text-xl font-black text-blue-900">{((dashboardStats.itrcompleted / (dashboardStats.itrs || 1)) * 100).toFixed(1)}%</div>
                </div>

                <div className="bg-amber-50 p-4 rounded-2xl">
                  <div className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mb-1">Avg Load</div>
                  <div className="text-xl font-black text-amber-900">High</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAgentCreateModal = () => {
    if (!showAgentCreateModal) return null;

    return (
      <div className="fixed z-[100] inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <div className="flex items-center justify-center min-h-screen pt-4 px-2 md:px-4 pb-20 text-center sm:block sm:p-0">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm duration-300 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowAgentCreateModal(false)}></div>
          <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
          <div className="inline-block align-bottom border border-white bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
            <div className="bg-white relative">
              <h3 className="text-2xl pt-1 pb-4 sm:p-6 sm:pb-4 leading-6 font-medium text-white bg-[#7A306D] mb-4 text-center md:text-left" id="modal-title">
                Create New Agent
              </h3>
              <button
                type="button"
                onClick={() => setShowAgentCreateModal(false)}
                className="absolute top-4 right-4 text-white hover:text-gray-200"
              >
                <IoMdClose size={24} />
              </button>
              <div className="space-y-4 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name *</label>
                  <input
                    type="text"
                    maxLength={20}
                    className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border ${!agentCreateForm.name?.trim() ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    value={agentCreateForm.name}
                    onChange={(e) => setAgentCreateForm({ ...agentCreateForm, name: e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 20) })}
                  />
                  {!agentCreateForm.name?.trim() && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest text-center md:text-left">Name is required</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile No *</label>
                  <input
                    type="text"
                    maxLength={10}
                    className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border ${(agentCreateForm.mobile_no && agentCreateForm.mobile_no.length !== 10) || agentCreateErrors.mobile_no ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    value={agentCreateForm.mobile_no}
                    onChange={async (e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setAgentCreateForm({ ...agentCreateForm, mobile_no: val });
                      if (val.length === 10) {
                        const exists = await checkMobileExistence(val);
                        setAgentCreateErrors(prev => ({ ...prev, mobile_no: exists ? 'Mobile number already taken' : '' }));
                      } else {
                        setAgentCreateErrors(prev => ({ ...prev, mobile_no: '' }));
                      }
                    }}
                  />
                  {agentCreateForm.mobile_no && agentCreateForm.mobile_no.length !== 10 && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Mobile number must be 10 digits</p>
                  )}
                  {agentCreateErrors.mobile_no && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">{agentCreateErrors.mobile_no}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Alternate Mobile No</label>
                  <input
                    type="text"
                    maxLength={10}
                    className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border ${agentCreateForm.alternate_mobile_no && agentCreateForm.alternate_mobile_no.length !== 10 ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    value={agentCreateForm.alternate_mobile_no || ''}
                    onChange={(e) => setAgentCreateForm({ ...agentCreateForm, alternate_mobile_no: e.target.value.replace(/\D/g, '') })}
                  />
                  {agentCreateForm.alternate_mobile_no && agentCreateForm.alternate_mobile_no.length !== 10 && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Mobile number must be 10 digits</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 border border-gray-300 rounded-md shadow-sm"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        const reader = new FileReader();
                        reader.onload = () => {
                          setTempAgentImage(reader.result);
                          setShowAgentCropper(true);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                  {agentCreateForm.profile_photo && (
                    <div className="mt-2 flex items-center gap-3 p-2 bg-indigo-50/50 rounded-lg border border-indigo-100 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="relative group">
                        <img
                          src={URL.createObjectURL(agentCreateForm.profile_photo)}
                          alt="Profile Preview"
                          className="h-12 w-12 rounded-xl object-cover border-2 border-white shadow-sm transition-transform group-hover:scale-105"
                        />
                        <button
                          type="button"
                          onClick={() => setAgentCreateForm({ ...agentCreateForm, profile_photo: null })}
                          className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 shadow-md hover:bg-red-600 transition-colors border border-white"
                          title="Remove photo"
                        >
                          <IoMdClose size={12} />
                        </button>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider line-clamp-1">
                          {agentCreateForm.profile_photo.name}
                        </span>
                        <span className="text-[10px] text-green-600 font-medium">Ready for upload ✓</span>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password *</label>
                  <div className="relative">
                    <input
                      type={showCreatePassword ? "text" : "password"}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border pr-10"
                      value={agentCreateForm.password}
                      onChange={(e) => setAgentCreateForm({ ...agentCreateForm, password: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePassword(!showCreatePassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <i className={`fas ${showCreatePassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    maxLength={20}
                    className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border ${(agentCreateForm.mail_id && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(agentCreateForm.mail_id)) || agentCreateErrors.mail_id ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    value={agentCreateForm.mail_id}
                    onChange={async (e) => {
                      const val = e.target.value.replace(/\s/g, '').slice(0, 20);
                      setAgentCreateForm({ ...agentCreateForm, mail_id: val });
                      if (val && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
                        const exists = await checkEmailExistence(val);
                        setAgentCreateErrors(prev => ({ ...prev, mail_id: exists ? 'Email ID already taken' : '' }));
                      } else {
                        setAgentCreateErrors(prev => ({ ...prev, mail_id: '' }));
                      }
                    }}
                  />
                  {agentCreateForm.mail_id && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(agentCreateForm.mail_id) && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Invalid email format (mandatory @ and .)</p>
                  )}
                  {agentCreateErrors.mail_id && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">{agentCreateErrors.mail_id}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Father's Name *</label>
                  <input
                    type="text"
                    maxLength={20}
                    className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border ${!agentCreateForm.father_name?.trim() ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    value={agentCreateForm.father_name}
                    onChange={(e) => setAgentCreateForm({ ...agentCreateForm, father_name: e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 20) })}
                  />
                  {!agentCreateForm.father_name?.trim() && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest text-center md:text-left">Father's Name is required</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <textarea
                    maxLength={60}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                    value={agentCreateForm.address}
                    onChange={(e) => setAgentCreateForm({ ...agentCreateForm, address: e.target.value.slice(0, 60) })}
                  />
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                disabled={Object.values(agentCreateErrors).some(err => err) || (agentCreateForm.mobile_no && agentCreateForm.mobile_no.length !== 10)}
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleCreateAgent}
              >
                Create
              </button>
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={() => setShowAgentCreateModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // const renderAgentImportModal = () => {
  //   if (!showAgentImportModal) return null;

  //   return (
  //     <div className="fixed z-[110] inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
  //       <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
  //         <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" aria-hidden="true" onClick={() => setShowAgentImportModal(false)}></div>
  //         <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
  //         <div className="inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border-2 border-[#7A306D]">
  //           <div className="bg-[#7A306D] px-6 py-4">
  //             <h3 className="text-xl font-bold text-white flex items-center gap-2">
  //               <i className="fas fa-file-import"></i>
  //               Bulk Import Agents
  //             </h3>
  //           </div>
  //           <div className="p-6">
  //             <div className="mb-6 bg-blue-50 p-4 rounded-lg border border-blue-100">
  //               <h4 className="text-blue-800 font-bold mb-2 flex items-center gap-2">
  //                 <i className="fas fa-info-circle"></i>
  //                 Instructions:
  //               </h4>
  //               <ul className="text-blue-700 text-sm list-disc list-inside space-y-1">
  //                 <li>Download the CSV template below.</li>
  //                 <li>Fill in the agent details (Name, Mobile, Password are required).</li>
  //                 <li>Upload the filled CSV file.</li>
  //                 <li>Existing agents (by mobile number) will be skipped.</li>
  //               </ul>
  //               <button
  //                 onClick={downloadAgentTemplate}
  //                 className="mt-4 text-sm font-bold text-[#7A306D] hover:underline flex items-center gap-1"
  //               >
  //                 <i className="fas fa-download"></i>
  //                 Download CSV Template
  //               </button>
  //             </div>

  //             <form onSubmit={handleImportAgentsSubmit}>
  //               <div className="mb-6">
  //                 <label className="block text-sm font-bold text-gray-700 mb-2">Select CSV File</label>
  //                 <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-xl hover:border-[#7A306D] transition-colors">
  //                   <div className="space-y-1 text-center">
  //                     <i className="fas fa-file-csv text-4xl text-gray-400 mb-2"></i>
  //                     <div className="flex text-sm text-gray-600">
  //                       <label className="relative cursor-pointer bg-white rounded-md font-medium text-[#7A306D] hover:text-indigo-500 focus-within:outline-none">
  //                         <span>Upload a file</span>
  //                         <input
  //                           type="file"
  //                           className="sr-only"
  //                           accept=".csv"
  //                           onChange={(e) => setAgentImportFile(e.target.files[0])}
  //                           required
  //                         />
  //                       </label>
  //                       <p className="pl-1">or drag and drop</p>
  //                     </div>
  //                     <p className="text-xs text-gray-500">CSV files only</p>
  //                   </div>
  //                 </div>
  //                 {agentImportFile && (
  //                   <p className="mt-2 text-sm font-bold text-green-600 flex items-center gap-2">
  //                     <i className="fas fa-check-circle"></i>
  //                     Selected: {agentImportFile.name}
  //                   </p>
  //                 )}
  //               </div>

  //               <div className="flex gap-4">
  //                 <button
  //                   type="button"
  //                   onClick={() => setShowAgentImportModal(false)}
  //                   className="flex-1 px-4 py-2 border-2 border-gray-200 text-gray-600 font-bold rounded-xl hover:bg-gray-50 transition-colors"
  //                 >
  //                   Cancel
  //                 </button>
  //                 <button
  //                   type="submit"
  //                   disabled={isImportingAgents || !agentImportFile}
  //                   className={`flex-[2] px-4 py-2 font-bold rounded-xl shadow-lg transition-all ${isImportingAgents || !agentImportFile
  //                     ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
  //                     : 'bg-[#7A306D] text-white hover:bg-[#5a2350] transform hover:-translate-y-0.5'
  //                     }`}
  //                 >
  //                   {isImportingAgents ? (
  //                     <span className="flex items-center justify-center gap-2">
  //                       <i className="fas fa-spinner fa-spin"></i>
  //                       Importing...
  //                     </span>
  //                   ) : 'Start Import'}
  //                 </button>
  //               </div>
  //             </form>
  //           </div>
  //         </div>
  //       </div>
  //     </div>
  //   );
  // };

  const renderAgents = () => {
    const verifiedCount = agents.filter(a => a.isagent === 'verified').length;
    const unverifiedCount = agents.filter(a => a.isagent !== 'verified').length;
    const filteredAgents = agents.filter(a => {
      const matchesFilter = agentFilter === 'all' ||
        (agentFilter === 'verified' && a.isagent === 'verified' || a.isagent === true || a.isagent === 'true') ||
        (agentFilter === 'unverified' && a.isagent !== 'verified' && a.isagent !== true && a.isagent !== 'true');

      const l = agentSearchQuery.toLowerCase();

      const matchesLocal = !agentSearchQuery ||
        (a.name && a.name.toLowerCase().includes(l)) ||
        (a.mobile_no && a.mobile_no.includes(l)) ||
        (a.mail_id && a.mail_id.toLowerCase().includes(l));

      return matchesFilter && matchesLocal;
    });

    if (agentSortConfig.key) {
      filteredAgents.sort((a, b) => {
        let aValue = a[agentSortConfig.key];
        let bValue = b[agentSortConfig.key];

        if (agentSortConfig.key === 'register_date') {
          aValue = aValue ? new Date(aValue) : new Date(0);
          bValue = bValue ? new Date(bValue) : new Date(0);
        } else if (agentSortConfig.key === 'wbalance' || agentSortConfig.key === 'due_amount') {
          aValue = parseFloat(aValue || 0);
          bValue = parseFloat(bValue || 0);
        } else {
          if (typeof aValue === 'string') aValue = aValue.toLowerCase();
          if (typeof bValue === 'string') bValue = bValue.toLowerCase();
        }

        if (aValue < bValue) {
          return agentSortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return agentSortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }

    const requestSort = (key) => {
      let direction = 'ascending';
      if (agentSortConfig.key === key && agentSortConfig.direction === 'ascending') {
        direction = 'descending';
      }
      setAgentSortConfig({ key, direction });
    };

    const getSortIcon = (name) => {
      if (agentSortConfig.key === name) {
        return agentSortConfig.direction === 'ascending' ? <span className="ml-1">▲</span> : <span className="ml-1">▼</span>;
      }
      return <span className="ml-1 text-gray-300">⇅</span>;
    };

    return (
      <div className=" mx-auto pt-6 sm:px-6 lg:px-8">
        {renderAgentCreateModal()}
        {/* {renderAgentImportModal()} */}
        <div className="px-4 sm:px-0">
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="sticky top-16 bg-white z-20 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 shadow-sm flex items-center gap-3 mb-4 flex-wrap">
                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4 w-full sm:w-auto">All Agents</h3>
                <div
                  role="button"
                  aria-pressed={agentFilter === 'all'}
                  onClick={() => {
                    setAgentFilter('all');
                    setCurrentPageAgents(1);
                  }}
                  className={`bg-[#AF83A7] flex-grow sm:flex-grow-0 flex items-center px-3 py-1 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'all' ? 'ring-2 ring-offset-2 ring-purple-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Total Agents</div>
                  <div className="text-3xl font-bold text-white mb-1">{agents.length}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={agentFilter === 'verified'}
                  onClick={() => {
                    setAgentFilter('verified');
                    setCurrentPageAgents(1);
                  }}
                  className={`bg-green-600 flex-grow sm:flex-grow-0 flex items-center px-3 py-1 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'verified' ? 'ring-2 ring-offset-2 ring-green-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Verified Agents</div>
                  <div className="text-3xl font-bold text-white mb-1">{verifiedCount}</div>
                </div>
                <div
                  role="button"
                  aria-pressed={agentFilter === 'unverified'}
                  onClick={() => {
                    setAgentFilter('unverified');
                    setCurrentPageAgents(1);
                  }}
                  className={`bg-red-600 flex-grow sm:flex-grow-0 flex items-center px-3 py-1 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl ${agentFilter === 'unverified' ? 'ring-2 ring-offset-2 ring-red-400' : ''}`}
                >
                  <div className="text-4xl mb-1 bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent"></div>
                  <div className="text-white text-sm">Unverified Agents</div>
                  <div className="text-3xl font-bold text-white mb-1">{unverifiedCount}</div>
                </div>
                <div className="bg-red-700 flex-grow sm:flex-grow-0 flex items-center px-4 py-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl" onClick={() => { navigate("/superadmin/wallets") }}>
                  <CiWallet className='text-3xl font-bold text-white' />
                  <div className="text-white text-sm font-bold">Wallets</div>
                </div>
                <button
                  onClick={() => setShowAgentCreateModal(true)}
                  className="bg-green-600 flex-grow sm:flex-grow-0 flex items-center px-4 py-2 gap-2 rounded-xl shadow-lg cursor-pointer transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-2xl text-white text-sm font-bold"
                >
                  <i className="fas fa-plus"></i>
                  Create Agent
                </button>
              </div>
              <div className="flex-grow sm:flex-grow-0 mb-2 min-w-full">
                <div className="relative flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      className="w-full px-4 py-2 bg-white border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all pl-10 text-sm font-medium"
                      placeholder="Search agents..."
                      value={agentLocalSearchQuery}
                      onChange={(e) => setAgentLocalSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setAgentSearchQuery(agentLocalSearchQuery);
                          setCurrentPageAgents(1);
                        }
                      }}
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                      <i className="fas fa-search"></i>
                    </div>
                    {agentLocalSearchQuery && (
                      <button
                        onClick={() => {
                          setAgentLocalSearchQuery('');
                          setAgentSearchQuery('');
                          setCurrentPageAgents(1);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <i className="fas fa-times-circle"></i>
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setAgentSearchQuery(agentLocalSearchQuery);
                      setCurrentPageAgents(1);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl text-sm font-bold shadow-md transition-all active:scale-95"
                  >
                    SEARCH
                  </button>
                </div>
              </div>



              {loading ? (
                <p>Loading agents...</p>
              ) : agents.length === 0 ? (
                <p>No agents found.</p>
              ) : filteredAgents.length === 0 ? (
                <p>No agents match the selected filter.</p>
              ) : (
                <div className="overflow-x-auto -mx-4 sm:mx-0 max-h-[600px] overflow-y-auto relative shadow rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                      <tr>
                        <th
                          className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                          onClick={() => requestSort('register_date')}
                        >
                          Register Date {getSortIcon('register_date')}
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                          Photo
                        </th>
                        <th
                          className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                          onClick={() => requestSort('name')}
                        >
                          Name {getSortIcon('name')}
                        </th>
                        <th
                          className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                          onClick={() => requestSort('mobile_no')}
                        >
                          Mobile {getSortIcon('mobile_no')}
                        </th>
                        <th
                          className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                          onClick={() => requestSort('mail_id')}
                        >
                          Email {getSortIcon('mail_id')}
                        </th>
                        <th
                          className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                          onClick={() => requestSort('wbalance')}
                        >
                          Wallet Balance {getSortIcon('wbalance')}
                        </th>
                        <th
                          className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                          onClick={() => requestSort('due_amount')}
                        >
                          Due Amount {getSortIcon('due_amount')}
                        </th>
                        {/* <th
                          className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                          onClick={() => requestSort('file_charge')}
                        >
                          File Charge {getSortIcon('file_charge')}
                        </th> */}
                        <th className="px-6 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">Permissions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredAgents
                        .slice((currentPageAgents - 1) * 10, currentPageAgents * 10)
                        .map((agent) => (
                          <tr key={agent.id} className='hover:bg-gray-100 transition-all  cursor-pointer ease-in-out duration-300'>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {agent.register_date ? new Date(agent.register_date).toLocaleDateString('en-GB') : 'N/A'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="h-10 w-10 flex-shrink-0">
                                {agent.profile_photo ? (
                                  <img
                                    className="h-10 w-10 rounded-full object-cover border border-gray-200 shadow-sm"
                                    src={agent.profile_photo.startsWith('http') || agent.profile_photo.startsWith('blob:') ? agent.profile_photo : `/api/uploads/${agent.profile_photo.startsWith('/') ? agent.profile_photo.slice(1) : agent.profile_photo}`}
                                    alt=""
                                    onError={(e) => { e.target.src = 'https://via.placeholder.com/40?text=Agent'; }}
                                  />
                                ) : (
                                  <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 border border-gray-200">
                                    <i className="fas fa-user text-lg"></i>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 hover:text-indigo-600">{(agent.name).slice(0, 10)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">{agent.mobile_no}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">{agent.mail_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Current:</span>
                                  <span className="text-sm font-black text-indigo-600">₹{agent.wbalance}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                <span className="text-sm font-bold text-red-600 min-w-[50px]">₹{agent.due_amount || 0}</span>
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    placeholder="New due"
                                    id={`due-input-${agent.id}`}
                                    className="w-20 px-2 py-1 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400"
                                  />
                                  <button
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      const inputEl = document.getElementById(`due-input-${agent.id}`);
                                      const newVal = parseFloat(inputEl.value);
                                      if (isNaN(newVal)) {
                                        Swal.fire('Error', 'Please enter a valid number', 'error');
                                        return;
                                      }
                                      try {
                                        await updateDueAmount(agent.id, newVal);
                                        Swal.fire('Success', 'Due amount updated successfully', 'success');
                                        const agentsData = await getAgents();
                                        setAgents(agentsData);
                                        inputEl.value = '';
                                      } catch (error) {
                                        console.error(error);
                                        Swal.fire('Error', 'Failed to update due amount', 'error');
                                      }
                                    }}
                                    className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-2 py-1 rounded-lg border border-red-600 font-bold text-[10px] transition-all active:scale-95 shadow-sm"
                                  >
                                    Update
                                  </button>
                                </div>
                              </div>
                            </td>
                            {/* <td className="px-6 py-4 whitespace-nowrap">
                              <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-lg text-xs font-bold border border-amber-200 shadow-sm">
                                ₹{agent.file_charge || 350}
                              </span>
                            </td> */}
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleViewAgent(agent)}
                                  className="bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white px-4 py-2 rounded-xl font-bold border-indigo-600 border transition-all active:scale-95 text-xs shadow-sm shadow-indigo-100/50"
                                >
                                  Action
                                </button>
                                <button
                                  onClick={() => handleOpenDueHistory(agent)}
                                  className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-4 py-2 rounded-xl font-bold border-red-600 border transition-all active:scale-95 text-xs shadow-sm shadow-red-100/50"
                                >
                                  Due Record
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>

                  {/* Pagination Controls */}
                  <div className="px-4 py-6 flex items-center justify-between border-t border-gray-100 sm:px-6">
                    <div className="flex-1 flex justify-between sm:hidden">
                      <button
                        onClick={() => setCurrentPageAgents(prev => Math.max(prev - 1, 1))}
                        disabled={currentPageAgents === 1}
                        className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                      >
                        <i className="fas fa-chevron-left mr-2"></i>
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentPageAgents(prev => Math.min(prev + 1, Math.ceil(filteredAgents.length / 10)))}
                        disabled={currentPageAgents === Math.ceil(filteredAgents.length / 10)}
                        className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                      >
                        Next
                        <i className="fas fa-chevron-right ml-2"></i>
                      </button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-500 font-medium">
                          Showing <span className="font-bold text-gray-900">{(currentPageAgents - 1) * 10 + 1}</span> to <span className="font-bold text-gray-900">{Math.min(currentPageAgents * 10, filteredAgents.length)}</span> of{' '}
                          <span className="font-bold text-gray-900">{filteredAgents.length}</span> results
                        </p>
                      </div>
                      <div>
                        <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                          <button
                            onClick={() => setCurrentPageAgents(prev => Math.max(prev - 1, 1))}
                            disabled={currentPageAgents === 1}
                            className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                          >
                            <span className="sr-only">Previous</span>
                            <i className="fas fa-chevron-left"></i>
                          </button>

                          {getPaginationRange(currentPageAgents, Math.ceil(filteredAgents.length / 10)).map((page, index) => (
                            <button
                              key={index}
                              onClick={() => typeof page === 'number' && setCurrentPageAgents(page)}
                              className={`relative inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all duration-300 min-w-[40px] justify-center ${currentPageAgents === page
                                ? 'z-10 bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-110'
                                : page === '...'
                                  ? 'text-gray-400 cursor-default'
                                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 shadow-sm active:scale-90'
                                }`}
                            >
                              {page}
                            </button>
                          ))}

                          <button
                            onClick={() => setCurrentPageAgents(prev => Math.min(prev + 1, Math.ceil(filteredAgents.length / 10)))}
                            disabled={currentPageAgents === Math.ceil(filteredAgents.length / 10)}
                            className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                          >
                            <span className="sr-only">Next</span>
                            <i className="fas fa-chevron-right"></i>
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSubadminViewModal = () => {
    if (!showSubadminViewModal || !selectedSubadminForView) return null;

    return (
      <div className="fixed z-50 bg-black/60 backdrop-blur-sm duration-300 transition-opacity inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <div className="flex items-end  justify-center min-h-screen lg:pt-8 pt-4 lg:pl-[10rem]  px-4 pb-20 text-center sm:block sm:p-0">
          <div className="fixed inset-0 " aria-hidden="true" onClick={() => setShowSubadminViewModal(false)}></div>
          <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
          <div className="inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full lg:max-w-5xl">
            <div className="bg-white border relative">
              <button
                type="button"
                onClick={() => setShowSubadminViewModal(false)}
                className="absolute top-4 right-4 z-10 text-white hover:text-gray-200"
              >
                <IoMdClose size={24} />
              </button>
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                  <h3 className="text-xl leading-6 px-4 pt-5 pb-4 sm:p-6 sm:pb-4 font-medium text-white bg-[#7A306D]" id="modal-title">
                    Subadmin Details: {selectedSubadminForView.username}
                  </h3>
                  <div className="mt-4 px-4 pt-5 pb-4 sm:p-6 sm:pb-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <p><strong>Username:</strong> {selectedSubadminForView.username}</p>
                      <p><strong>Status:</strong> <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedSubadminForView.issubadmin ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{selectedSubadminForView.issubadmin ? 'Active' : 'Inactive'}</span></p>
                      <p><strong>Name:</strong> {selectedSubadminForView.name || 'N/A'}</p>
                      <p><strong>Father's Name:</strong> {selectedSubadminForView.father_name || 'N/A'}</p>
                      <p><strong>Mobile No:</strong> {selectedSubadminForView.mobile_no || 'N/A'}</p>
                      <p><strong>Alternate Mobile:</strong> {selectedSubadminForView.alternate_mobile_no || 'N/A'}</p>
                      <p><strong>Created At:</strong> {selectedSubadminForView.created_at ? new Date(selectedSubadminForView.created_at).toLocaleString('en-GB') : 'N/A'}</p>
                    </div>
                    <div>
                      <strong>Address:</strong>
                      <p className="mt-1 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">{selectedSubadminForView.address || 'N/A'}</p>
                    </div>

                    <div>
                      <strong>Permissions:</strong>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {selectedSubadminForView.permissions && selectedSubadminForView.permissions.length > 0 ? (
                          selectedSubadminForView.permissions.map(perm => (
                            <span key={perm} className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-xs">{perm}</span>
                          ))
                        ) : <span className="text-gray-500 text-sm">No permissions assigned</span>}
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-medium mb-2">Actions</h4>
                      <div className='flex gap-2 md:gap-4'>
                        <div className='bg-gray-50 p-2 flex flex-col w-[30%] gap-2'>
                          <button
                            onClick={() => {
                              handleManagePermissions(selectedSubadminForView);
                              // setShowSubadminViewModal(false);
                            }}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-blue-50 text-base font-medium text-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 md:text-md text-sm"
                          >
                            Nav Permissions
                          </button>
                          {selectedSubadminForView.permissions.includes('manage_agents') && (
                            <button
                              onClick={() => {
                                handleManageSubadminAgentPermissions(selectedSubadminForView);
                                // setShowSubadminViewModal(false);
                              }}
                              className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-green-50 text-base font-medium text-green-700 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 md:text-md text-sm"
                            >
                              Manage Agents
                            </button>
                          )}
                          {selectedSubadminForView.permissions.includes('manage_itr') && (
                            <button
                              onClick={() => {
                                handleManageSubadminCustomerPermissions(selectedSubadminForView);
                                // setShowSubadminViewModal(false);
                              }}
                              className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-green-50 text-base font-medium text-green-700 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 md:text-md text-sm"
                            >
                              Manage Customers
                            </button>
                          )}
                        </div>
                        <div className="p-2 flex flex-col w-[70%] bg-gray-50 gap-2">
                          <button
                            onClick={() => {
                              handleEditSubadmin(selectedSubadminForView);
                              // setShowSubadminViewModal(false);
                            }}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 md:text-md text-sm"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              try {
                                await toggleSubadminStatus(selectedSubadminForView.id);
                                // Refresh subadmins list
                                const subadminsData = await getSubadmins();
                                setSubadmins(subadminsData);
                                const updatedSubadmin = subadminsData.find(s => s.id === selectedSubadminForView.id);
                                if (updatedSubadmin) setSelectedSubadminForView(updatedSubadmin);
                                alert(`Status ${updatedSubadmin?.issubadmin ? 'Enabled' : 'Disabled'}`);
                              } catch (error) {
                                console.error('Error toggling subadmin status:', error);
                                alert('Failed to toggle subadmin status');
                              }
                            }}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-yellow-50 text-base font-medium text-yellow-700 hover:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 md:text-md text-sm"
                          >
                            Toggle Status
                          </button>



                          <button
                            onClick={() => {
                              setSelectedSubadmin(selectedSubadminForView);
                              setDuplicateForm({ username: '', password: '' });
                              setShowDuplicateModal(true);
                              setShowSubadminViewModal(false);
                            }}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-green-50 text-base font-medium text-green-700 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 md:text-md text-sm"
                          >
                            Duplicate
                          </button>
                          <button
                            onClick={() => {
                              setSelectedSubadmin(selectedSubadminForView);
                              setChangePasswordForm({ password: '' });
                              setShowChangePasswordModal(true);
                              // setShowSubadminViewModal(false);
                            }}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-purple-50 text-base font-medium text-purple-700 hover:bg-purple-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 md:text-md text-sm"
                          >
                            Change Password
                          </button>
                          <button
                            onClick={() => {
                              handleDeleteSubadmin(selectedSubadminForView.id);
                              setShowSubadminViewModal(false);
                            }}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-red-50 text-base font-medium text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 md:text-md text-sm"
                          >
                            Delete Subadmin
                          </button>
                        </div></div>

                      <div className="mt-6 border-t pt-4">
                        <div className="font-bold text-gray-900 mb-3 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <i className="fas fa-shield-alt text-blue-600"></i>
                            Detailed ITR Flow Permissions
                          </div>
                          {subadminItrPermissions && (
                            <button
                              onClick={async () => {
                                const fields = ['pending', 'in_progress', 'filled', 'e_verification', 'completed', 'rejected', 'total_itr', 'flow', 'ca_change', 'recharge_not', 'itr_history'];
                                const allSelected = fields.every(f => subadminItrPermissions[f]);
                                const newValue = allSelected ? 0 : 1;

                                try {
                                  // We need a way to batch update or just iterate.
                                  // Since we don't have a batch toggle API, we might have to call handleToggleItrPermission for each.
                                  // But that's slow. Let's see if we can just update the state if the API allows it or if we can find a better way.
                                  // Actually, handleToggleItrPermission calls toggleSubadminItrPermission which is an API call.
                                  // It's better to just inform the user that this might take a moment or implement a batch API.
                                  // For now, I'll just iterate to match the pattern, but it's not ideal.
                                  for (const field of fields) {
                                    if (!!subadminItrPermissions[field] !== !!newValue) {
                                      await handleToggleItrPermission(selectedSubadminForView.id, field);
                                    }
                                  }
                                } catch (error) {
                                  console.error('Error batch updating permissions:', error);
                                }
                              }}
                              className="text-blue-600 hover:text-blue-800 text-[10px] font-black uppercase tracking-widest border border-blue-200 px-2 py-1 rounded transition-colors"
                            >
                              {['pending', 'in_progress', 'e_verification', 'completed', 'rejected', 'flow', 'ca_change', 'recharge_not', 'itr_history', 'filled', 'total_itr'].every(f => subadminItrPermissions[f]) ? 'Deselect All' : 'Select All'}
                            </button>
                          )}
                        </div>
                        {!subadminItrPermissions ? (
                          <div className="flex justify-center p-4">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            {/* Group 1: Workflow Status Visibility */}
                            <div className="border rounded-lg overflow-hidden">
                              <div className="bg-gray-50 px-3 py-2 border-b">
                                <h4 className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Workflow Status Visibility</h4>
                              </div>
                              <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                  <thead className="bg-gray-50/50">
                                    <tr>
                                      {['pending', 'in_progress', 'filled', 'e_verification', 'completed', 'rejected', 'total_itr'].map(field => (
                                        <th key={field} className="px-2 py-2 text-center text-[10px] font-bold text-gray-500 uppercase whitespace-nowrap">
                                          {field === 'total_itr' ? 'Total' : field === 'filled' ? 'Filled' : field === 'e_verification' ? 'E-Verification' : field.replace('_', ' ')}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody className="bg-white divide-y divide-gray-100">
                                    <tr>
                                      {['pending', 'in_progress', 'filled', 'e_verification', 'completed', 'rejected', 'total_itr'].map((field) => (
                                        <td key={field} className="px-2 py-3 text-center whitespace-nowrap">
                                          <button
                                            onClick={() => handleToggleItrPermission(selectedSubadminForView.id, field)}
                                            className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-200 ease-in-out mx-auto ${subadminItrPermissions[field] ? 'bg-green-500' : 'bg-red-400'}`}
                                          >
                                            <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${subadminItrPermissions[field] ? 'translate-x-5' : 'translate-x-0'}`} />
                                          </button>
                                        </td>
                                      ))}
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </div>

                            {/* Group 2: Action & History Access */}
                            <div className="border rounded-lg overflow-hidden">
                              <div className="bg-gray-50 px-3 py-2 border-b">
                                <h4 className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Action & History Access</h4>
                              </div>
                              <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                  <thead className="bg-gray-50/50">
                                    <tr>
                                      {['flow', 'ca_change', 'itr_history'].map(field => (
                                        <th key={field} className="px-2 py-2 text-center text-[10px] font-bold text-gray-500 uppercase whitespace-nowrap">
                                          {field === 'ca_change' ? 'CA Change' : field === 'itr_history' ? 'ITR History' : field === 'flow' ? 'Detailed Flow' : field.replace('_', ' ')}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody className="bg-white divide-y divide-gray-100">
                                    <tr>
                                      {['flow', 'ca_change', 'itr_history'].map((field) => (
                                        <td key={field} className="px-2 py-3 text-center whitespace-nowrap">
                                          <button
                                            onClick={() => handleToggleItrPermission(selectedSubadminForView.id, field)}
                                            className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-200 ease-in-out mx-auto ${subadminItrPermissions[field] ? 'bg-green-500' : 'bg-red-400'}`}
                                          >
                                            <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${subadminItrPermissions[field] ? 'translate-x-5' : 'translate-x-0'}`} />
                                          </button>
                                        </td>
                                      ))}
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        )}
                        <p className="mt-2 text-[10px] text-gray-500 italic">
                          * Toggling these will immediately affect the subadmin's visibility and actions for corresponding ITR statuses.
                        </p>
                      </div>

                      <div className="mt-4 border-t pt-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">Reject Permission: <span className={selectedSubadminForView.reject ? 'text-green-600' : 'text-red-600'}>{selectedSubadminForView.reject ? 'Enabled' : 'Disabled'}</span></span>
                          <button
                            onClick={async () => {
                              await toggleSubadminRejectPermission(selectedSubadminForView.id);
                              const subadminsData = await getSubadmins();
                              setSubadmins(subadminsData);
                              const updated = subadminsData.find(s => s.id === selectedSubadminForView.id);
                              if (updated) setSelectedSubadminForView(updated);
                            }}
                            className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-200 ease-in-out ${selectedSubadminForView.reject ? 'bg-green-500' : 'bg-red-400'}`}
                          >
                            <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${selectedSubadminForView.reject ? 'translate-x-5' : 'translate-x-0'}`} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={() => setShowSubadminViewModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSubadmins = () => (
    <div className=" mx-auto pt-6 sm:px-6 lg:px-8">
      {renderSubadminViewModal()}
      <div className="px-4 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="sticky top-16 bg-white z-20 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 shadow-sm flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">All Subadmins</h3>
              <div className="flex-1 max-w-md">
                <div className="relative flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      className="w-full px-4 py-2 bg-white border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all pl-10 text-sm font-medium"
                      placeholder="Search subadmins..."
                      value={subadminLocalSearchQuery}
                      onChange={(e) => setSubadminLocalSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setSubadminSearchQuery(subadminLocalSearchQuery);
                          setCurrentPageSubadmins(1);
                        }
                      }}
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                      <i className="fas fa-search"></i>
                    </div>
                    {subadminLocalSearchQuery && (
                      <button
                        onClick={() => {
                          setSubadminLocalSearchQuery('');
                          setSubadminSearchQuery('');
                          setCurrentPageSubadmins(1);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <i className="fas fa-times-circle"></i>
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setSubadminSearchQuery(subadminLocalSearchQuery);
                      setCurrentPageSubadmins(1);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl text-sm font-bold shadow-md transition-all active:scale-95"
                  >
                    SEARCH
                  </button>
                </div>
              </div>
              <div className='flex'>
                <button
                  onClick={openCreateModal}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md hover:shadow-xl transition-all active:scale-95 flex items-center gap-2"
                >
                  <i className="fas fa-plus"></i>
                  Create Subadmin
                </button>
              </div>
            </div>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mb-4"></div>
                <p className="text-gray-500 font-medium">Loading subadmins...</p>
              </div>
            ) : subadmins.length === 0 ? (
              <p className="text-center py-10 text-gray-500 italic">No subadmins found.</p>
            ) : (<>
              <div className="overflow-x-auto max-h-[600px] overflow-y-auto relative shadow rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Created At</th>
                      <th
                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                        onClick={() => {
                          let direction = 'ascending';
                          if (subadminSortConfig.key === 'username' && subadminSortConfig.direction === 'ascending') {
                            direction = 'descending';
                          }
                          setSubadminSortConfig({ key: 'username', direction });
                        }}
                      >
                        Username {subadminSortConfig.key === 'username' ? (subadminSortConfig.direction === 'ascending' ? '▲' : '▼') : '⇅'}
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Mobile</th>
                      <th
                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                        onClick={() => {
                          let direction = 'ascending';
                          if (subadminSortConfig.key === 'issubadmin' && subadminSortConfig.direction === 'ascending') {
                            direction = 'descending';
                          }
                          setSubadminSortConfig({ key: 'issubadmin', direction });
                        }}
                      >
                        Status {subadminSortConfig.key === 'issubadmin' ? (subadminSortConfig.direction === 'ascending' ? '▲' : '▼') : '⇅'}
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {subadmins
                      .filter(s => {
                        const lowL = subadminSearchQuery.toLowerCase();
                        const matchesLocal = !subadminSearchQuery || (s.username && s.username.toLowerCase().includes(lowL));
                        return matchesLocal;
                      })
                      .sort((a, b) => {
                        if (!subadminSortConfig.key) return 0;
                        let aValue = a[subadminSortConfig.key];
                        let bValue = b[subadminSortConfig.key];

                        if (typeof aValue === 'string') aValue = aValue.toLowerCase();
                        if (typeof bValue === 'string') bValue = bValue.toLowerCase();

                        if (aValue < bValue) {
                          return subadminSortConfig.direction === 'ascending' ? -1 : 1;
                        }
                        if (aValue > bValue) {
                          return subadminSortConfig.direction === 'ascending' ? 1 : -1;
                        }
                        return 0;
                      })
                      .slice((currentPageSubadmins - 1) * 10, currentPageSubadmins * 10)
                      .map((subadmin) => (
                        <tr key={subadmin.id} className='hover:bg-gray-100 transition-all cursor-pointer ease-in-out duration-300'>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{subadmin.created_at ? new Date(subadmin.created_at).toLocaleDateString('en-GB') : 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{subadmin.username}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{subadmin.name || 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{subadmin.mobile_no || 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${subadmin.issubadmin ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {subadmin.issubadmin ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => handleViewSubadmin(subadmin)}
                              className="px-3 py-1 bg-indigo-50 text-indigo-600 border border-indigo-600 rounded-xl cursor-pointer text-sm hover:bg-indigo-600 hover:text-white"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              <div className="px-4 py-6 flex items-center justify-between border-t border-gray-100 sm:px-6 mt-6">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => setCurrentPageSubadmins(prev => Math.max(prev - 1, 1))}
                    disabled={currentPageSubadmins === 1}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                  >
                    <i className="fas fa-chevron-left mr-2"></i>
                    Previous
                  </button>
                  <button
                    onClick={() => {
                      const filtered = subadmins.filter(s => !subadminSearchQuery || (s.username && s.username.toLowerCase().includes(subadminSearchQuery.toLowerCase())));
                      setCurrentPageSubadmins(prev => Math.min(prev + 1, Math.ceil(filtered.length / 10)));
                    }}
                    disabled={currentPageSubadmins === Math.ceil(subadmins.filter(s => !subadminSearchQuery || (s.username && s.username.toLowerCase().includes(subadminSearchQuery.toLowerCase()))).length / 10)}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                  >
                    Next
                    <i className="fas fa-chevron-right ml-2"></i>
                  </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">
                      Showing <span className="font-bold text-gray-900">{(currentPageSubadmins - 1) * 10 + 1}</span> to <span className="font-bold text-gray-900">{Math.min(currentPageSubadmins * 10, subadmins.filter(s => !subadminSearchQuery || (s.username && s.username.toLowerCase().includes(subadminSearchQuery.toLowerCase()))).length)}</span> of{' '}
                      <span className="font-bold text-gray-900">{subadmins.filter(s => !subadminSearchQuery || (s.username && s.username.toLowerCase().includes(subadminSearchQuery.toLowerCase()))).length}</span> results
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                      <button
                        onClick={() => setCurrentPageSubadmins(prev => Math.max(prev - 1, 1))}
                        disabled={currentPageSubadmins === 1}
                        className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                      >
                        <span className="sr-only">Previous</span>
                        <i className="fas fa-chevron-left"></i>
                      </button>

                      {getPaginationRange(currentPageSubadmins, Math.ceil(subadmins.filter(s => !subadminSearchQuery || (s.username && s.username.toLowerCase().includes(subadminSearchQuery.toLowerCase()))).length / 10)).map((page, index) => (
                        <button
                          key={index}
                          onClick={() => typeof page === 'number' && setCurrentPageSubadmins(page)}
                          className={`relative inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all duration-300 min-w-[40px] justify-center ${currentPageSubadmins === page
                            ? 'z-10 bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-110'
                            : page === '...'
                              ? 'text-gray-400 cursor-default'
                              : 'bg-white border border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 shadow-sm active:scale-90'
                            }`}
                        >
                          {page}
                        </button>
                      ))}

                      <button
                        onClick={() => {
                          const filtered = subadmins.filter(s => !subadminSearchQuery || (s.username && s.username.toLowerCase().includes(subadminSearchQuery.toLowerCase())));
                          setCurrentPageSubadmins(prev => Math.min(prev + 1, Math.ceil(filtered.length / 10)));
                        }}
                        disabled={currentPageSubadmins === Math.ceil(subadmins.filter(s => !subadminSearchQuery || (s.username && s.username.toLowerCase().includes(subadminSearchQuery.toLowerCase()))).length / 10)}
                        className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                      >
                        <span className="sr-only">Next</span>
                        <i className="fas fa-chevron-right"></i>
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            </>)}
          </div>
        </div>
      </div>
    </div>
  );

  const renderCaViewModal = () => {
    if (!showCAViewModal || !selectedCAForView) return null;

    return (
      <div className="fixed z-50 mt-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 " aria-hidden="true" onClick={() => setShowCAViewModal(false)}></div>
          <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
          <div className="inline-block align-bottom bg-white rounded-xl text-left overflow-hidden border shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
            <div className="bg-white relative">
              <button
                type="button"
                onClick={() => setShowCAViewModal(false)}
                className="absolute top-4 right-4 z-10 text-white hover:text-gray-200"
              >
                <IoMdClose size={24} />
              </button>
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                  <h3 className="text-lg leading-6 font-medium text-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4 rounded-xl bg-[#7A306D]" id="modal-title">
                    CA Details: {selectedCAForView.name}
                  </h3>
                  <div className="mt-4 space-y-4 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                    <p><strong>Username:</strong> {selectedCAForView.username}</p>
                    <p><strong>Email:</strong> {selectedCAForView.email}</p>
                    <p><strong>Status:</strong> <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedCAForView.isca ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{selectedCAForView.isca ? 'Active' : 'Inactive'}</span></p>

                    <div>
                      <strong>Permissions:</strong>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {(() => {
                          let perms = [];
                          try {
                            if (typeof selectedCAForView.permissions === 'string') {
                              if (selectedCAForView.permissions.startsWith('[')) {
                                perms = JSON.parse(selectedCAForView.permissions);
                              } else {
                                perms = selectedCAForView.permissions.split(',').map(p => p.trim()).filter(p => p);
                              }
                            } else if (Array.isArray(selectedCAForView.permissions)) {
                              perms = selectedCAForView.permissions;
                            }
                          } catch (e) {
                            console.error("Error parsing permissions", e);
                            perms = [];
                          }

                          if (perms.length === 0) {
                            return <span className="text-gray-500 italic text-sm">No specific permissions assigned</span>;
                          }

                          return perms.map((perm, idx) => (
                            <span key={idx} className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded capitalize">
                              {perm.replace(/_/g, ' ')}
                            </span>
                          ));
                        })()}
                      </div>
                      <button
                        className='mt-3 bg-indigo-600 hover:bg-indigo-700 border hover:border-indigo-600 hover:bg-white hover:text-indigo-600 shadow-lg text-white px-3 py-1.5 rounded-md text-xs font-medium transition-colors'
                        onClick={() => {
                          handleManageCACustomerPermissions(selectedCAForView);
                          // setShowCAViewModal(false);
                        }}
                      >
                        Manage Customer data
                      </button>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-medium mb-2">Actions</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => {
                            handleEditCA(selectedCAForView);
                            // setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            handleToggleCAStatus(selectedCAForView.id);
                            // setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-yellow-50 text-base font-medium text-yellow-700 hover:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 sm:text-sm"
                        >
                          Toggle Status
                        </button>
                        <button
                          onClick={() => {
                            handleManageCAPermissions(selectedCAForView);
                            // setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-blue-50 text-base font-medium text-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:text-sm"
                        >
                          Manage Permissions
                        </button>
                        {/* <button
                          onClick={() => {
                            setSelectedCAForAllot(selectedCAForView);
                            setShowCACustomerAllotModal(true);
                            setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-blue-50 text-base font-medium text-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:text-sm"
                        >
                          Assign Customers
                        </button> */}
                        <button
                          onClick={() => {
                            handleDeleteCA(selectedCAForView.id);
                            setShowCAViewModal(false);
                          }}
                          className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-red-50 text-base font-medium text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:text-sm"
                        >
                          Delete CA
                        </button>
                      </div>

                      <div className="mt-4 border-t pt-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">Reject Permission: <span className={selectedCAForView.reject ? 'text-green-600' : 'text-red-600'}>{selectedCAForView.reject ? 'Enabled' : 'Disabled'}</span></span>
                          <button
                            onClick={async () => {
                              await toggleCaRejectPermission(selectedCAForView.id);
                              // Refresh CA list and update view
                              const casData = await getCAs();
                              setCas(casData);
                              const updatedCA = casData.find(c => c.id === selectedCAForView.id);
                              if (updatedCA) setSelectedCAForView(updatedCA);
                              alert(`Reject permission ${updatedCA?.reject ? 'enabled' : 'disabled'}`);
                            }}
                            className={`inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 text-base font-medium sm:text-sm ${selectedCAForView.reject ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                          >
                            {selectedCAForView.reject ? 'Disable' : 'Enable'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between mt-4">
                          <span className="text-sm font-medium text-gray-700">History Permission: <span className={selectedCAForView.history ? 'text-green-600' : 'text-red-600'}>{selectedCAForView.history ? 'Enabled' : 'Disabled'}</span></span>
                          <button
                            onClick={async () => {
                              try {
                                await toggleCaHistoryPermission(selectedCAForView.id);
                                // Refresh CA list and update view
                                const casData = await getCAs();
                                setCas(casData);
                                const updatedCA = casData.find(c => c.id === selectedCAForView.id);
                                if (updatedCA) setSelectedCAForView(updatedCA);
                                alert(`History permission ${updatedCA?.history ? 'enabled' : 'disabled'}`);
                              } catch (error) {
                                console.error('Error toggling history permission:', error);
                                alert('Failed to toggle history permission');
                              }
                            }}
                            className={`inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 text-base font-medium sm:text-sm ${selectedCAForView.history ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                          >
                            {selectedCAForView.history ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={() => setShowCAViewModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCas = () => (
    <div className=" mx-auto pt-6 sm:px-6 lg:px-8">
      {renderCaViewModal()}
      <div className="px-4 sm:px-0">
        <div className="bg-white shadow h-[100%] rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">All Charted Accountants</h3>
              <div className="flex-1 max-w-sm flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    className="w-full px-4 py-2 bg-white border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all pl-10 text-sm font-medium"
                    placeholder="Search CAs..."
                    value={caLocalSearchQuery}
                    onChange={(e) => setCaLocalSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setCaSearchQuery(caLocalSearchQuery);
                      }
                    }}
                  />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <i className="fas fa-search"></i>
                  </div>
                  {caLocalSearchQuery && (
                    <button
                      onClick={() => {
                        setCaLocalSearchQuery('');
                        setCaSearchQuery('');
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <i className="fas fa-times-circle"></i>
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setCaSearchQuery(caLocalSearchQuery)}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md transition-all active:scale-95"
                >
                  SEARCH
                </button>
              </div>
              <button
                onClick={openCreateCAModal}
                className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md hover:shadow-xl transition-all active:scale-95 flex items-center gap-2"
              >
                <i className="fas fa-plus"></i>
                Create CA
              </button>
            </div>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600 mb-4"></div>
                <p className="text-gray-500 font-medium">Loading CAs...</p>
              </div>
            ) : cas.length === 0 ? (
              <p className="text-center py-10 text-gray-500 italic">No CAs found.</p>
            ) : (
              <div className="overflow-x-auto md:overflow-visible">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                    <tr>
                      <th
                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                        onClick={() => {
                          let direction = 'ascending';
                          if (caSortConfig.key === 'created_at' && caSortConfig.direction === 'ascending') {
                            direction = 'descending';
                          }
                          setCaSortConfig({ key: 'created_at', direction });
                        }}
                      >
                        Created At {caSortConfig.key === 'created_at' ? (caSortConfig.direction === 'ascending' ? '▲' : '▼') : '⇅'}
                      </th>
                      <th
                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                        onClick={() => {
                          let direction = 'ascending';
                          if (caSortConfig.key === 'name' && caSortConfig.direction === 'ascending') {
                            direction = 'descending';
                          }
                          setCaSortConfig({ key: 'name', direction });
                        }}
                      >
                        Name {caSortConfig.key === 'name' ? (caSortConfig.direction === 'ascending' ? '▲' : '▼') : '⇅'}
                      </th>
                      <th
                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                        onClick={() => {
                          let direction = 'ascending';
                          if (caSortConfig.key === 'username' && caSortConfig.direction === 'ascending') {
                            direction = 'descending';
                          }
                          setCaSortConfig({ key: 'username', direction });
                        }}
                      >
                        Username {caSortConfig.key === 'username' ? (caSortConfig.direction === 'ascending' ? '▲' : '▼') : '⇅'}
                      </th>
                      <th
                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                        onClick={() => {
                          let direction = 'ascending';
                          if (caSortConfig.key === 'email' && caSortConfig.direction === 'ascending') {
                            direction = 'descending';
                          }
                          setCaSortConfig({ key: 'email', direction });
                        }}
                      >
                        Email {caSortConfig.key === 'email' ? (caSortConfig.direction === 'ascending' ? '▲' : '▼') : '⇅'}
                      </th>
                      <th
                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                        onClick={() => {
                          let direction = 'ascending';
                          if (caSortConfig.key === 'mobile_no' && caSortConfig.direction === 'ascending') {
                            direction = 'descending';
                          }
                          setCaSortConfig({ key: 'mobile_no', direction });
                        }}
                      >
                        Mobile {caSortConfig.key === 'mobile_no' ? (caSortConfig.direction === 'ascending' ? '▲' : '▼') : '⇅'}
                      </th>
                      <th
                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                        onClick={() => {
                          let direction = 'ascending';
                          if (caSortConfig.key === 'isca' && caSortConfig.direction === 'ascending') {
                            direction = 'descending';
                          }
                          setCaSortConfig({ key: 'isca', direction });
                        }}
                      >
                        Status {caSortConfig.key === 'isca' ? (caSortConfig.direction === 'ascending' ? '▲' : '▼') : '⇅'}
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-50">
                    {cas
                      .filter(ca => {
                        const lowL = caSearchQuery.toLowerCase();
                        const matchesLocal = !caSearchQuery ||
                          (ca.name && ca.name.toLowerCase().includes(lowL)) ||
                          (ca.username && ca.username.toLowerCase().includes(lowL)) ||
                          (ca.email && ca.email.toLowerCase().includes(lowL)) ||
                          (ca.mobile_no && ca.mobile_no.toLowerCase().includes(lowL));
                        return matchesLocal;
                      })
                      .sort((a, b) => {
                        if (!caSortConfig.key) return 0;
                        let aValue = a[caSortConfig.key];
                        let bValue = b[caSortConfig.key];

                        if (typeof aValue === 'string') aValue = aValue.toLowerCase();
                        if (typeof bValue === 'string') bValue = bValue.toLowerCase();

                        if (aValue < bValue) {
                          return caSortConfig.direction === 'ascending' ? -1 : 1;
                        }
                        if (aValue > bValue) {
                          return caSortConfig.direction === 'ascending' ? 1 : -1;
                        }
                        return 0;
                      })
                      .map((ca) => (
                        <tr key={ca.id} className='hover:bg-gray-100 transition-all cursor-pointer ease-in-out duration-300'>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 italic">
                            {ca.created_at ? new Date(ca.created_at).toLocaleDateString() : 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-gray-900">{ca.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">{ca.username}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">{ca.email}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">{ca.mobile_no || 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${ca.isca ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {ca.isca ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                            <div className="flex justify-center gap-2">
                              <button
                                onClick={() => handleViewCA(ca)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors group"
                                title="View Details"
                              >
                                <i className="fas fa-eye group-hover:scale-110"></i>
                              </button>
                              <button
                                onClick={() => handleEditCA(ca)}
                                className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors group"
                                title="Edit CA"
                              >
                                <i className="fas fa-edit group-hover:scale-110"></i>
                              </button>
                              <button
                                onClick={() => handleToggleCAStatus(ca.id)}
                                className={`p-2 rounded-lg transition-colors group ${ca.isca ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}
                                title={ca.isca ? "Deactivate CA" : "Activate CA"}
                              >
                                <i className={`fas ${ca.isca ? 'fa-user-slash' : 'fa-user-check'} group-hover:scale-110`}></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const handleViewCustomer = (customer) => {
    setSelectedCustomer(customer);
    setShowCustomerModal(true);
  };

  const handleViewPayment = (payment) => {
    setSelectedPayment(payment);
    setShowPaymentModal(true);
  };

  const renderCustomers = () => {
    const primeCount = customers.filter(c => c.customer_type === 'PRIME').length;
    const nonPrimeCount = customers.filter(c => c.customer_type === 'NON PRIME' || c.customer_type === "").length;

    const filteredCustomers = customers.filter(c => {
      const matchesFilter = customerFilter === 'all' ||
        (customerFilter === 'PRIME' && c.customer_type === 'PRIME') ||
        (customerFilter === 'NON PRIME' && (c.customer_type === 'NON PRIME' || c.customer_type === '' || !c.customer_type));
      const l = customerSearchQuery.toLowerCase();

      const matchesDate = (() => {
        if (!customerStartDate && !customerEndDate) return true;
        if (!c.apply_date) return false;
        const applyDate = new Date(c.apply_date);
        applyDate.setHours(0, 0, 0, 0);

        if (customerStartDate) {
          const start = new Date(customerStartDate);
          start.setHours(0, 0, 0, 0);
          if (applyDate < start) return false;
        }

        if (customerEndDate) {
          const end = new Date(customerEndDate);
          end.setHours(23, 59, 59, 999);
          if (applyDate > end) return false;
        }

        return true;
      })();

      const matchesLocal = !customerSearchQuery ||
        (c.name && c.name.toLowerCase().includes(l)) ||
        (c.mail_id && c.mail_id.toLowerCase().includes(l)) ||
        (c.mobile_no && c.mobile_no.toString().includes(l)) ||
        (c.pan_number && c.pan_number.toLowerCase().includes(l));

      const matchesAgent = !customerAgentFilter ||
        (c.agent_id && String(c.agent_id) === String(customerAgentFilter));

      return matchesFilter && matchesLocal && matchesDate && matchesAgent;
    });

    const sortedCustomers = [...filteredCustomers].sort((a, b) => {
      if (!customerSortConfig.key) return 0;
      let aValue = a[customerSortConfig.key];
      let bValue = b[customerSortConfig.key];

      if (typeof aValue === 'string') aValue = aValue.toLowerCase();
      if (typeof bValue === 'string') bValue = bValue.toLowerCase();

      if (aValue < bValue) {
        return customerSortConfig.direction === 'ascending' ? -1 : 1;
      }
      if (aValue > bValue) {
        return customerSortConfig.direction === 'ascending' ? 1 : -1;
      }
      return 0;
    });

    const requestSort = (key) => {
      let direction = 'ascending';
      if (customerSortConfig.key === key && customerSortConfig.direction === 'ascending') {
        direction = 'descending';
      }
      setCustomerSortConfig({ key, direction });
    };

    const exportToPDF = () => {
      const doc = new jsPDF();
      doc.text("Customer Report", 14, 15);

      const tableColumn = ["Name", "Mobile No", "Email", "PAN Number", "Customer Type", "Agent"];
      const tableRows = [];

      sortedCustomers.forEach(c => {
        const agentName = agents.find(a => a.id == c.agent_id)?.name || 'Unknown Agent';
        const customerData = [
          c.name || 'N/A',
          c.mobile_no || 'N/A',
          c.mail_id || 'N/A',
          c.pan_number || 'N/A',
          c.customer_type === 'PRIME' ? 'PRIME' : 'NON PRIME',
          agentName
        ];
        tableRows.push(customerData);
      });

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 20,
      });

      doc.save(`customers_report_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    const getSortIcon = (name) => {
      if (customerSortConfig.key === name) {
        return customerSortConfig.direction === 'ascending' ? <span className="ml-1">▲</span> : <span className="ml-1">▼</span>;
      }
      return <span className="ml-1 text-gray-300">⇅</span>;
    };

    return (
      <div className=" mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="sticky top-16 bg-white z-20 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 shadow-sm flex flex-col mb-6 gap-4">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 border-l-4 border-blue-600 pl-3">All Customers</h3>
                  <div className="flex-1 max-w-md">
                    <div className="relative flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          className="w-full px-4 py-2 bg-white border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all pl-10 text-sm font-medium"
                          placeholder="Search customers..."
                          value={customerLocalSearchQuery}
                          onChange={(e) => setCustomerLocalSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              setCustomerSearchQuery(customerLocalSearchQuery);
                              setCurrentPageCustomers(1);
                            }
                          }}
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                          <i className="fas fa-search"></i>
                        </div>
                        {customerLocalSearchQuery && (
                          <button
                            onClick={() => {
                              setCustomerLocalSearchQuery('');
                              setCustomerSearchQuery('');
                              setCurrentPageCustomers(1);
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            <i className="fas fa-times-circle"></i>
                          </button>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setCustomerSearchQuery(customerLocalSearchQuery);
                          setCurrentPageCustomers(1);
                        }}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl text-sm font-bold shadow-md transition-all active:scale-95"
                      >
                        SEARCH
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-end gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Agent</label>
                    <select
                      className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all min-w-[150px]"
                      value={customerAgentFilter}
                      onChange={(e) => {
                        setCustomerAgentFilter(e.target.value);
                        setCurrentPageCustomers(1);
                      }}
                    >
                      <option value="">All Agents</option>
                      {agents.map(agent => (
                        <option key={agent.id} value={agent.id}>
                          {agent.name} {agent.mobile_no ? `(${agent.mobile_no})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">From Date</label>
                    <input
                      type="date"
                      className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      value={customerStartDate}
                      onChange={(e) => {
                        setCustomerStartDate(e.target.value);
                        setCurrentPageCustomers(1);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">To Date</label>
                    <input
                      type="date"
                      className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      value={customerEndDate}
                      onChange={(e) => {
                        setCustomerEndDate(e.target.value);
                        setCurrentPageCustomers(1);
                      }}
                    />
                  </div>
                  <button
                    onClick={() => {
                      setCustomerStartDate('');
                      setCustomerEndDate('');
                      setCustomerAgentFilter('');
                      setCurrentPageCustomers(1);
                    }}
                    className="px-4 py-2 bg-white border border-gray-200 text-gray-500 rounded-lg text-xs font-bold hover:bg-gray-100 hover:text-gray-700 transition-all active:scale-95 shadow-sm mb-0.5"
                  >
                    Clear Filters
                  </button>
                  <button
                    onClick={exportToPDF}
                    className="px-4 py-2 bg-[#7A306D] text-white rounded-lg text-xs font-bold hover:bg-[#5a2350] transition-all active:scale-95 shadow-sm mb-0.5 flex items-center gap-2"
                  >
                    <i className="fas fa-file-pdf"></i>
                    Export to PDF
                  </button>
                </div>

                <div className="flex flex-wrap gap-3">
                  <div
                    role="button"
                    onClick={() => {
                      setCustomerFilter('all');
                      setCurrentPageCustomers(1);
                    }}
                    className={`flex items-center px-4 py-2 gap-3 rounded-xl shadow-sm cursor-pointer transition-all duration-300 hover:-translate-y-1 ${customerFilter === 'all'
                      ? 'bg-blue-600 text-white ring-2 ring-offset-2 ring-blue-400 shadow-blue-200'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                      }`}
                  >
                    <div className="text-xs font-bold uppercase tracking-wider opacity-80 text-nowrap">Total Customers</div>
                    <div className="text-xl font-black">{customers.length}</div>
                  </div>

                  <div
                    role="button"
                    onClick={() => {
                      setCustomerFilter('PRIME');
                      setCurrentPageCustomers(1);
                    }}
                    className={`flex items-center px-4 py-2 gap-3 rounded-xl shadow-sm cursor-pointer transition-all duration-300 hover:-translate-y-1 ${customerFilter === 'PRIME'
                      ? 'bg-amber-500 text-white ring-2 ring-offset-2 ring-amber-300 shadow-amber-200'
                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <i className="fas fa-crown text-xs"></i>
                      <div className="text-xs font-bold uppercase tracking-wider opacity-80 text-nowrap">Prime</div>
                    </div>
                    <div className="text-xl font-black">{primeCount}</div>
                  </div>

                  <div
                    role="button"
                    onClick={() => {
                      setCustomerFilter('NON PRIME');
                      setCurrentPageCustomers(1);
                    }}
                    className={`flex items-center px-4 py-2 gap-3 rounded-xl shadow-sm cursor-pointer transition-all duration-300 hover:-translate-y-1 ${customerFilter === 'NON PRIME'
                      ? 'bg-purple-600 text-white ring-2 ring-offset-2 ring-purple-400 shadow-purple-200'
                      : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <i className="fas fa-user text-xs"></i>
                      <div className="text-xs font-bold uppercase tracking-wider opacity-80 text-nowrap">Non-Prime</div>
                    </div>
                    <div className="text-xl font-black">{nonPrimeCount}</div>
                  </div>
                </div>
              </div>
              {loading ? (
                <div className="flex flex-col items-center justify-center py-10">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-4"></div>
                  <p className="text-gray-500 font-medium">Loading customers...</p>
                </div>
              ) : customers.length === 0 ? (
                <p className="text-center py-10 text-gray-500 italic">No customers found.</p>
              ) : (
                <>
                  <div className="overflow-x-auto max-h-[600px] overflow-y-auto relative shadow rounded-lg border border-gray-100">
                    <table className="min-w-full divide-y divide-gray-100">
                      <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm border-b border-gray-200">
                        <tr>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer group hover:bg-gray-100 select-none transition-colors"
                            onClick={() => requestSort('apply_date')}
                          >
                            <div className="flex items-center">
                              Created At {getSortIcon('apply_date')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer group hover:bg-gray-100 select-none transition-colors"
                            onClick={() => requestSort('name')}
                          >
                            <div className="flex items-center">
                              Name {getSortIcon('name')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer group hover:bg-gray-100 select-none transition-colors"
                            onClick={() => requestSort('mobile_no')}
                          >
                            <div className="flex items-center">
                              Mobile {getSortIcon('mobile_no')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer group hover:bg-gray-100 select-none transition-colors"
                            onClick={() => requestSort('pan_number')}
                          >
                            <div className="flex items-center">
                              Pan Number {getSortIcon('pan_number')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer group hover:bg-gray-100 select-none transition-colors"
                            onClick={() => requestSort('mail_id')}
                          >
                            <div className="flex items-center">
                              Email {getSortIcon('mail_id')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer group hover:bg-gray-100 select-none transition-colors"
                            onClick={() => requestSort('isActive')}
                          >
                            <div className="flex items-center">
                              Status {getSortIcon('isActive')}
                            </div>
                          </th>
                          <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-50">
                        {sortedCustomers
                          .slice((currentPageCustomers - 1) * 10, currentPageCustomers * 10)
                          .map((customer) => (
                            <tr key={customer.id} className='hover:bg-gray-50 transition-all  cursor-pointer ease-in-out duration-300'>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                {customer.apply_date ? new Date(customer.apply_date).toLocaleDateString('en-GB') : 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name?.length > 10 ? customer.name.substring(0, 10) + '...' : customer.name}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mobile_no}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.pan_number}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mail_id}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                                  Active
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-center">
                                <button
                                  onClick={() => handleViewCustomer(customer)}
                                  className="text-indigo-600 bg-indigo-50 border border-indigo-600 hover:bg-indigo-600 rounded-xl px-2 py-1 hover:text-white font-bold"
                                >
                                  View
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Controls */}
                  <div className="px-4 py-6 flex items-center justify-between border-t border-gray-100 sm:px-6 mt-6">
                    <div className="flex-1 flex justify-between sm:hidden">
                      <button
                        onClick={() => setCurrentPageCustomers(prev => Math.max(prev - 1, 1))}
                        disabled={currentPageCustomers === 1}
                        className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                      >
                        <i className="fas fa-chevron-left mr-2"></i>
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentPageCustomers(prev => Math.min(prev + 1, Math.ceil(filteredCustomers.length / 10)))}
                        disabled={currentPageCustomers === Math.ceil(filteredCustomers.length / 10)}
                        className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                      >
                        Next
                        <i className="fas fa-chevron-right ml-2"></i>
                      </button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-500 font-medium">
                          Showing <span className="font-bold text-gray-900">{(currentPageCustomers - 1) * 10 + 1}</span> to <span className="font-bold text-gray-900">{Math.min(currentPageCustomers * 10, filteredCustomers.length)}</span> of{' '}
                          <span className="font-bold text-gray-900">{filteredCustomers.length}</span> results
                        </p>
                      </div>
                      <div>
                        <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                          <button
                            onClick={() => setCurrentPageCustomers(prev => Math.max(prev - 1, 1))}
                            disabled={currentPageCustomers === 1}
                            className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                          >
                            <span className="sr-only">Previous</span>
                            <i className="fas fa-chevron-left"></i>
                          </button>

                          {getPaginationRange(currentPageCustomers, Math.ceil(filteredCustomers.length / 10)).map((page, index) => (
                            <button
                              key={index}
                              onClick={() => typeof page === 'number' && setCurrentPageCustomers(page)}
                              className={`relative inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all duration-300 min-w-[40px] justify-center ${currentPageCustomers === page
                                ? 'z-10 bg-blue-600 text-white shadow-lg shadow-blue-200 scale-110'
                                : page === '...'
                                  ? 'text-gray-400 cursor-default'
                                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 shadow-sm active:scale-90'
                                }`}
                            >
                              {page}
                            </button>
                          ))}

                          <button
                            onClick={() => setCurrentPageCustomers(prev => Math.min(prev + 1, Math.ceil(filteredCustomers.length / 10)))}
                            disabled={currentPageCustomers === Math.ceil(filteredCustomers.length / 10)}
                            className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 hover:border-blue-300 hover:text-blue-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                          >
                            <span className="sr-only">Next</span>
                            <i className="fas fa-chevron-right"></i>
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderWallets = () => (
    <div className=" mx-auto py-6 sm:px-6 lg:px-4">
      <div className="">
        <AgentWalletList
          onRechargeClick={(wallet) => {
            setSelectedWalletAgent(wallet);
            setRechargeModalOpen(true);
          }}
        />
      </div>
    </div>
  );

  const renderRatecard = () => (
    <Ratecard />
  );


  const renderPayments = () => {

    const requestSort = (key) => {
      let direction = 'ascending';
      if (paymentSortConfig.key === key && paymentSortConfig.direction === 'ascending') {
        direction = 'descending';
      }
      setPaymentSortConfig({ key, direction });
    };

    const getSortIcon = (name) => {
      if (paymentSortConfig.key === name) {
        return paymentSortConfig.direction === 'ascending' ? <span className="ml-1 text-indigo-600 font-bold">▲</span> : <span className="ml-1 text-indigo-600 font-bold">▼</span>;
      }
      return <span className="ml-1 text-gray-300 group-hover:text-gray-400 font-bold text-[10px]">⇅</span>;
    };

    return (
      <div className=" mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Analytics & Management</h2>

          {/* Search and Filters */}

          <div className="sticky top-16 z-20 pt-4 -mx-4 px-4 sm:-mx-6 sm:px-6  flex flex-col gap-4">

            {/* Advanced Filters */}
            <div className="bg-white p-5 rounded-t-2xl border border-gray-100">
              <div className="flex items-center gap-2 mb-4">
                <i className="fas fa-filter text-xs text-gray-400"></i>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Advanced Filters</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-600">Filter by PAN</label>
                  <div className="relative">
                    <i className="fas fa-id-card absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs"></i>
                    <input
                      type="text"
                      placeholder="Enter PAN Number"
                      className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                      value={paymentFilters.pan}
                      onChange={(e) => {
                        setPaymentFilters({ ...paymentFilters, pan: e.target.value });
                        setCurrentPagePayments(1);
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-600">Filter by Mobile</label>
                  <div className="relative">
                    <i className="fas fa-mobile-alt absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs"></i>
                    <input
                      type="text"
                      placeholder="Enter Mobile Phone"
                      className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                      value={paymentFilters.mobile}
                      onChange={(e) => {
                        setPaymentFilters({ ...paymentFilters, mobile: e.target.value });
                        setCurrentPagePayments(1);
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-600">Filter by Agent</label>
                  <div className="relative">
                    <i className="fas fa-user-tie absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs"></i>
                    <input
                      type="text"
                      placeholder="Search Agent Name"
                      className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                      value={paymentFilters.agent}
                      onChange={(e) => {
                        setPaymentFilters({ ...paymentFilters, agent: e.target.value });
                        setCurrentPagePayments(1);
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-white shadow rounded-b-xl overflow-hidden border border-gray-100">
            <div className="px-4 py-6 sm:p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg leading-6 font-bold text-gray-900">Payments List</h3>
                <span className="text-xs font-black text-indigo-600 uppercase tracking-widest bg-indigo-50 px-3 py-1 rounded-full">
                  {filteredPayments.length} results
                </span>
              </div>
              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
                  <span className="ml-4 text-gray-500 font-medium">Loading payments...</span>
                </div>
              ) : filteredPayments.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-400 italic">No payments found matching your criteria.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto max-h-[600px] overflow-y-auto relative shadow rounded-lg border border-gray-200">
                    <table className="min-w-full divide-y divide-gray-100">
                      <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                        <tr>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">ID</th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('customer_name')}
                          >
                            <div className="flex items-center">
                              Customer {getSortIcon('customer_name')}
                            </div>
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">PAN / Mobile</th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('agent_name')}
                          >
                            <div className="flex items-center">
                              Agent {getSortIcon('agent_name')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('amount')}
                          >
                            <div className="flex items-center">
                              Amount {getSortIcon('amount')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('paid')}
                          >
                            <div className="flex items-center">
                              Status {getSortIcon('paid')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('created_at')}
                          >
                            <div className="flex items-center">
                              Date {getSortIcon('created_at')}
                            </div>
                          </th>
                          <th className="px-6 py-4 text-center text-xs font-bold text-gray-400 uppercase tracking-widest">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-50">
                        {filteredPayments
                          .slice((currentPagePayments - 1) * 10, currentPagePayments * 10)
                          .map((payment, index) => (
                            <tr key={payment.id} className="hover:bg-gray-50 transition-all cursor-pointer group">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-500">{(currentPagePayments - 1) * 10 + index + 1}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-bold text-gray-900 group-hover:text-indigo-600 transition-colors uppercase">{payment.customer_name}</div>
                                <div className="text-[10px] text-gray-400 font-black tracking-widest uppercase">ID: {payment.customer_id}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-700 font-medium">{payment.customer_pan || 'N/A'}</div>
                                <div className="text-xs text-gray-400">{payment.customer_mobile || 'N/A'}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-700 font-bold uppercase">{payment.agent_name}</div>
                                <div className="text-[10px] text-gray-400 font-black tracking-widest uppercase">ID: {payment.agent_id}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                <div className="font-black text-indigo-600 text-base">₹{payment.amount}</div>
                                <div className="text-[10px] text-gray-400 font-black uppercase tracking-widest">{payment.payment_method}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-3 py-1 inline-flex text-[10px] leading-5 font-black uppercase tracking-widest rounded-full ${payment.paid ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-yellow-50 text-yellow-600 border border-yellow-100'}`}>
                                  {payment.paid ? 'Paid' : 'Pending'}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-[11px] font-bold text-gray-500 leading-tight">
                                {new Date(payment.created_at).toLocaleDateString('en-GB')}<br />
                                <span className="text-[10px] text-gray-300 font-medium">{new Date(payment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <button
                                  onClick={() => handleViewPayment(payment)}
                                  className="bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white px-4 py-1.5 rounded-xl font-bold transition-all active:scale-95 text-xs shadow-sm shadow-indigo-100/50"
                                >
                                  Details
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Standardized Pagination Controls */}
                  <div className="px-4 py-6 flex items-center justify-between border-t border-gray-50 sm:px-6 mt-4">
                    <div className="flex-1 flex justify-between sm:hidden">
                      <button
                        onClick={() => setCurrentPagePayments(prev => Math.max(prev - 1, 1))}
                        disabled={currentPagePayments === 1}
                        className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                      >
                        <i className="fas fa-chevron-left mr-2"></i>
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentPagePayments(prev => Math.min(prev + 1, Math.ceil(filteredPayments.length / 10)))}
                        disabled={currentPagePayments === Math.ceil(filteredPayments.length / 10)}
                        className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                      >
                        Next
                        <i className="fas fa-chevron-right ml-2"></i>
                      </button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-500 font-medium">
                          Showing <span className="font-bold text-gray-900">{(currentPagePayments - 1) * 10 + 1}</span> to <span className="font-bold text-gray-900">{Math.min(currentPagePayments * 10, filteredPayments.length)}</span> of{' '}
                          <span className="font-bold text-gray-900">{filteredPayments.length}</span> results
                        </p>
                      </div>
                      <div>
                        <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                          <button
                            onClick={() => setCurrentPagePayments(prev => Math.max(prev - 1, 1))}
                            disabled={currentPagePayments === 1}
                            className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                          >
                            <span className="sr-only">Previous</span>
                            <i className="fas fa-chevron-left"></i>
                          </button>

                          {getPaginationRange(currentPagePayments, Math.ceil(filteredPayments.length / 10)).map((page, index) => (
                            <button
                              key={index}
                              onClick={() => typeof page === 'number' && setCurrentPagePayments(page)}
                              className={`relative inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all duration-300 min-w-[40px] justify-center ${currentPagePayments === page
                                ? 'z-10 bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-110'
                                : page === '...'
                                  ? 'text-gray-400 cursor-default'
                                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 shadow-sm active:scale-90'
                                }`}
                            >
                              {page}
                            </button>
                          ))}

                          <button
                            onClick={() => setCurrentPagePayments(prev => Math.min(prev + 1, Math.ceil(filteredPayments.length / 10)))}
                            disabled={currentPagePayments === Math.ceil(filteredPayments.length / 10)}
                            className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                          >
                            <span className="sr-only">Next</span>
                            <i className="fas fa-chevron-right"></i>
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderReports = () => (
    <div className=" mx-auto py-10 px-4 sm:px-6 lg:px-8 bg-gray-50/30">
      <div className="flex flex-col gap-12">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-end gap-6">
          <div>
            <h1 className="text-4xl font-black text-gray-900 tracking-tight mb-2">Detailed Reports & Analytics</h1>
            <p className="text-gray-500 font-medium text-lg">A comprehensive overview of system entities, financial status, and user activity.</p>
          </div>
          {/* <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-700 shadow-sm hover:shadow-md transition-all active:scale-95"
          >
            <i className="fas fa-print"></i>
            Export PDF
          </button> */}
        </div>

        {/* Top-Level Summary Analytics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard title="Total Agents" onClick={() => navigate('/superadmin/agents')} value={agents.length} icon={<i className="fas fa-users-cog"></i>} color="bg-indigo-500" />
          <DashboardCard title="Total Subadmins" onClick={() => navigate('/superadmin/subadmins')} value={subadmins.length} icon={<i className="fas fa-user-shield"></i>} color="bg-emerald-500" />
          <DashboardCard title="Total CAs" onClick={() => navigate('/superadmin/cas')} value={cas.length} icon={<i className="fas fa-user-tie"></i>} color="bg-violet-500" />
          <DashboardCard title="Total Customers" onClick={() => navigate('/superadmin/customers')} value={customers.length} icon={<i className="fas fa-users"></i>} color="bg-amber-500" />
          <DashboardCard title="Total Payments" onClick={() => navigate('/superadmin/payments')} value={payments.length} icon={<i className="fas fa-credit-card"></i>} color="bg-rose-500" />
          <DashboardCard title="Total Revenue" onClick={() => navigate('/superadmin/revenue')} value={`₹${(dashboardStats.totalRevenue || 0).toLocaleString()}`} icon={<i className="fas fa-wallet"></i>} color="bg-sky-500" />
          <DashboardCard title="ITR Pending" onClick={() => navigate('/superadmin/ITR')} value={dashboardStats.itrpending || 0} icon={<i className="fas fa-clock"></i>} color="bg-orange-500" />
          <DashboardCard title="ITR Completed" onClick={() => navigate('/superadmin/ITR')} value={dashboardStats.itrcompleted || 0} icon={<i className="fas fa-check-circle"></i>} color="bg-green-500" />
        </div>

        {/* Advanced Data Visualization */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Entity Distribution Bar Chart */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[400px]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Entity Distribution</h3>
              <i className="fas fa-chart-bar text-gray-300"></i>
            </div>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportsAnalytics.entityDistribution} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    cursor={{ fill: '#f8fafc' }}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={45}>
                    {reportsAnalytics.entityDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ITR Performance Overview */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[400px]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Operational Performance</h3>
              <i className="fas fa-tachometer-alt text-gray-300"></i>
            </div>
            <div className="grid grid-cols-2 gap-4 flex-1">
              <div className="flex flex-col gap-4">
                <div className="bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100/50">
                  <div className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-1">Queue Status</div>
                  <div className="text-2xl font-black text-indigo-900">{dashboardStats.itrpending || 0} Pending</div>
                </div>
                <div className="bg-emerald-50/50 p-6 rounded-2xl border border-emerald-100/50">
                  <div className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-1">Completion Rate</div>
                  <div className="text-2xl font-black text-emerald-900">{((dashboardStats.itrcompleted / (dashboardStats.itrpending + dashboardStats.itrcompleted || 1)) * 100).toFixed(1)}%</div>
                </div>
              </div>
              <div className="h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Pending', value: dashboardStats.itrpending || 0 },
                        { name: 'Completed', value: dashboardStats.itrcompleted || 0 }
                      ]}
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      <Cell fill="#fcd34d" />
                      <Cell fill="#10b981" />
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '15px' }} />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Report Tables */}
        <div className="space-y-12">
          {/* Section: User Overviews */}
          <div className="grid grid-cols-1 overflow-hidden hover:overflow-visible xl:grid-cols-2 gap-10">
            {/* Recent Agents */}
            <ReportTable
              title="Agents Performance Overview"
              icon="fa-users-cog"
              data={agents.slice(0, 5)}
              columns={[
                { header: 'Agent Name', key: 'name', bold: true },
                { header: 'Mobile', key: 'mobile_no' },
                { header: 'Status', key: 'isagent', badge: true },
                { header: 'W. Balance', key: 'wbalance', currency: true }
              ]}
              onViewAll={() => setActiveSection('agents')}
            />

            {/* Recent Subadmins */}
            <ReportTable
              title="Subadmins Activity"
              icon="fa-user-shield"
              data={subadmins.slice(0, 5)}
              columns={[
                { header: 'Username', key: 'username', bold: true },
                { header: 'Permissions', key: 'permissions', array: true },
                { header: 'Status', key: 'status', constant: 'Active', badge: true }
              ]}
              onViewAll={() => setActiveSection('subadmins')}
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
            {/* Recent CAs */}
            <ReportTable
              title="CA Operational Status"
              icon="fa-user-tie"
              data={cas.slice(0, 5)}
              columns={[
                { header: 'CA Name', key: 'name', bold: true },
                { header: 'Email', key: 'email' },
                { header: 'Status', key: 'isca', boolean: true, badge: true }
              ]}
              onViewAll={() => setActiveSection('cas')}
            />

            {/* Recent Customers */}
            <ReportTable
              title="Recent Customer Influx"
              icon="fa-users"
              data={customers.slice(0, 5)}
              columns={[
                { header: 'Customer', key: 'name', bold: true },
                { header: 'Mobile', key: 'mobile_no' },
                { header: 'Filing Type', key: 'filling_type' }
              ]}
              onViewAll={() => setActiveSection('customers')}
            />
          </div>

          {/* Large Transactional Overview */}
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-10 py-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center text-white text-xl shadow-lg ring-4 ring-rose-50">
                  <i className="fas fa-donate"></i>
                </div>
                <div>
                  <h3 className="text-2xl font-black text-gray-800 tracking-tight">Financial Transaction Log</h3>
                  <p className="text-sm font-medium text-gray-400">Real-time payment and revenue tracking across the platform.</p>
                </div>
              </div>
              <button
                onClick={() => setActiveSection('payments')}
                className="px-6 py-2 bg-rose-500 text-white rounded-xl text-sm font-black hover:bg-rose-600 transition-all shadow-lg shadow-rose-200 active:scale-95"
              >
                Full Ledger
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-white sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Transaction ID</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Customer Details</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Amount</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Method</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Status</th>
                    <th className="px-10 py-6 text-left text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50/50">
                  {payments.slice(0, 8).map((p) => (
                    <tr key={p.id} className="hover:bg-rose-50/20 transition-colors group">
                      <td className="px-10 py-6 whitespace-nowrap">
                        <span className="px-3 py-1.5 bg-gray-100 rounded-lg text-xs font-black text-gray-600">#{p.id}</span>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap">
                        <div className="text-sm font-black text-gray-800">{p.customer_name || 'Anonymous'}</div>
                        <div className="text-xs font-bold text-gray-400">PAN: {p.pan_number || 'N/A'}</div>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap">
                        <div className="text-sm font-black text-gray-900 italic">₹{(p.amount || 0).toLocaleString()}</div>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <i className={`fas ${p.payment_method === 'online' ? 'fa-globe' : 'fa-money-bill-wave'} text-xs text-gray-300`}></i>
                          <span className="text-xs font-bold text-gray-600 capitalize">{p.payment_method || 'Other'}</span>
                        </div>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap">
                        <span className={`px-4 py-2 text-[10px] font-black rounded-full uppercase tracking-widest shadow-sm ${p.paid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {p.paid ? 'Confirmed' : 'Pending Verification'}
                        </span>
                      </td>
                      <td className="px-10 py-6 whitespace-nowrap text-xs font-bold text-gray-500">
                        {new Date(p.created_at).toLocaleDateString('en-GB')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderMessages = () => (
    <div className=" mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Messages</h3>
              <button
                onClick={() => setShowMessageModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Send New Message
              </button>
            </div>
            {loading ? (
              <p>Loading messages...</p>
            ) : sentMessages.length === 0 ? (
              <p>No messages sent yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recipient</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Message</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {sentMessages.map((message) => (
                      <tr key={message.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {message.recipient_subadmin?.username || message.recipient_agent?.name || message.recipient_ca?.name || 'Unknown'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
                          {message.recipient_type}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                          {message.message}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(message.created_at).toLocaleDateString('en-GB')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const handleSendMessage = async () => {
    if (!messageForm.recipientType || !messageForm.recipientId || !messageForm.message) {
      alert('Please fill in all fields');
      return;
    }
    try {
      await sendMessage(messageForm.recipientId, messageForm.recipientType, messageForm.message);
      // Refresh sent messages
      const sentMsgs = await getSentMessages();
      setSentMessages(sentMsgs);
      setShowMessageModal(false);
      setMessageForm({ recipientType: '', recipientId: '', message: '' });
      alert('Message sent successfully');
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    }
  };

  const handleUpdateCustomerFormField = (fieldId, settings) => {
    setCustomerFormFields(prev => prev.map(field =>
      field.id === fieldId ? { ...field, ...settings } : field
    ));
  };

  const handleBulkUpdateCustomerFormFields = (type, checked) => {
    const hiddenFields = ['profile_photo', 'password'];
    setCustomerFormFields(prev => prev.map(field => {
      // Only update fields NOT in the hidden list
      if (!hiddenFields.includes(field.field_name)) {
        return { ...field, [type]: checked };
      }
      return field;
    }));
  };

  const handleCancelCustomerFormFields = () => {
    setCustomerFormFields(JSON.parse(JSON.stringify(originalCustomerFormFields)));
  };

  const handleSaveCustomerFormFields = async () => {
    try {
      setLoading(true);
      // Find what changed
      const changedFields = customerFormFields.filter(field => {
        const original = originalCustomerFormFields.find(o => o.id === field.id);
        return original && (original.is_required !== field.is_required || original.is_recommended !== field.is_recommended);
      });

      if (changedFields.length === 0) {
        Swal.fire('No changes detected', '', 'info');
        return;
      }

      const updates = changedFields.map(field =>
        updateCustomerFormField(field.id, {
          is_required: field.is_required,
          is_recommended: field.is_recommended
        })
      );

      await Promise.all(updates);

      // Update original state after successful save
      setOriginalCustomerFormFields(JSON.parse(JSON.stringify(customerFormFields)));

      Swal.fire({
        icon: 'success',
        title: 'Saved!',
        text: 'Customer form fields updated successfully.',
        timer: 2000,
        showConfirmButton: false
      });
    } catch (error) {
      console.error('Error saving customer form fields:', error);
      Swal.fire('Error', 'Failed to save changes. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const renderCustomerFormFields = () => (
    <div className=" mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 sm:px-0">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Customer Form Fields</h3>
              {JSON.stringify(customerFormFields) !== JSON.stringify(originalCustomerFormFields) && (
                <div className="flex gap-2">
                  <button
                    onClick={handleCancelCustomerFormFields}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors font-medium text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveCustomerFormFields}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-all font-medium text-sm shadow-sm active:scale-95"
                  >
                    Submit Changes
                  </button>
                </div>
              )}
            </div>
            {loading ? (
              <p>Loading customer form fields...</p>
            ) : customerFormFields.length === 0 ? (
              <p>No customer form fields found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Label</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={
                              customerFormFields.filter(f => !['profile_photo', 'password'].includes(f.field_name)).length > 0 &&
                              customerFormFields.filter(f => !['profile_photo', 'password'].includes(f.field_name)).every(f => f.is_required)
                            }
                            onChange={(e) => handleBulkUpdateCustomerFormFields('is_required', e.target.checked)}
                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded cursor-pointer"
                            title="Select All Required"
                          />
                          <span>Show</span>
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={
                              customerFormFields.filter(f => !['profile_photo', 'password'].includes(f.field_name)).length > 0 &&
                              customerFormFields.filter(f => !['profile_photo', 'password'].includes(f.field_name)).every(f => f.is_recommended)
                            }
                            onChange={(e) => handleBulkUpdateCustomerFormFields('is_recommended', e.target.checked)}
                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded cursor-pointer"
                            title="Select All Recommended"
                          />
                          <span>Mandatory</span>
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {customerFormFields
                      .filter(field => !['profile_photo', 'password'].includes(field.field_name))
                      .map((field) => (
                        <tr key={field.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{field.field_label}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{field.field_type}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <input
                              type="checkbox"
                              checked={['name', 'pan_number', 'mobile_no'].includes(field.field_name) ? true : field.is_required}
                              disabled={['name', 'pan_number', 'mobile_no'].includes(field.field_name)}
                              onChange={(e) => handleUpdateCustomerFormField(field.id, { is_required: e.target.checked, is_recommended: field.is_recommended })}
                              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <input
                              type="checkbox"
                              checked={['name', 'pan_number', 'mobile_no'].includes(field.field_name) ? true : field.is_recommended}
                              disabled={['name', 'pan_number', 'mobile_no'].includes(field.field_name)}
                              onChange={(e) => handleUpdateCustomerFormField(field.id, { is_required: field.is_required, is_recommended: e.target.checked })}
                              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <span className="text-gray-500">Order: {field.display_order}</span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const handleUpdateAssignCA = async (itrId, caId) => {
    if (!caId) return;
    try {
      const response = await assignCAtoITR(itrId, caId);
      alert(response.message || 'CA assigned successfully');
      // Refresh ITRs list
      await fetchItrs();
      if (selectedITR && selectedITR.id === itrId) {
        refreshSelectedITR();
      }
    } catch (error) {
      console.error('Error assigning CA:', error);
      alert('Failed to assign CA');
    }
  };

  const handleUpdateAssignSubadmin = async (itrId, subadminId) => {
    if (!subadminId) return;
    try {
      const response = await assignSubadmintoITR(itrId, subadminId);
      alert(response.message || 'Subadmin assigned successfully');
      // Refresh ITRs list
      await fetchItrs();
      if (selectedITR && selectedITR.id === itrId) {
        refreshSelectedITR();
      }
    } catch (error) {
      console.error('Error assigning Subadmin:', error);
      alert('Failed to assign Subadmin');
    }
  };

  const handleUndoReject = async (itrId) => {
    if (!window.confirm('Are you sure you want to cancel this rejection and set it back to Pending?')) {
      return;
    }
    try {
      const response = await undoRejectITR(itrId);
      alert(response.message || 'Rejection cancelled successfully');
      // Refresh ITRs list
      await fetchItrs();
    } catch (error) {
      console.error('Error undoing rejection:', error);
      alert('Failed to cancel rejection');
    }
  };


  const handleViewITRFlow = async (itr) => {
    setSelectedITRFlow(itr);
    try {
      const history = await getITRFlowHistory(itr.id);
      setItrFlowHistory(history);
    } catch (error) {
      console.error('Error fetching ITR flow history:', error);
      setItrFlowHistory(null);
    }
    setShowITRFlowModal(true);
  };

  const handleViewHistory = async (itr) => {
    setSelectedITR(itr);
    setLoadingHistory(true);
    setShowHistoryModal(true);
    try {
      const history = await getITRHistory(itr.id);
      setItrHistoryData(history);
    } catch (error) {
      console.error('Error fetching ITR history:', error);
      alert('Failed to fetch ITR history');
      setShowHistoryModal(false);
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchAgentTransactions = async (agentId, page = 1) => {
    setLoadingTransactions(true);
    setTransactionPage(page);
    try {
      const data = await getAgentWalletTransactions(agentId, page, 10);
      setAgentTransactions(data.transactions || []);
      setTotalTransactions(data.total || 0);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      alert('Failed to fetch transactions');
    } finally {
      setLoadingTransactions(false);
    }
  };

  const calculateAge = (dob) => {
    if (!dob) return '';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleEditITR = (itr) => {
    setIsEditingITR(true);
    setItrEditForm({
      name: itr.name || '',
      father_name: itr.father_name || '',
      dob: itr.dob || '',
      mobile_no: itr.mobile_no || '',
      mail_id: itr.mail_id || '',
      pan_number: itr.pan_number || '',
      adhar_number: itr.adhar_number || '',
      account_number: itr.account_number || '',
      bank_name: itr.bank_name || '',
      ifsc_code: itr.ifsc_code || '',
      tds_amount: itr.tds_amount || '',
      itr_password: itr.itr_password || '',
      asst_year: itr.asst_year || '',
      mobile_no_adhar_registered: itr.mobile_no_adhar_registered || '',
      income_slab: itr.income_slab || '',
      income_type: itr.income_type || '',
      filling_type: itr.filling_type || '',
      last_ay_income: itr.last_ay_income || '',
      customer_type: itr.customer_type || '',
      // Add other fields as necessary
    });
  };

  // Variables already declared at the top component level

  const handleCancelEditITR = () => {
    setIsEditingITR(false);
    setItrEditForm({ ...selectedITR });
    setItrEditErrors({});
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

  const triggerItrValidationPopup = (message) => {
    setItrValidationMessage(message);
    setShowItrValidationPopup(true);
    setTimeout(() => {
      setShowItrValidationPopup(false);
    }, 4000);
  };

  const validateItrField = (name, value) => {
    let error = '';
    const valStr = typeof value === 'string' ? value : String(value || '');

    switch (name) {
      case 'name':
        if (valStr.trim()) {
          if (valStr.trim().length < 3 || valStr.trim().length > 50) error = 'Name must be between 3 and 50 characters';
          else if (!/^[A-Za-z\s]+$/.test(valStr)) error = 'Name can only contain alphabets and spaces';
        }
        break;
      case 'father_name':
        if (valStr.trim()) {
          if (valStr.trim().length < 3 || valStr.trim().length > 50) error = "Father's name must be between 3 and 50 characters";
          else if (!/^[A-Za-z\s]+$/.test(valStr)) error = "Father's name can only contain alphabets and spaces";
        }
        break;
      case 'mobile_no':
        if (valStr.trim() && !/^\d{10}$/.test(valStr)) error = 'Mobile number must be exactly 10 digits';
        break;
      case 'mail_id':
        if (valStr.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valStr)) error = 'Invalid email format (must include @ and .)';
        break;
      case 'itr_password':
        if (valStr && valStr.length < 6) error = 'Password must be at least 6 characters';
        break;
      case 'pan_number':
        if (valStr && !/^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/.test(valStr)) error = 'Invalid PAN format (e.g., ABCDE1234F)';
        break;
      case 'adhar_number':
        if (valStr && !/^\d{12}$/.test(valStr)) error = 'Aadhaar Number must be exactly 12 digits';
        break;
      case 'account_number':
        if (valStr && !/^\d{8,25}$/.test(valStr)) error = 'Account Number must be between 8 and 25 digits';
        break;
      case 'ifsc_code':
        if (valStr && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(valStr)) error = 'Invalid IFSC Code format';
        break;
      case 'bank_name':
        if (valStr && !/^[A-Za-z\s]{3,30}$/.test(valStr)) error = 'Bank name must be 3-30 letters';
        break;
      case 'dob':
        if (valStr) {
          if (!isEighteenOrOlder(valStr)) error = 'Age must be 18 years or older';
          else if (new Date(valStr).getFullYear() < 1920) error = 'Year of birth must be 1920 or later';
        }
        break;
      case 'asst_year':
        break;
      case 'tds_amount':
        if (valStr && (parseFloat(valStr) < 0 || parseFloat(valStr) > 1000)) error = 'TDS amount must be between 0 and 1000';
        break;
      case 'last_ay_income':
        if (valStr && parseFloat(valStr) < 0) error = 'Last A.Y income cannot be negative';
        else if (valStr && valStr.length > 10) error = 'Last A.Y income cannot exceed 10 digits';
        break;
      case 'income_slab':
        break;
      default:
        break;
    }
    return error;
  };

  const handleItrInputChange = (field, originalValue) => {
    let value = String(originalValue || '');

    // Input Masking
    if (field === 'father_name' || field === 'name') {
      value = value.replace(/[^a-zA-Z\s]/g, '').slice(0, 50);
    } else if (field === 'pan_number') {
      value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    } else if (field === 'ifsc_code') {
      value = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
    } else if (field === 'adhar_number') {
      value = value.replace(/[^0-9]/g, '').slice(0, 12);
    } else if (field === 'mobile_no') {
      value = value.replace(/[^0-9]/g, '').slice(0, 10);
    } else if (field === 'account_number') {
      value = value.replace(/[^0-9]/g, '').slice(0, 25);
    } else if (field === 'bank_name') {
      value = value.toUpperCase().replace(/[^A-Z\s]/g, '').slice(0, 30);
    } else if (field === 'tds_amount') {
      value = value.replace(/\D/g, '');
      if (value !== '' && parseInt(value, 10) > 1000) value = '1000';
    } else if (field === 'last_ay_income') {
      value = value.replace(/\D/g, '').slice(0, 10);
    } else if (field === 'tds_details') {
      // Allow only initial digits and optionally a single decimal followed by digits
      const match = value.match(/^\d*\.?\d*/);
      value = match ? match[0] : '';
    }

    // Real-time PAN format warning
    if (field === 'pan_number' && value.length === 10) {
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      if (!panRegex.test(value)) {
        triggerItrValidationPopup('Invalid PAN format! Must be alphanumeric (e.g., ABCDE1234F).');
      }
    }

    if (field === 'dob') {
      const parts = value.split('-');
      if (parts[0] && parts[0].length > 4) {
        parts[0] = parts[0].slice(0, 4);
        value = parts.join('-');
      }
    }

    setItrEditForm({ ...itrEditForm, [field]: value });

    // Real-time validation
    const error = validateItrField(field, value);
    setItrEditErrors(prev => ({ ...prev, [field]: error }));
  };

  const handleSaveITR = async () => {
    try {
      if (!selectedITR) return;

      const fieldsToValidate = [
        'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number',
        'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'asst_year',
        'mobile_no', 'mail_id', 'income_slab', 'income_type', 'filling_type',
        'last_ay_income', 'customer_type'
      ];

      const newErrors = {};
      let firstInvalidField = null;

      fieldsToValidate.forEach(fieldName => {
        const value = itrEditForm[fieldName];
        const error = validateItrField(fieldName, value);

        if (error) {
          newErrors[fieldName] = error;
          if (!firstInvalidField) firstInvalidField = fieldName;
        }
      });

      if (Object.keys(newErrors).length > 0) {
        setItrEditErrors(prev => ({ ...prev, ...newErrors }));
        triggerItrValidationPopup('Please fix the highlighted errors before saving.');

        // Scroll to first invalid field
        if (firstInvalidField) {
          const el = document.getElementById(`itr-edit-${firstInvalidField}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      const updatedITR = await updateITR(selectedITR.id, itrEditForm);

      setItrs(itrs.map(i => i.id === selectedITR.id ? { ...i, ...updatedITR } : i));
      setSelectedITR({ ...selectedITR, ...updatedITR });
      setIsEditingITR(false);
      setItrEditErrors({});
      alert('ITR details updated successfully');
    } catch (error) {
      console.error('Error updating ITR:', error);
      alert('Failed to update ITR details');
    }
  };

  const renderITR = () => {
    const { completed: completedCount, inprogress: inProgressCount, everification: eVerificationCount, rejected: rejectedCount, pending: pendingCount, filled: FilledCount } = itrCounts;

    const normalize = (s) => (s || '').toLowerCase();

    const requestSort = (key) => {
      let direction = 'ascending';
      if (itrSortConfig.key === key && itrSortConfig.direction === 'ascending') {
        direction = 'descending';
      }
      setItrSortConfig({ key, direction });
    };

    const getSortIcon = (name) => {
      if (itrSortConfig.key === name) {
        return itrSortConfig.direction === 'ascending' ? <span className="ml-1 text-indigo-600">▲</span> : <span className="ml-1 text-indigo-600">▼</span>;
      }
      return <span className="ml-1 text-gray-300 group-hover:text-gray-400">⇅</span>;
    };


    return (
      <div className="mx-auto pt-6 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6 border-b border-gray-100">
              <div className="sticky top-16 bg-white z-20 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 shadow-sm flex flex-col mb-6 gap-4">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                  <div className="flex items-center gap-4 w-full md:w-auto">
                    <h3 className="text-lg leading-6 font-bold text-gray-900 border-l-4 border-[#7A306D] pl-3">All ITRs</h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'all', label: 'Total', count: itrs.length, color: 'bg-[#7A306D]' },
                      { id: 'pending', label: 'Pending', count: pendingCount, color: 'bg-yellow-600' },
                      { id: 'inprogress', label: 'In Progress', count: inProgressCount, color: 'bg-blue-600' },
                      { id: 'Filled', label: 'CA', count: FilledCount, color: 'bg-purple-600' },
                      { id: 'e-verification', label: 'E-verify', count: eVerificationCount, color: 'bg-teal-500' },
                      { id: 'completed', label: 'Completed', count: completedCount, color: 'bg-green-600' },
                      { id: 'rejected', label: 'Rejected', count: rejectedCount, color: 'bg-red-600' }
                    ].map((filter) => (
                      <button
                        key={filter.id}
                        onClick={() => {
                          setItrFilter(filter.id);
                          setCurrentPageITR(1);
                        }}
                        className={`${filter.color} flex items-center px-4 py-2 gap-2 rounded-xl shadow-sm hover:shadow-md active:scale-95 transition-all text-white ${itrFilter === filter.id ? 'ring-2 ring-offset-2 ring-indigo-400 opacity-100' : 'opacity-80'}`}
                      >
                        <span className="text-xs font-bold uppercase tracking-tight">{filter.label}</span>
                        <span className="bg-white/20 px-2 py-0.5 rounded-lg text-sm font-black">{filter.count}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="w-full bg-gray-50/50 p-4 rounded-2xl border border-gray-100 shadow-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
                    {/* Date From */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">From Date</label>
                      <input
                        type="date"
                        value={itrStartDate}
                        onChange={(e) => {
                          setItrStartDate(e.target.value);
                          setCurrentPageITR(1);
                        }}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#7A306D] outline-none transition-all shadow-sm"
                      />
                    </div>

                    {/* Date To */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">To Date</label>
                      <input
                        type="date"
                        value={itrEndDate}
                        onChange={(e) => {
                          setItrEndDate(e.target.value);
                          setCurrentPageITR(1);
                        }}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#7A306D] outline-none transition-all shadow-sm"
                      />
                    </div>

                    {/* Filling Type */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Filling Type</label>
                      <select
                        value={itrFillingTypeFilter}
                        onChange={(e) => {
                          setItrFillingTypeFilter(e.target.value);
                          setCurrentPageITR(1);
                        }}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#7A306D] outline-none transition-all shadow-sm cursor-pointer"
                      >
                        <option value="all">All Types</option>
                        <option value="New">New</option>
                        <option value="Renew">Renew</option>
                      </select>
                    </div>

                    {/* Customer Type */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Customer Type</label>
                      <select
                        value={itrCustomerTypeFilter}
                        onChange={(e) => {
                          setItrCustomerTypeFilter(e.target.value);
                          setCurrentPageITR(1);
                        }}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#7A306D] outline-none transition-all shadow-sm cursor-pointer"
                      >
                        <option value="all">All Customers</option>
                        <option value="Prime">Prime</option>
                        <option value="Non-Prime">Non-Prime</option>
                      </select>
                    </div>

                    {/* Assessment Year Filter */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Asst. Year</label>
                      <select
                        value={itrAsstYearFilter}
                        onChange={(e) => {
                          setItrAsstYearFilter(e.target.value);
                          setCurrentPageITR(1);
                        }}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#7A306D] outline-none transition-all shadow-sm cursor-pointer"
                      >
                        <option value="all">All Years</option>
                        {uniqueAsstYears.map(year => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                    </div>

                    {/* Clear Button */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setItrStartDate('');
                          setItrEndDate('');
                          setItrFillingTypeFilter('all');
                          setItrCustomerTypeFilter('all');
                          setItrAsstYearFilter('all');
                        }}
                        className="flex-1 px-4 py-2 bg-white border border-gray-200 text-gray-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-50 hover:text-red-500 hover:border-red-100 transition-all shadow-sm active:scale-95"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>
                </div>

                <div className="w-full">
                  <div className="relative flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        className="w-full px-4 py-2 bg-white border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-[#7A306D] outline-none transition-all pl-10 text-sm font-medium"
                        placeholder="Search ITRs by Name, PAN, Mobile or ID..."
                        value={itrLocalSearchQuery}
                        onChange={(e) => setItrLocalSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setItrSearchQuery(itrLocalSearchQuery);
                            setCurrentPageITR(1);
                          }
                        }}
                      />
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                        <i className="fas fa-search"></i>
                      </div>
                      {itrLocalSearchQuery && (
                        <button
                          onClick={() => {
                            setItrLocalSearchQuery('');
                            setItrSearchQuery('');
                            setCurrentPageITR(1);
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          <i className="fas fa-times-circle"></i>
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setItrSearchQuery(itrLocalSearchQuery);
                        setCurrentPageITR(1);
                      }}
                      className="bg-[#7A306D] hover:bg-[#5a2350] text-white px-6 py-2 rounded-xl text-sm font-bold shadow-md transition-all active:scale-95"
                    >
                      SEARCH
                    </button>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="py-20 text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#7A306D] border-t-transparent mb-4"></div>
                  <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Loading ITRs...</p>
                </div>
              ) : itrs.length === 0 ? (
                <div className="py-20 text-center">
                  <i className="fas fa-folder-open text-gray-200 text-5xl mb-4"></i>
                  <p className="text-gray-400 font-medium">No ITRs found in the system.</p>
                </div>
              ) : filteredItrs.length === 0 ? (
                <div className="py-20 text-center text-gray-400">
                  <i className="fas fa-search text-5xl mb-4 opacity-20"></i>
                  <p className="text-lg font-medium">No ITRs match your criteria.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto max-h-[600px] min-h-[300px] overflow-y-auto relative shadow rounded-lg border border-gray-100">
                    <table className="min-w-full divide-y divide-gray-100">
                      <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                        <tr>
                          {/* <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">ID</th> */}
                          <th
                            className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('created_at')}
                          >
                            <div className="flex items-center">
                              Created {getSortIcon('created_at')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('customer_name')}
                          >
                            <div className="flex items-center">
                              Customer {getSortIcon('customer_name')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('pan_number')}
                          >
                            <div className="flex items-center">
                              PAN Number {getSortIcon('pan_number')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('asst_year')}
                          >
                            <div className="flex items-center">
                              Asst Year {getSortIcon('asst_year')}
                            </div>
                          </th>
                          <th
                            className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('agent_name')}
                          >
                            <div className="flex items-center">
                              Agent Details {getSortIcon('agent_name')}
                            </div>
                          </th>
                          <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Assigned Subadmin</th>
                          <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Assigned CA</th>
                          <th
                            className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest cursor-pointer hover:bg-gray-100 select-none group transition-colors"
                            onClick={() => requestSort('status')}
                          >
                            <div className="flex items-center">
                              Status {getSortIcon('status')}
                            </div>
                          </th>
                          <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-50">
                        {sortedItrs
                          .map((itr, index) => (
                            <tr key={itr.id} className='hover:bg-gray-100 transition-all duration-300 group'>
                              <td className="px-6 py-4 whitespace-nowrap text-[11px] font-bold text-gray-500">
                                {new Date(itr.created_at).toLocaleDateString('en-GB')}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex flex-col">
                                  <span
                                    className="text-xs font-bold text-gray-800 group-hover:text-indigo-600 transition-colors uppercase tracking-tight cursor-help"
                                    title={itr.customer_name}
                                  >
                                    {itr.customer_name?.length > 12 ? `${itr.customer_name.substring(0, 12)}...` : (itr.customer_name || 'N/A')}
                                  </span>
                                  <span className="text-[10px] font-medium text-gray-400">
                                    {itr.mobile_no || 'N/A'}
                                  </span>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-[11px] font-black text-gray-600">
                                {itr.pan_number || 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-[11px] font-black text-gray-600">
                                {itr.asst_year || 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex flex-col">
                                  <span className="text-[11px] font-black text-gray-700 uppercase tracking-tighter">
                                    {itr.agent_name || 'N/A'}
                                  </span>
                                  <span className="text-[10px] font-medium text-gray-400">
                                    {itr.agent_mobile || 'N/A'}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                {['Pending', 'In Progress'].includes(itr.status) ? (
                                  <select
                                    className="bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none hover:border-indigo-300 transition-all cursor-pointer shadow-sm text-blue-600"
                                    value={itr.subadmin_id || ''}
                                    onChange={(e) => handleUpdateAssignSubadmin(itr.id, e.target.value)}
                                  >
                                    <option value="">Select</option>
                                    {subadmins.map(s => (
                                      <option key={s.id} value={s.id}>{s.username}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className='bg-blue-50 text-blue-600 border border-blue-100 text-[10px] py-1.5 px-4 font-black uppercase tracking-widest rounded-full shadow-sm inline-block'>
                                    {itr.subadmin_username || 'N/A'}
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-4 whitespace-nowrap">
                                {['Filled', 'In Progress'].includes(itr.status) ? (
                                  <select
                                    className="bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none hover:border-indigo-300 transition-all cursor-pointer shadow-sm text-indigo-600"
                                    value={itr.ca_id || ''}
                                    onChange={(e) => handleUpdateAssignCA(itr.id, e.target.value)}
                                  >
                                    <option value="">Select CA</option>
                                    {cas.map(ca => (
                                      <option key={ca.id} value={ca.id}>{ca.name}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className='bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] py-1.5 px-4 font-black uppercase tracking-widest rounded-full shadow-sm'>
                                    {itr.ca_name || cas.find(ca => ca.id === itr.ca_id)?.name || 'N/A'}
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                {(() => {
                                  const status = itr.status || 'Pending';
                                  let bgColor = '#FFA500';

                                  if (status === 'Pending') bgColor = '#FFA500';
                                  else if (status.includes('Progress')) bgColor = '#2196F3';
                                  else if (status === 'Filled') bgColor = '#9C27B0';
                                  else if (status === 'E-verification') bgColor = '#00BCD4';
                                  else if (status === 'Completed') bgColor = '#4CAF50';
                                  else if (status === 'Rejected') bgColor = '#F44336';

                                  return (
                                    <div className="relative group/status">
                                      <span
                                        className="inline-flex items-center justify-center w-32 text-center text-[9px] leading-5 font-black uppercase tracking-widest rounded-full py-1 text-white shadow-sm"
                                        style={{ backgroundColor: bgColor }}
                                      >
                                        {status}
                                      </span>
                                      {status === 'Rejected' && (
                                        <div
                                          className={`absolute ${index < 3 ? 'top-full pt-4 slide-in-from-top-2' : 'bottom-full pb-4 slide-in-from-bottom-2'} left-1/2 -translate-x-1/2 hidden group-hover/status:block z-50 animate-in fade-in duration-200`}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <div className="bg-gray-900/95 text-white text-[10px] py-3 px-4 rounded-2xl whitespace-normal min-w-[220px] max-w-[320px] backdrop-blur-md border border-white/10 shadow-2xl relative">
                                            <p className="font-black mb-2 border-b border-white/10 pb-2 flex justify-between items-center text-[9px] uppercase tracking-widest text-red-400">
                                              Rejection Log
                                              <button
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleUndoReject(itr.id);
                                                }}
                                                className="ml-2 bg-red-600 hover:bg-red-700 text-white text-[8px] px-2 py-1 rounded cursor-pointer transition-all duration-200 active:scale-95 font-bold uppercase"
                                              >
                                                Cancel Rejection
                                              </button>
                                            </p>
                                            <div className="mb-2 text-gray-200 leading-relaxed font-medium italic">
                                              "{itr.Comment || 'No comment provided'}"
                                            </div>
                                            {itr.extra_charge && (
                                              <p className='bg-red-500/20 text-red-200 border border-red-500/30 rounded-lg px-2 py-1 inline-block text-[9px] font-black tracking-widest'>
                                                EXTRA: ₹{itr.extra_charge}
                                              </p>
                                            )}
                                            {/* Triangle Indicator */}
                                            <div className={`absolute ${index < 3 ? 'bottom-full border-b-gray-900/95' : 'top-full border-t-gray-900/95'} left-1/2 -translate-x-1/2 border-8 border-transparent`}></div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex justify-center">
                                <button
                                  onClick={() => {
                                    setSelectedITR(itr);
                                    setShowITRModal(true);
                                  }}
                                  className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all active:scale-95 text-[10px] font-black uppercase tracking-widest shadow-md shadow-indigo-100 flex items-center justify-center gap-2"
                                  title="View Details"
                                >
                                  <i className="fas fa-eye"></i>
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Standardized Pagination Controls */}
                  <div className="px-4 py-8 flex items-center justify-between border-t border-gray-50 bg-gray-50/30 mt-6 rounded-b-lg">
                    <div className="flex-1 flex justify-between sm:hidden">
                      <button
                        onClick={() => setCurrentPageITR(prev => Math.max(prev - 1, 1))}
                        disabled={currentPageITR === 1}
                        className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                      >
                        Prev
                      </button>
                      <button
                        onClick={() => setCurrentPageITR(prev => Math.min(prev + 1, Math.ceil(totalItrsCount / 10)))}
                        disabled={currentPageITR === Math.ceil(totalItrsCount / 10) || totalItrsCount === 0}
                        className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-black uppercase tracking-widest rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all active:scale-95 shadow-sm"
                      >
                        Next
                      </button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                          Showing <span className="text-indigo-600">{(currentPageITR - 1) * 10 + 1}</span> - <span className="text-indigo-600">{Math.min(currentPageITR * 10, totalItrsCount)}</span> of{' '}
                          <span className="text-gray-900">{totalItrsCount}</span> results
                        </p>
                      </div>
                      <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                        <button
                          onClick={() => setCurrentPageITR(prev => Math.max(prev - 1, 1))}
                          disabled={currentPageITR === 1}
                          className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                        >
                          <i className="fas fa-chevron-left text-xs"></i>
                        </button>

                        {getPaginationRange(currentPageITR, Math.ceil(totalItrsCount / 10)).map((page, index) => (
                          <button
                            key={index}
                            onClick={() => typeof page === 'number' && setCurrentPageITR(page)}
                            className={`relative inline-flex items-center px-4 py-2 rounded-xl text-xs font-black tracking-widest transition-all duration-300 min-w-[42px] justify-center ${currentPageITR === page
                              ? 'z-10 bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-110'
                              : page === '...'
                                ? 'text-gray-400 cursor-default'
                                : 'bg-white border border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 shadow-sm active:scale-90'
                              }`}
                          >
                            {page}
                          </button>
                        ))}

                        <button
                          onClick={() => setCurrentPageITR(prev => Math.min(prev + 1, Math.ceil(totalItrsCount / 10)))}
                          disabled={currentPageITR === Math.ceil(totalItrsCount / 10) || totalItrsCount === 0}
                          className="relative inline-flex items-center px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                        >
                          <i className="fas fa-chevron-right text-xs"></i>
                        </button>
                      </nav>
                    </div>
                  </div>
                </>
              )}
              <PaymentHistoryModal
                isOpen={showHistoryModal}
                onClose={() => {
                  setShowHistoryModal(false);
                  setItrHistoryData(null);
                }}
                historyData={itrHistoryData}
                loading={loadingHistory}
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return renderDashboard();
      case 'agents':
        return renderAgents();
      case 'subadmins':
        return renderSubadmins();
      case 'cas':
        return renderCas();
      case 'customers':
        return renderCustomers();
      case 'payments':
        return renderPayments();
      case 'reports':
        return renderReports();
      case 'messages':
        return renderMessages();
      case 'customer-form-fields':
        return renderCustomerFormFields();
      case 'itr':
        return renderITR();
      case 'wallets':
        return (
          <div className=" mx-auto py-6 sm:px-6 lg:px-4">
            <div className="">
              <AgentWalletList
                initialAgentHistoryId={walletAgentHistoryId}
                onRechargeClick={(wallet) => {
                  setSelectedWalletAgent(wallet);
                  setRechargeModalOpen(true);
                }}
              />
            </div>
          </div>
        );
      case 'ratecard':
        return renderRatecard();
      case 'chat-rooms':
        return (
          <div className="w-full">
            <SubadminChatSystem isNested={true} />
          </div>
        );
      default:
        return renderDashboard();
    }
  };

  return (
    <div className={`min-h-[calc(100vh-4rem)] bg-gray-100 ${isCollapsed ? 'md:ml-20' : 'md:ml-64'} mt-16 transition-all-300`}>
      {fetchError && (
        <div className="mx-auto pt-6 sm:px-6 lg:px-8">
          <div className="bg-red-50 border-l-4 border-red-400 p-4 shadow-sm rounded-r-lg flex items-center justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-exclamation-circle text-red-400 text-xl"></i>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700 font-bold">
                  {fetchError}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setFetchError(null);
                fetchData();
                if (activeSection === 'messages') fetchMessagesData();
              }}
              className="ml-4 bg-red-100 text-red-800 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-200 transition-all active:scale-95 shadow-sm"
            >
              Retry Connection
            </button>
          </div>
        </div>
      )}
      {renderContent()}

      {/* Subadmin Modal */}
      {showSubadminModal && (
        <div className="fixed z-[100] inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-center justify-center min-h-screen pt-4 px-2 md:px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm duration-300 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowSubadminModal(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom border border-white bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white relative">
                <h3 className="text-2xl pt-1 pb-4 sm:p-6 sm:pb-4 leading-6 font-medium text-white bg-[#7A306D] mb-4 text-center md:text-left" id="modal-title">
                  {editingSubadmin ? 'Edit Subadmin' : 'Create New Subadmin'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSubadminModal(false)}
                  className="absolute top-4 right-4 text-white hover:text-gray-200"
                >
                  <IoMdClose size={24} />
                </button>
                <div className="space-y-4 px-4 pt-5 pb-4 sm:p-6 sm:pb-4 max-h-[70vh] overflow-y-auto">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Username *</label>
                    <input
                      type="text"
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                      value={subadminForm.username}
                      onChange={(e) => setSubadminForm({ ...subadminForm, username: e.target.value })}
                      maxLength={15}
                      minLength={3}
                      placeholder="Enter username"
                    />
                  </div>
                  {!editingSubadmin && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Password *</label>
                      <input
                        type="password"
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                        value={subadminForm.password}
                        onChange={(e) => setSubadminForm({ ...subadminForm, password: e.target.value })}
                        maxLength={15}
                        minLength={8}
                        placeholder="Enter password"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Name</label>
                    <input
                      type="text"
                      maxLength={20}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                      value={subadminForm.name || ''}
                      onChange={(e) => setSubadminForm({ ...subadminForm, name: e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 20) })}
                      minLength={3}
                      maxLength={20}
                      placeholder="Enter full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Father's Name</label>
                    <input
                      type="text"
                      maxLength={20}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                      value={subadminForm.father_name || ''}
                      onChange={(e) => setSubadminForm({ ...subadminForm, father_name: e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 20) })}
                      minLength={3}
                      maxLength={20}
                      placeholder="Enter father's name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Mobile No</label>
                    <input
                      type="text"
                      maxLength={10}
                      className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border ${subadminForm.mobile_no && subadminForm.mobile_no.length !== 10 ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                      value={subadminForm.mobile_no || ''}
                      onChange={(e) => setSubadminForm({ ...subadminForm, mobile_no: e.target.value.replace(/\D/g, '') })}
                      minLength={10}
                      maxLength={10}
                      placeholder="Enter 10 digit mobile number"
                    />
                    {subadminForm.mobile_no && subadminForm.mobile_no.length !== 10 && (
                      <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Mobile number must be 10 digits</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Alternate Mobile No</label>
                    <input
                      type="text"
                      maxLength={10}
                      className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border ${subadminForm.alternate_mobile_no && subadminForm.alternate_mobile_no.length !== 10 ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                      value={subadminForm.alternate_mobile_no || ''}
                      onChange={(e) => setSubadminForm({ ...subadminForm, alternate_mobile_no: e.target.value.replace(/\D/g, '') })}
                      minLength={10}
                      maxLength={10}
                      placeholder="Enter alternate mobile number"
                    />
                    {subadminForm.alternate_mobile_no && subadminForm.alternate_mobile_no.length !== 10 && (
                      <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Mobile number must be 10 digits</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Address</label>
                    <textarea
                      maxLength={60}
                      rows={3}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                      value={subadminForm.address || ''}
                      onChange={(e) => setSubadminForm({ ...subadminForm, address: e.target.value.slice(0, 60) })}
                      minLength={3}
                      maxLength={60}
                      placeholder="Enter address (max 60 characters)"
                    />
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse gap-3 rounded-b-xl">
                  <button
                    type="button"
                    onClick={editingSubadmin ? handleUpdateSubadmin : handleCreateSubadmin}
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-[#7A306D] text-base font-medium text-white hover:bg-[#6a295e] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#7A306D] sm:ml-3 sm:w-auto sm:text-sm transition-all active:scale-95"
                  >
                    {editingSubadmin ? 'Update Subadmin' : 'Create Subadmin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSubadminModal(false);
                      setEditingSubadmin(null);
                      setSubadminForm({ username: '', password: '', name: '', father_name: '', mobile_no: '', alternate_mobile_no: '', address: '' });
                    }}
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permissions Modal */}
      {showPermissionsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto  border w-full md:w-[50%] shadow-lg rounded-xl bg-white">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowPermissionsModal(false);
                  setSelectedSubadmin(null);
                  setPermissionsForm([]);
                }}
                className="absolute top-4 right-4 z-10 text-white hover:text-gray-200"
              >
                <IoMdClose size={24} />
              </button>
              <div className="flex justify-between items-center bg-[#7A306D] rounded-xl p-5 mb-4">
                <h3 className="text-lg font-medium text-white">
                  Manage Permissions for {selectedSubadmin?.username}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const fields = ['manage_agents', 'view_reports', 'manage_payments', 'manage_itr', 'manage_chat_room', 'manage_everification_otpcheck'];
                    const allSelected = fields.every(f => permissionsForm.includes(f));
                    if (allSelected) {
                      setPermissionsForm([]);
                    } else {
                      setPermissionsForm(fields);
                    }
                  }}
                  className="text-white hover:text-[#7A306D] hover:bg-white text-sm font-bold border border-white/30 px-3 py-1 rounded transition-colors mr-8 "
                >
                  {['manage_agents', 'view_reports', 'manage_payments', 'manage_itr', 'manage_chat_room', 'manage_everification_otpcheck'].every(f => permissionsForm.includes(f)) ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div className="space-y-4 p-5">
                {['manage_agents', 'view_reports', 'manage_payments', 'manage_itr', 'manage_chat_room', 'manage_everification_otpcheck'].map((permission) => (
                  <div key={permission} className="flex items-center">
                    <input
                      type="checkbox"
                      id={permission}
                      checked={permissionsForm.includes(permission)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setPermissionsForm([...permissionsForm, permission]);
                        } else {
                          setPermissionsForm(permissionsForm.filter(p => p !== permission));
                        }
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={permission} className="ml-2 block text-sm text-gray-900 capitalize">
                      {permission.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex pb-5 px-5 justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowPermissionsModal(false);
                    setSelectedSubadmin(null);
                    setPermissionsForm([]);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdatePermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CA Modal */}
      {showCAModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-50 px-2">
          <div className="relative top-20 mx-auto max-w-xl border w-full md:w-50% shadow-lg rounded-xl bg-white">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowCAModal(false);
                  setEditingCA(null);
                  setCaForm({ name: '', username: '', email: '', mobile_no: '', password: '' });
                }}
                className="absolute top-4 right-4 z-10 text-white hover:text-gray-200"
              >
                <IoMdClose size={24} />
              </button>
              <h3 className="text-lg font-medium p-5 text-white rounded-xl bg-[#7A306D]  mb-4">
                {editingCA ? 'Edit CA' : 'Create CA'}
              </h3>
              <div className="space-y-4 p-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={caForm.name}
                    onChange={(e) => setCaForm({ ...caForm, name: e.target.value.slice(0, 20) })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter name (max 20)"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Username</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={caForm.username}
                    onChange={(e) => setCaForm({ ...caForm, username: e.target.value.slice(0, 15) })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter username (max 15)"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    maxLength={25}
                    value={caForm.email}
                    onChange={(e) => setCaForm({ ...caForm, email: e.target.value.slice(0, 25) })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter email (max 25)"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile No</label>
                  <input
                    type="text"
                    maxLength={10}
                    className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border ${caForm.mobile_no && caForm.mobile_no.length !== 10 ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    value={caForm.mobile_no || ''}
                    onChange={(e) => setCaForm({ ...caForm, mobile_no: e.target.value.replace(/\D/g, '') })}
                    placeholder="Enter 10 digit mobile number"
                  />
                  {caForm.mobile_no && caForm.mobile_no.length !== 10 && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Mobile number must be 10 digits</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  <input
                    type="password"
                    maxLength={15}
                    value={caForm.password}
                    onChange={(e) => setCaForm({ ...caForm, password: e.target.value.slice(0, 15) })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter password (max 15)"
                  />
                </div>
              </div>
              <div className="flex justify-end pb-5 px-5 space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowCAModal(false);
                    setEditingCA(null);
                    setCaForm({ name: '', username: '', email: '', mobile_no: '', password: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={editingCA ? handleUpdateCA : handleCreateCA}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  {editingCA ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Modal */}
      {showCustomerModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
          <div className="relative mx-auto border w-full max-w-5xl shadow-2xl rounded-xl bg-white max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#7A306D] text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-lg">
                  <i className="fas fa-user-tie text-xl text-white"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold">Customer Profile</h3>
                  <p className="text-blue-100 text-xs font-bold uppercase tracking-tight">ID: #{selectedCustomer.id} | Created: {new Date(selectedCustomer.apply_date).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleEditCustomer(selectedCustomer)}
                  className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg flex items-center gap-2 transition-all text-xs font-bold border border-white/20"
                >
                  <i className="fas fa-edit text-xs"></i>
                  Edit
                </button>
                <button
                  onClick={() => {
                    setShowCustomerModal(false);
                    setSelectedCustomer(null);
                  }}
                  className="text-white/80 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-2 rounded-full"
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 bg-gray-50/50">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Personal & Identity */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Personal Information */}
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <i className="fas fa-info-circle text-blue-500"></i>
                      Personal Details
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                      {[
                        { label: 'Full Name', value: selectedCustomer.name, icon: 'fa-user' },
                        { label: "Father's Name", value: selectedCustomer.father_name, icon: 'fa-male' },
                        {
                          label: 'Date of Birth', value: selectedCustomer.dob && !isNaN(new Date(selectedCustomer.dob).getTime())
                            ? new Date(selectedCustomer.dob).toLocaleDateString('en-GB')
                            : (selectedCustomer.dob || ''), icon: 'fa-calendar-alt'
                        },
                        { label: 'Mobile Number', value: selectedCustomer.mobile_no, icon: 'fa-mobile-alt' },
                        { label: 'Email Address', value: selectedCustomer.mail_id, icon: 'fa-envelope' },
                        { label: 'Customer Type', value: selectedCustomer.customer_type, icon: 'fa-tags', tag: true },
                        {
                          label: 'Assigned Agent',
                          value: agents.find(a => a.id === selectedCustomer.agent_id)?.name || `ID: ${selectedCustomer.agent_id}`,
                          icon: 'fa-user-cog',
                          tag: true
                        },
                      ].map((item, idx) => (
                        <div key={idx} className="flex flex-col">
                          <span className="text-xs font-medium text-gray-500 mb-1">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <i className={`fas ${item.icon} text-gray-400 text-xs shrink-0`}></i>
                            <span className={`text-sm font-bold text-gray-800 ${item.tag ? 'bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px]' : ''}`}>
                              {item.value || 'N/A'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Identity & Tax Info */}
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <i className="fas fa-id-card text-indigo-500"></i>
                      Identity & Taxation
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                      {[
                        { label: 'PAN Number', value: selectedCustomer.pan_number, icon: 'fa-id-badge' },
                        { label: 'Aadhaar Number', value: selectedCustomer.adhar_number, icon: 'fa-fingerprint' },
                        { label: 'ITR Password', value: selectedCustomer.itr_password, icon: 'fa-key' },
                        { label: 'Assessment Year', value: selectedCustomer.asst_year_3yr, icon: 'fa-calendar-check' },
                        { label: 'Income Type', value: selectedCustomer.income_type, icon: 'fa-wallet' },
                        { label: 'Income Slab', value: selectedCustomer.income_slab, icon: 'fa-chart-line' },
                      ].map((item, idx) => (
                        <div key={idx} className="flex flex-col">
                          <span className="text-xs font-medium text-gray-500 mb-1">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <i className={`fas ${item.icon} text-gray-400 text-xs shrink-0`}></i>
                            <span className="text-sm font-bold text-gray-800 uppercase tracking-tight">{item.value || 'N/A'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Banking Info */}
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <i className="fas fa-university text-green-500"></i>
                      Banking Information
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      {[
                        { label: 'Bank Name', value: selectedCustomer.bank_name, icon: 'fa-building' },
                        { label: 'Account Number', value: selectedCustomer.account_number, icon: 'fa-hashtag' },
                        { label: 'IFSC Code', value: selectedCustomer.ifsc_code, icon: 'fa-code' },
                      ].map((item, idx) => (
                        <div key={idx} className="flex flex-col">
                          <span className="text-xs font-medium text-gray-500 mb-1">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <i className={`fas ${item.icon} text-gray-400 text-xs shrink-0`}></i>
                            <span className="text-sm font-bold text-gray-800">{item.value || 'N/A'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Files & Attachments */}
                <div className="space-y-6">
                  {/* Filing Summary */}
                  <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-5 rounded-xl text-white shadow-lg">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Filing Summary</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <span className="text-xs text-white/60">Filing Type</span>
                        <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded uppercase">{selectedCustomer.filling_type || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <span className="text-xs text-white/60">File Charge</span>
                        <span className="text-lg font-bold text-green-400">₹{selectedCustomer.file_charge || 0}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-white/60">TDS Amount</span>
                        <span className="text-sm font-bold">₹{selectedCustomer.tds_amount || 0}</span>
                      </div>
                    </div>
                  </div>

                  {/* Attachments Section */}
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <i className="fas fa-paperclip text-purple-500"></i>
                      Attachments
                    </h4>
                    <div className="space-y-3">
                      {[
                        { label: 'ID Photo', field: 'profile_photo' },
                        { label: 'Doc 1', field: 'attachments_1' },
                        { label: 'Doc 2', field: 'attachments_2' },
                        { label: 'Doc 3', field: 'attachments_3' },
                        { label: 'Doc 4', field: 'attachments_4' },
                        { label: 'Doc 5', field: 'attachments_5' },
                      ].map((doc, idx) => {
                        const fileUrl = selectedCustomer[doc.field];
                        if (!fileUrl) return null;

                        const fullUrl = fileUrl.startsWith('http') ? fileUrl : `/api/uploads/${fileUrl}`;
                        const isPDF = fileUrl.toLowerCase().endsWith('.pdf');

                        return (
                          <div key={idx} className="group border rounded-lg p-2 bg-gray-50 hover:bg-white hover:border-blue-200 transition-all">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-bold text-gray-500 uppercase">{doc.label}</span>
                              <a
                                href={fullUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 text-[10px] font-bold flex items-center gap-1"
                              >
                                OPEN <i className="fas fa-external-link-alt text-[8px]"></i>
                              </a>
                            </div>
                            <div className="relative aspect-video w-full border rounded overflow-hidden bg-gray-200">
                              {isPDF ? (
                                <iframe src={fullUrl} className="w-full h-full pointer-events-none" />
                              ) : (
                                <img src={fullUrl} className="w-full h-full object-cover" alt={doc.label} />
                              )}
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                                <i className="fas fa-search-plus text-white text-xl"></i>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {!['profile_photo', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5'].some(f => selectedCustomer[f]) && (
                        <p className="text-xs text-center text-gray-400 py-4 italic">No documents attached</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Comments Section */}
              {selectedCustomer.comment_box && (
                <div className="mt-6 bg-yellow-50 p-5 rounded-xl border border-yellow-100">
                  <h4 className="text-sm font-bold text-yellow-800 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <i className="fas fa-comment-alt"></i>
                    Agent Comments
                  </h4>
                  <p className="text-sm text-yellow-900 bg-white/50 p-3 rounded-lg border border-yellow-200/50 italic leading-relaxed">
                    "{selectedCustomer.comment_box}"
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t flex justify-end shrink-0">
              <button
                onClick={() => {
                  setShowCustomerModal(false);
                  setSelectedCustomer(null);
                }}
                className="px-6 py-2 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all text-sm shadow-sm active:scale-95"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {showEditCustomerModal && editingCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm overflow-y-auto h-full w-full z-[60] flex items-center justify-center p-4">
          <div className="relative mx-auto border w-full max-w-5xl shadow-2xl rounded-xl bg-white max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#7A306D] text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-lg">
                  <i className="fas fa-edit text-xl text-white"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold">Edit Customer Profile</h3>
                  <p className="text-blue-100 text-xs">ID: #{editingCustomer.id}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowEditCustomerModal(false);
                  setEditingCustomer(null);
                }}
                className="text-white/80 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-2 rounded-full"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 bg-gray-50/50">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Personal Information */}
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 space-y-4">
                  <h4 className="text-sm font-bold text-[#7A306D] uppercase tracking-wider mb-2 flex items-center gap-2">
                    <i className="fas fa-user text-blue-500"></i>
                    Personal Details
                  </h4>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={customerEditForm.name || ''}
                      onChange={(e) => {
                        let val = e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 50);
                        setCustomerEditForm({ ...customerEditForm, name: val });
                      }}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Father's Name</label>
                    <input
                      type="text"
                      value={customerEditForm.father_name || ''}
                      onChange={(e) => {
                        let val = e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 50);
                        setCustomerEditForm({ ...customerEditForm, father_name: val });
                      }}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={customerEditForm.dob || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, dob: e.target.value })}
                      max={maxDobDate}
                      min={minDobDate}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Mobile Number</label>
                    <input
                      type="text"
                      value={customerEditForm.mobile_no || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, mobile_no: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Email Address</label>
                    <input
                      type="email"
                      value={customerEditForm.mail_id || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, mail_id: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Full Address</label>
                    <textarea
                      value={customerEditForm.address || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, address: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none h-20 resize-none"
                    />
                  </div>
                </div>

                {/* Identity & Bank */}
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 space-y-4">
                  <h4 className="text-sm font-bold text-[#7A306D] uppercase tracking-wider mb-2 flex items-center gap-2">
                    <i className="fas fa-id-card text-emerald-500"></i>
                    Identity & Banking
                  </h4>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">PAN Number</label>
                    <input
                      type="text"
                      value={customerEditForm.pan_number || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, pan_number: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border rounded-lg text-sm font-mono focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Aadhaar Number</label>
                    <input
                      type="text"
                      value={customerEditForm.adhar_number || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, adhar_number: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={customerEditForm.bank_name || ''}
                      onChange={(e) => {
                        let val = e.target.value.toUpperCase().replace(/[^A-Z\s]/g, '').slice(0, 30);
                        setCustomerEditForm({ ...customerEditForm, bank_name: val });
                      }}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Account Number</label>
                    <input
                      type="text"
                      value={customerEditForm.account_number || ''}
                      onChange={(e) => {
                        let val = e.target.value.replace(/[^0-9]/g, '').slice(0, 25);
                        setCustomerEditForm({ ...customerEditForm, account_number: val });
                      }}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={customerEditForm.ifsc_code || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, ifsc_code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border rounded-lg text-sm font-mono focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-red-500 mb-1">Update Password (Optional)</label>
                    <input
                      type="password"
                      placeholder="Leave blank to keep current"
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, password: e.target.value })}
                      className="w-full px-3 py-2 border border-red-100 rounded-lg text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
                    />
                  </div>
                </div>

                {/* ITR Details */}
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 space-y-4">
                  <h4 className="text-sm font-bold text-[#7A306D] uppercase tracking-wider mb-2 flex items-center gap-2">
                    <i className="fas fa-file-invoice text-purple-500"></i>
                    ITR & Other Details
                  </h4>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">ITR Password</label>
                    <input
                      type="text"
                      value={customerEditForm.itr_password || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, itr_password: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">Customer Type</label>
                      <select
                        value={customerEditForm.customer_type || ''}
                        onChange={(e) => setCustomerEditForm({ ...customerEditForm, customer_type: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                      >
                        <option value="Prime">PRIME</option>
                        <option value="Non-Prime">NON-PRIME</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">Income Slab</label>
                      <select
                        value={customerEditForm.income_slab || ''}
                        onChange={(e) => setCustomerEditForm({ ...customerEditForm, income_slab: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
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
                      <label className="block text-xs font-semibold text-gray-500 mb-1">TDS Amount</label>
                      <input
                        type="text"
                        value={customerEditForm.tds_amount || ''}
                        onChange={(e) => {
                          let val = e.target.value.replace(/\D/g, '');
                          if (val !== '' && parseInt(val, 10) > 1000) val = '1000';
                          setCustomerEditForm({ ...customerEditForm, tds_amount: val });
                        }}
                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Agent Comments</label>
                    <textarea
                      value={customerEditForm.comment_box || ''}
                      onChange={(e) => setCustomerEditForm({ ...customerEditForm, comment_box: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[#7A306D]/20 outline-none h-24 resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Document/File Uploads */}
              <div className="mt-6 bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                <h4 className="text-sm font-bold text-[#7A306D] uppercase tracking-wider mb-4 flex items-center gap-2">
                  <i className="fas fa-file-upload text-orange-500"></i>
                  Attachments
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { label: 'Profile Photo', key: 'profile_photo' },
                    { label: 'Attachment 1', key: 'attachments_1' },
                    { label: 'Attachment 2', key: 'attachments_2' },
                    { label: 'Attachment 3', key: 'attachments_3' },
                    { label: 'Attachment 4', key: 'attachments_4' },
                    { label: 'Attachment 5', key: 'attachments_5' },
                  ].map((field) => (
                    <div key={field.key} className="p-3 border rounded-lg bg-gray-50/50 hover:bg-gray-50 transition-colors">
                      <label className="block text-xs font-bold text-gray-600 mb-2">{field.label}</label>
                      <input
                        type="file"
                        onChange={(e) => setCustomerEditForm({ ...customerEditForm, [field.key]: e.target.files[0] })}
                        className="text-xs w-full file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#7A306D]/10 file:text-[#7A306D] hover:file:bg-[#7A306D]/20"
                      />
                      {editingCustomer[field.key] && typeof editingCustomer[field.key] === 'string' && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-[10px] text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <i className="fas fa-check-circle"></i> Existing File
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3 shrink-0">
              <button
                onClick={() => {
                  setShowEditCustomerModal(false);
                  setEditingCustomer(null);
                }}
                className="px-6 py-2 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all text-sm shadow-sm active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateCustomer}
                disabled={loading}
                className="px-8 py-2 bg-[#7A306D] text-white font-bold rounded-xl hover:bg-[#5a2350] transition-all text-sm shadow-lg active:scale-95 disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    Updating...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save"></i>
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedPayment && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden transform transition-all duration-300 scale-100 border border-gray-100 flex flex-col">
            {/* Header */}
            <div className="bg-[#7A306D] px-6 py-6 text-white shrink-0">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="bg-white/20 p-3 rounded-xl backdrop-blur-md">
                    <i className="fas fa-receipt text-2xl"></i>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">Transaction Details</h3>
                    <p className="text-blue-100 text-sm opacity-90">ID: #{selectedPayment.id} | {new Date(selectedPayment.created_at).toLocaleDateString('en-GB')}<br />
                      {new Date(selectedPayment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedPayment(null);
                  }}
                  className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-colors"
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Payment Overview */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fas fa-info-circle text-indigo-500"></i>
                    Payment Status
                  </h4>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Amount</span>
                      <span className="text-xl font-black text-gray-900">₹{selectedPayment.amount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Method</span>
                      <span className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-bold text-gray-700 uppercase">{selectedPayment.payment_method}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Status</span>
                      <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${selectedPayment.paid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {selectedPayment.paid ? 'Confirmed' : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 text-[#7A306D]">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fas fa-user text-[#7A306D]"></i>
                    Customer Details
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Customer Name</span>
                      <p className="text-sm font-bold text-gray-800">{selectedPayment.customer_name || 'N/A'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">PAN</span>
                        <p className="text-xs font-bold text-gray-700 font-mono">{selectedPayment.customer_pan || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Mobile</span>
                        <p className="text-xs font-bold text-gray-700">{selectedPayment.customer_mobile || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Agent Info */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 col-span-1 md:col-span-2">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fas fa-user-tie text-blue-500"></i>
                    Agent Information
                  </h4>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 font-bold">
                      {selectedPayment.agent_name?.charAt(0) || 'A'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800">{selectedPayment.agent_name || 'N/A'}</p>
                      <p className="text-[10px] text-gray-500">Agent ID: #{selectedPayment.agent_id}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t flex justify-end shrink-0">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setSelectedPayment(null);
                }}
                className="px-8 py-2 bg-white border-2 border-gray-200 text-gray-600 font-bold rounded-xl hover:bg-gray-100 transition-all text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Send New Message</h3>
                <button
                  onClick={() => setShowMessageModal(false)}
                  className="text-gray-400 hover:text-gray-500 transition-colors"
                >
                  <IoMdClose size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Recipient Type</label>
                  <select
                    value={messageForm.recipientType}
                    onChange={(e) => setMessageForm({ ...messageForm, recipientType: e.target.value, recipientId: '' })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">Select Type</option>
                    <option value="subadmin">Subadmin</option>
                    <option value="agent">Agent</option>
                    <option value="ca">CA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Recipient</label>
                  <select
                    value={messageForm.recipientId}
                    onChange={(e) => setMessageForm({ ...messageForm, recipientId: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    disabled={!messageForm.recipientType}
                  >
                    <option value="">Select Recipient</option>
                    {messageForm.recipientType === 'subadmin' && recipients.subadmins?.map((subadmin) => (
                      <option key={subadmin.id} value={subadmin.id}>{subadmin.username}</option>
                    ))}
                    {messageForm.recipientType === 'agent' && recipients.agents?.map((agent) => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                    {messageForm.recipientType === 'ca' && recipients.cas?.map((ca) => (
                      <option key={ca.id} value={ca.id}>{ca.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Message</label>
                  <textarea
                    value={messageForm.message}
                    onChange={(e) => setMessageForm({ ...messageForm, message: e.target.value })}
                    rows={4}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter your message"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowMessageModal(false);
                    setMessageForm({ recipientType: '', recipientId: '', message: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendMessage}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Send Message
                </button>
              </div>
            </div>
          </div>
        </div>
      )}



      {/* Agent View Modal */}
      {showAgentViewModal && selectedAgent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 bg-opacity-50 overflow-y-auto px-2 h-full w-full z-50">
          <div className="relative top-10 md:top-10  mx-auto border w-full max-w-2xl shadow-lg rounded-xl bg-white">
            <div className='rounded-t-xl bg-[#7A306D] text-white flex justify-between'>
              <h3 className="text-2xl font-medium p-5 mb-1 ">Agent Details & Permissions</h3>
              <button
                onClick={() => {
                  setShowAgentViewModal(false);
                  setSelectedAgent(null);
                }}
                className="p-2 my-4 mr-2 hover:bg-gray-100 hover:text-gray-500 bg-white/20 rounded-full transition-colors"
              >
                <IoMdClose className='h-6 w-6 text-gray-100 hover:text-gray-500' />
              </button></div>
            <div className="mt-3 p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.mobile_no}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Alternate Mobile</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.alternate_mobile_no}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.mail_id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Wallet Balance</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">₹{selectedAgent.wbalance}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Register Date</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedAgent.register_date ? new Date(selectedAgent.register_date).toLocaleDateString('en-GB') : 'N/A'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
                  {selectedAgent.profile_photo ? (
                    <img
                      src={selectedAgent.profile_photo}
                      alt="Profile"
                      className="w-24 h-24 object-cover rounded border mt-2"
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-500">No profile photo</p>
                  )}
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg bg-gray-50/50">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Agent Status</label>
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${selectedAgent.isagent === 'verified' ? 'text-green-600' : 'text-red-500'}`}>
                      {selectedAgent.isagent}
                    </span>
                  </div>
                  <button
                    onClick={() => handleToggleVerification(selectedAgent.id)}
                    className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-200 ease-in-out ${selectedAgent.isagent === 'verified' ? 'bg-green-500' : 'bg-red-400'}`}
                  >
                    <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${selectedAgent.isagent === 'verified' ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Per File Charge</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">₹{selectedAgent.file_charge}</p>
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    value={newFileCharge}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '') {
                        setNewFileCharge(val);
                      } else if (parseFloat(val) >= 0) {
                        setNewFileCharge(parseFloat(val) > 5000 ? '5000' : val);
                      }
                    }}
                    className="mt-2 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter new file charge"
                  />
                  <button
                    onClick={handleUpdateFileCharge}
                    className="mt-2 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                  >
                    Update File Charge
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg bg-gray-50/50">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Document Download</label>
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${selectedAgent.isdownload === 'verified' ? 'text-green-600' : 'text-red-500'}`}>
                      {selectedAgent.isdownload === 'verified' ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <button
                    onClick={() => handleToggleDownloadStatus(selectedAgent.id)}
                    className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-200 ease-in-out ${selectedAgent.isdownload === 'verified' ? 'bg-green-500' : 'bg-red-400'}`}
                  >
                    <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${selectedAgent.isdownload === 'verified' ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg bg-gray-50/50">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Customer Type Permission</label>
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${selectedAgent.customer_type === 1 ? 'text-green-600' : 'text-red-500'}`}>
                      {selectedAgent.customer_type === 1 ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <button
                    onClick={() => handleToggleCustomerTypePermission(selectedAgent.id)}
                    className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-200 ease-in-out ${selectedAgent.customer_type === 1 ? 'bg-green-500' : 'bg-red-400'}`}
                  >
                    <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${selectedAgent.customer_type === 1 ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2 mt-6">
                <button
                  onClick={() => {
                    setShowAgentTransactionModal(true);
                    fetchAgentTransactions(selectedAgent.id, 1);
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <CiWallet className="text-xl" />
                  Wallets History
                </button>
                <button
                  onClick={() => handleManageAgentPermissions(selectedAgent)}
                  className="px-4 py-2 bg-green-50 text-green-600 border-green-600 border rounded-md hover:bg-green-600 hover:text-white font-bold transition-all active:scale-95 flex items-center gap-2"
                >
                  <i className="fas fa-key"></i>
                  Permissions
                </button>
                <button
                  onClick={() => {
                    setSelectedWalletAgent(selectedAgent);
                    setRechargeModalOpen(true);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center gap-2"
                >
                  <i className="fas fa-plus-circle"></i>
                  Recharge
                </button>
                <button
                  onClick={async () => {
                    try {
                      setLoading(true);
                      const response = await getITRs({ agent_id: selectedAgent.id, limit: 0 });
                      setAgentHistoryItrs(response.itrs || []);
                      setCurrentPageAgentHistory(1);
                      setAgentHistorySearchQuery('');
                      setAgentHistoryStatusFilter('');
                      setShowAgentHistoryModal(true);
                    } catch (error) {
                      console.error("Error fetching agent ITR history:", error);
                      Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: 'Failed to fetch agent history',
                        confirmButtonColor: '#3085d6'
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors flex items-center gap-2"
                >
                  <i className="fas fa-history"></i>
                  History
                </button>
                <button
                  onClick={() => handleEditAgent(selectedAgent)}
                  className="text-white bg-[#7A306D] rounded-md py-2 px-5 hover:bg-purple-800"
                >
                  Edit
                </button>
                {/* <button
                  onClick={() => handleAgentViewPassword(selectedAgent)}
                  className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors flex items-center gap-2"
                >
                  <i className="fas fa-eye"></i>
                  View Password
                </button> */}
                <button
                  onClick={() => {
                    setSelectedAgent(selectedAgent);
                    setShowAgentChangePasswordModal(true);
                  }}
                  className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors flex items-center gap-2"
                >
                  <i className="fas fa-key"></i>
                  Change Password
                </button>
                <button
                  onClick={() => {
                    setShowAgentViewModal(false);
                    setSelectedAgent(null);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Due History Modal */}
      {showDueHistoryModal && dueHistoryAgent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 bg-opacity-50 overflow-y-auto px-2 h-full w-full z-50 flex items-center justify-center">
          <div className="relative mx-auto border w-full max-w-2xl shadow-lg rounded-xl bg-white animate-in zoom-in-95 duration-200">
            <div className='rounded-t-xl bg-[#7A306D] text-white flex justify-between items-center px-5 py-4'>
              <div>
                <h3 className="text-xl font-medium">Due Payment History</h3>
                <p className="text-xs opacity-80 mt-1">Agent: {dueHistoryAgent.name} (ID: {dueHistoryAgent.id})</p>
              </div>
              <button
                onClick={() => {
                  setShowDueHistoryModal(false);
                  setDueHistoryAgent(null);
                  setDueHistoryList([]);
                }}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <IoMdClose className='h-6 w-6 text-white' />
              </button>
            </div>
            
            <div className="p-6">
              {/* Current Due Balance Display */}
              <div className="flex justify-between items-center bg-red-50 p-4 rounded-xl mb-6 border border-red-100">
                <div>
                  <span className="text-xs font-bold text-red-500 uppercase tracking-widest block mb-1">Total Due Amount</span>
                  <span className="text-2xl font-black text-red-600">₹{dueHistoryAgent.due_amount || 0}</span>
                </div>
                
                {/* Update Due Form Inside Modal */}
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Enter payment amount"
                    value={dueAmountInputModal}
                    onChange={(e) => setDueAmountInputModal(e.target.value)}
                    className="w-40 px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-400 font-semibold"
                  />
                  <button
                    onClick={handleUpdateDueInModal}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl font-bold transition-all active:scale-95 text-xs shadow-sm hover:shadow-red-500/20"
                  >
                    Receive Payment
                  </button>
                </div>
              </div>

              {/* Due History Table/Log */}
              <div className="border border-gray-100 rounded-xl overflow-hidden shadow-inner bg-gray-50/50">
                <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
                  {loadingDueHistory ? (
                    <div className="flex flex-col items-center justify-center py-10 gap-2">
                      <div className="w-8 h-8 border-4 border-red-100 border-t-red-500 rounded-full animate-spin"></div>
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading history...</span>
                    </div>
                  ) : dueHistoryList.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <i className="fas fa-history text-3xl mb-3 text-gray-300"></i>
                      <p className="text-sm font-medium">No due records found for this agent</p>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-sm">
                      <thead className="sticky top-0 bg-gray-100 border-b border-gray-200">
                        <tr className="text-xs font-bold text-gray-500 uppercase">
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Received Amount</th>
                          <th className="px-4 py-3">Due Before</th>
                          <th className="px-4 py-3">Due After</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs font-medium text-gray-600">
                        {dueHistoryList.map((log) => (
                          <tr key={log.id} className="hover:bg-white transition-colors">
                            <td className="px-4 py-3">
                              {new Date(log.created_at).toLocaleDateString('en-GB')}
                              <span className="text-[10px] text-gray-400 block mt-0.5">
                                {new Date(log.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-bold text-green-600">₹{log.amount}</td>
                            <td className="px-4 py-3">₹{log.due_before}</td>
                            <td className="px-4 py-3 font-bold text-gray-700">₹{log.due_after}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Agent Modal */}
      {showAgentModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 bg-opacity-50 overflow-y-auto px-2 h-full w-full z-50">
          <div className="relative top-10 md:top-10 mx-auto  border w-full md:w-[50%] shadow-lg rounded-xl bg-white">
            <div className="flex justify-between items-center p-5 rounded-xl text-white bg-[#7A306D]">
              <h3 className="text-2xl flex items-center font-medium">
                Edit Agent
              </h3>
              <button
                onClick={() => {
                  setShowAgentModal(false);
                  setEditingAgent(null);
                  setAgentForm({ name: '', mobile_no: '', mail_id: '' });
                }}
                className="p-2 hover:bg-gray-100 hover:text-gray-500 bg-white/20 rounded-full transition-colors"
              >
                <IoMdClose className='h-6 w-6 text-gray-100 hover:text-gray-500' />
              </button></div>
            <div className="mt-3 p-5">
              <div className="space-y-0 grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={agentForm.name}
                    onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 20) })}
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${!agentForm.name?.trim() ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    placeholder="Enter name"
                  />
                  {!agentForm.name?.trim() && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Name is required</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Father's Name</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={agentForm.father_name}
                    onChange={(e) => setAgentForm({ ...agentForm, father_name: e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 20) })}
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${!agentForm.father_name?.trim() ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    placeholder="Enter father's name"
                  />
                  {!agentForm.father_name?.trim() && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Father's Name is required</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Mobile</label>
                  <input
                    type="text"
                    value={agentForm.mobile_no}
                    maxLength={10}
                    onChange={(e) => setAgentForm({ ...agentForm, mobile_no: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${agentForm.mobile_no && agentForm.mobile_no.length !== 10 ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    placeholder="Enter mobile"
                  />
                  {agentForm.mobile_no && agentForm.mobile_no.length !== 10 && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Must be 10 digits</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Alternate Mobile</label>
                  <input
                    type="text"
                    value={agentForm.alternate_mobile_no}
                    maxLength={10}
                    onChange={(e) => setAgentForm({ ...agentForm, alternate_mobile_no: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${agentForm.alternate_mobile_no && agentForm.alternate_mobile_no.length !== 10 ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    placeholder="Enter alternate mobile"
                  />
                  {agentForm.alternate_mobile_no && agentForm.alternate_mobile_no.length !== 10 && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Must be 10 digits</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    maxLength={20}
                    value={agentForm.mail_id}
                    onChange={(e) => setAgentForm({ ...agentForm, mail_id: e.target.value.replace(/\s/g, '').slice(0, 20) })}
                    className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${agentForm.mail_id && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(agentForm.mail_id) ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`}
                    placeholder="Enter email"
                  />
                  {agentForm.mail_id && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(agentForm.mail_id) && (
                    <p className="mt-1 text-[10px] text-red-500 italic font-medium uppercase tracking-widest">Invalid email format</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={agentForm.address}
                    onChange={(e) => setAgentForm({ ...agentForm, address: e.target.value.slice(0, 60) })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter address"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Wallet Actions</label>
                  <div className="mt-1 flex gap-2">
                    <div className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-600 truncate">
                      Current: ₹{agentForm.wbalance}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedWalletAgent(selectedAgent);
                        setRechargeModalOpen(true);
                      }}
                      className="px-4 py-2 bg-purple-100 text-purple-700 rounded-md hover:bg-purple-200 font-bold text-xs transition-colors flex items-center gap-2"
                    >
                      <i className="fas fa-wallet"></i>
                      Wallet
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAgentFileChange}
                    className="mt-1 block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  {agentForm.profile_photo && (
                    <div className="mt-2 mb-2 relative group w-24">
                      <img
                        src={typeof agentForm.profile_photo === 'string' ? agentForm.profile_photo : URL.createObjectURL(agentForm.profile_photo)}
                        alt="Profile"
                        className="w-24 h-24 object-cover rounded-xl border-2 border-indigo-100 shadow-sm transition-transform group-hover:scale-105"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                      <button
                        type="button"
                        onClick={() => setAgentForm({ ...agentForm, profile_photo: '' })}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] shadow-md hover:bg-red-600 transition-colors"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowAgentModal(false);
                    setEditingAgent(null);
                    setAgentForm({ name: '', mobile_no: '', mail_id: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateAgent}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Subadmin Modal */}
      {showDuplicateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full md:w-[50%] shadow-lg rounded-md bg-white">
            <button
              onClick={() => {
                setShowDuplicateModal(false);
                setSelectedSubadmin(null);
                setDuplicateForm({ username: '', password: '' });
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <IoMdClose size={24} />
            </button>
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Duplicate Subadmin: {selectedSubadmin?.username}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">New Username</label>
                  <input
                    type="text"
                    value={duplicateForm.username}
                    onChange={(e) => setDuplicateForm({ ...duplicateForm, username: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter new username"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">New Password</label>
                  <input
                    type="password"
                    value={duplicateForm.password}
                    onChange={(e) => setDuplicateForm({ ...duplicateForm, password: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter new password"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowDuplicateModal(false);
                    setSelectedSubadmin(null);
                    setDuplicateForm({ username: '', password: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDuplicateSubadmin}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Duplicate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showChangePasswordModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full md:w-[50%] shadow-lg rounded-md bg-white">
            <button
              onClick={() => {
                setShowChangePasswordModal(false);
                setSelectedSubadmin(null);
                setChangePasswordForm({ password: '' });
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <IoMdClose size={24} />
            </button>
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Change Password for {selectedSubadmin?.username}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">New Password</label>
                  <input
                    type="password"
                    value={changePasswordForm.password}
                    onChange={(e) => setChangePasswordForm({ password: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter new password"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowChangePasswordModal(false);
                    setSelectedSubadmin(null);
                    setChangePasswordForm({ password: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChangePassword}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
                >
                  Change Password
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Password Modal */}
      {showViewPasswordModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full md:w-[50%] shadow-lg rounded-md bg-white">
            <button
              onClick={() => {
                setShowViewPasswordModal(false);
                setViewPasswordData({ username: '', password: '' });
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <IoMdClose size={24} />
            </button>
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Password for {viewPasswordData.username}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Username</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{viewPasswordData.username}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{viewPasswordData.password}</p>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowViewPasswordModal(false);
                    setViewPasswordData({ username: '', password: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Allot Modal */}
      {showCustomerAllotModal && selectedSubadminForAllot && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <button
              onClick={() => {
                setShowCustomerAllotModal(false);
                setSelectedSubadminForAllot(null);
                setSelectedCustomers([]);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <IoMdClose size={24} />
            </button>
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Customer Allot for {selectedSubadminForAllot.username}
              </h3>
              <div className="space-y-4">
                {customers.length === 0 ? (
                  <p className="text-sm text-gray-600">No customers available for allotment.</p>
                ) : (
                  <div className="max-h-96 overflow-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Select</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Father's Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DOB</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PAN</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aadhaar</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account Number</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bank Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IFSC</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">TDS Amount</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ITR Password</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assessment Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Income Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Filing Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last AY Income</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agent ID</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {customers.map((customer) => (
                          <tr key={customer.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {customer.assignedSubadminId ? (
                                <input
                                  type="checkbox"
                                  checked={true}
                                  onChange={async (e) => {
                                    if (!e.target.checked) {
                                      try {
                                        await removeCustomerAllotment(customer.assignedSubadminId, customer.id);
                                        // Refresh customers list
                                        const customersData = await getCustomers();
                                        setCustomers(customersData);
                                        setSelectedCustomers(selectedCustomers.filter(id => id !== customer.id));
                                      } catch (error) {
                                        console.error('Error removing customer allotment:', error);
                                        alert('Failed to remove customer allotment');
                                      }
                                    }
                                  }}
                                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-green-300 rounded"
                                />
                              ) : (
                                <input
                                  type="checkbox"
                                  checked={selectedCustomers.includes(customer.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedCustomers([...selectedCustomers, customer.id]);
                                    } else {
                                      setSelectedCustomers(selectedCustomers.filter(id => id !== customer.id));
                                    }
                                  }}
                                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                />
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.father_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.dob && !isNaN(new Date(customer.dob).getTime()) ? new Date(customer.dob).toLocaleDateString('en-GB') : (customer.dob || 'N/A')}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mobile_no}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mail_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.pan_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.adhar_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.account_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.bank_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.ifsc_code}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.tds_amount}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.itr_password}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.asst_year_3yr}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.income_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.filling_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.last_ay_income}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.customer_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.agent_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${customer.assignedSubadminId ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                }`}>
                                {customer.assignedSubadminId ? 'Assigned' : 'Unassigned'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                {selectedCustomers.length > 0 && (
                  <button
                    onClick={async () => {
                      try {
                        await allotCustomersToSubadmin(selectedSubadminForAllot.id, selectedCustomers);
                        setShowCustomerAllotModal(false);
                        setSelectedSubadminForAllot(null);
                        setSelectedCustomers([]);
                        alert('Customers allotted successfully');
                      } catch (error) {
                        console.error('Error allotting customers:', error);
                        alert('Failed to allot customers');
                      }
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Send ({selectedCustomers.length})
                  </button>
                )}
                <button
                  onClick={() => {
                    setShowCustomerAllotModal(false);
                    setSelectedSubadminForAllot(null);
                    setSelectedCustomers([]);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CA Permissions Modal */}
      {showCAPermissionsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto border w-full md:w-[20%] shadow-lg rounded-xl bg-white">
            <div className="relative">
              <button
                onClick={() => {
                  setShowCAPermissionsModal(false);
                  setSelectedCA(null);
                  setCaPermissionsForm([]);
                }}
                className="absolute top-4 right-4 text-white hover:text-gray-200 z-10"
              >
                <IoMdClose size={24} />
              </button>
              <div className="flex justify-between items-center bg-[#7A306D] rounded-xl p-5 mb-4">
                <h3 className="text-lg font-medium text-white">
                  Manage Permissions for {selectedCA?.name}
                </h3>
                <button
                  onClick={() => {
                    const fields = ['manage_itr', 'manage_reports'];
                    const allSelected = fields.every(f => caPermissionsForm.includes(f));
                    if (allSelected) {
                      setCaPermissionsForm([]);
                    } else {
                      setCaPermissionsForm(fields);
                    }
                  }}
                  className="text-white hover:text-gray-200 text-sm font-bold border border-white/30 px-3 py-1 rounded transition-colors"
                >
                  {['manage_itr', 'manage_reports'].every(f => caPermissionsForm.includes(f)) ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div className="space-y-4 p-5">
                {['manage_itr', 'manage_reports'].map((permission) => (
                  <div key={permission} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`ca-${permission}`}
                      checked={caPermissionsForm.includes(permission)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setCaPermissionsForm([...caPermissionsForm, permission]);
                        } else {
                          setCaPermissionsForm(caPermissionsForm.filter(p => p !== permission));
                        }
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`ca-${permission}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {permission.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 mt-6 p-5">
                <button
                  onClick={() => {
                    setShowCAPermissionsModal(false);
                    setSelectedCA(null);
                    setCaPermissionsForm([]);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateCAPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CA Customer Allot Modal */}
      {showCACustomerAllotModal && selectedCAForAllot && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <button
              onClick={() => {
                setShowCACustomerAllotModal(false);
                setSelectedCAForAllot(null);
                setSelectedCustomersForCA([]);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <IoMdClose size={24} />
            </button>
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Customer Allot for {selectedCAForAllot.name}
              </h3>
              <div className="space-y-4">
                {customers.length === 0 ? (
                  <p className="text-sm text-gray-600">No customers available for allotment.</p>
                ) : (
                  <div className="max-h-96 overflow-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Select</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Father's Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DOB</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PAN</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aadhaar</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account Number</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bank Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IFSC</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">TDS Amount</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ITR Password</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assessment Year</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Income Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Filing Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last AY Income</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agent ID</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {customers.map((customer) => (
                          <tr key={customer.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {customer.assignedCAId ? (
                                <input
                                  type="checkbox"
                                  checked={true}
                                  onChange={async (e) => {
                                    if (!e.target.checked) {
                                      try {
                                        await removeCustomerAllotment(customer.assignedCAId, customer.id);
                                        // Refresh customers list
                                        const customersData = await getCustomers();
                                        setCustomers(customersData);
                                        setSelectedCustomersForCA(selectedCustomersForCA.filter(id => id !== customer.id));
                                      } catch (error) {
                                        console.error('Error removing customer allotment:', error);
                                        alert('Failed to remove customer allotment');
                                      }
                                    }
                                  }}
                                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-green-300 rounded"
                                />
                              ) : (
                                <input
                                  type="checkbox"
                                  checked={selectedCustomersForCA.includes(customer.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedCustomersForCA([...selectedCustomersForCA, customer.id]);
                                    } else {
                                      setSelectedCustomersForCA(selectedCustomersForCA.filter(id => id !== customer.id));
                                    }
                                  }}
                                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                />
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.father_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.dob && !isNaN(new Date(customer.dob).getTime()) ? new Date(customer.dob).toLocaleDateString('en-GB') : (customer.dob || 'N/A')}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mobile_no}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.mail_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.pan_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.adhar_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.account_number}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.bank_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.ifsc_code}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.tds_amount}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.itr_password}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.asst_year_3yr}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.income_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.filling_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.last_ay_income}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.customer_type}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.agent_id}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${customer.assignedCAId ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                }`}>
                                {customer.assignedCAId ? 'Assigned' : 'Unassigned'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                {selectedCustomersForCA.length > 0 && (
                  <button
                    onClick={async () => {
                      try {
                        await allotCustomersToCA(selectedCAForAllot.id, selectedCustomersForCA);
                        setShowCACustomerAllotModal(false);
                        setSelectedCAForAllot(null);
                        setSelectedCustomersForCA([]);
                        alert('Customers allotted successfully');
                      } catch (error) {
                        console.error('Error allotting customers:', error);
                        alert('Failed to allot customers');
                      }
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Send ({selectedCustomersForCA.length})
                  </button>
                )}
                <button
                  onClick={() => {
                    setShowCACustomerAllotModal(false);
                    setSelectedCAForAllot(null);
                    setSelectedCustomersForCA([]);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Agent Permissions Modal */}
      {showAgentPermissionsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 bg-opacity-50 overflow-y-auto h-full w-full z-50 px-2">
          <div className="relative top-20 mx-auto  border w-full md:w-[50%] shadow-lg rounded-xl bg-white">
            <button
              onClick={() => {
                setShowAgentPermissionsModal(false);
                setSelectedAgentForPermissions(null);
                setAgentPermissionsForm([]);
              }}
              className="absolute top-4 right-4 text-white hover:text-gray-200 z-10"
            >
              <IoMdClose size={24} />
            </button>
            <div className="flex justify-between items-center bg-[#7A306D] rounded-xl p-5 mb-4">
              <h3 className="text-lg font-medium text-white">
                Manage Permissions for {selectedAgentForPermissions?.name}
              </h3>
              <button
                onClick={() => {
                  const fields = ['manage_wallet', 'manage_customer', 'manage_add_new_itr', 'manage_itr_history'];
                  const allSelected = fields.every(f => agentPermissionsForm.includes(f));
                  if (allSelected) {
                    setAgentPermissionsForm([]);
                  } else {
                    setAgentPermissionsForm(fields);
                  }
                }}
                className="text-white hover:text-gray-200 text-sm font-bold border border-white/30 px-3 py-1 rounded transition-colors"
              >
                {['manage_wallet', 'manage_customer', 'manage_add_new_itr', 'manage_itr_history'].every(f => agentPermissionsForm.includes(f)) ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="mt-3 p-5">
              <div className="space-y-4">
                {['manage_wallet', 'manage_customer', 'manage_add_new_itr', 'manage_itr_history'].map((permission) => (
                  <div key={permission} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`agent-${permission}`}
                      checked={agentPermissionsForm.includes(permission)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setAgentPermissionsForm([...agentPermissionsForm, permission]);
                        } else {
                          setAgentPermissionsForm(agentPermissionsForm.filter(p => p !== permission));
                        }
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`agent-${permission}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {permission.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowAgentPermissionsModal(false);
                    setSelectedAgentForPermissions(null);
                    setAgentPermissionsForm([]);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateAgentPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subadmin Agent Permissions Modal */}
      {showSubadminAgentPermissionsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto border w-full md:w-[50%] shadow-lg rounded-xl bg-white">
            <div className="relative">
              <button
                onClick={() => {
                  setShowSubadminAgentPermissionsModal(false);
                  setSelectedSubadmin(null);
                  setSubadminAgentPermissionsForm({});
                }}
                className="absolute top-4 right-4 text-white hover:text-gray-200 z-10"
              >
                <IoMdClose size={24} />
              </button>
              <div className="flex justify-between items-center bg-[#7A306D] rounded-t-xl p-5 mb-4">
                <h3 className="text-lg font-medium text-white">
                  Manage Agent Permissions for {selectedSubadmin?.username}
                </h3>
                <button
                  onClick={() => {
                    const fields = ['name', 'father_name', 'mobile_no', 'mail_id', 'address', 'profile_photo', 'alternate_mobile_no', 'password', 'wbalance'];
                    const allSelected = fields.every(f => subadminAgentPermissionsForm[f] === 1);
                    const newValue = allSelected ? 0 : 1;
                    const newPermissions = { ...subadminAgentPermissionsForm };
                    fields.forEach(f => newPermissions[f] = newValue);
                    setSubadminAgentPermissionsForm(newPermissions);
                  }}
                  className="text-white hover:bg-white hover:text-[#7A306D] text-sm font-bold border border-white/30 px-3 py-1 rounded transition-colors mr-8"
                >
                  {['name', 'father_name', 'mobile_no', 'mail_id', 'address', 'profile_photo', 'alternate_mobile_no', 'password', 'wbalance'].every(f => subadminAgentPermissionsForm[f] === 1) ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div className="space-y-4 p-5">
                {['name', 'father_name', 'mobile_no', 'mail_id', 'address', 'profile_photo', 'alternate_mobile_no', 'password', 'wbalance'].map((field) => (
                  <div key={field} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`subadmin-agent-${field}`}
                      checked={subadminAgentPermissionsForm[field] === 1}
                      onChange={(e) => {
                        setSubadminAgentPermissionsForm({
                          ...subadminAgentPermissionsForm,
                          [field]: e.target.checked ? 1 : 0
                        });
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`subadmin-agent-${field}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {field.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end pb-5 px-5 space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowSubadminAgentPermissionsModal(false);
                    setSelectedSubadmin(null);
                    setSubadminAgentPermissionsForm({});
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubadminAgentPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subadmin Customer Permissions Modal */}
      {showSubadminCustomerPermissionsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto border w-full max-w-4xl shadow-lg rounded-xl bg-white max-h-screen overflow-y-auto">
            <div className="relative">
              <button
                onClick={() => {
                  setShowSubadminCustomerPermissionsModal(false);
                  setSelectedSubadmin(null);
                  setSubadminCustomerPermissionsForm({});
                }}
                className="absolute top-4 right-4 text-white hover:text-gray-200 z-10"
              >
                <IoMdClose size={24} />
              </button>
              <div className="flex justify-between items-center bg-[#7A306D] p-5 mb-4">
                <h3 className="text-lg font-medium text-white">
                  Manage Customer Permissions for {selectedSubadmin?.username}
                </h3>
                <button
                  onClick={() => {
                    const fields = ['name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'income_type', 'mobile_no', 'mail_id', 'filling_type', 'last_ay_income', 'user_id', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'file_charge', 'income_slab', 'comment_box', 'customer_type'];
                    const allSelected = fields.every(f => subadminCustomerPermissionsForm[f] === 1);
                    const newValue = allSelected ? 0 : 1;
                    const newPermissions = { ...subadminCustomerPermissionsForm };
                    fields.forEach(f => newPermissions[f] = newValue);
                    setSubadminCustomerPermissionsForm(newPermissions);
                  }}
                  className="text-white hover:text-[#7A306D] hover:bg-white text-sm font-bold border border-white/30 px-3 py-1 rounded transition-colors mr-10"
                >
                  {['name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'income_type', 'mobile_no', 'mail_id', 'filling_type', 'last_ay_income', 'user_id', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'file_charge', 'income_slab', 'comment_box', 'customer_type'].every(f => subadminCustomerPermissionsForm[f] === 1) ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
                {[
                  'name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'income_type', 'mobile_no', 'mail_id', 'filling_type', 'last_ay_income', 'user_id', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'file_charge', 'income_slab', 'comment_box', 'customer_type'
                ].map((field) => (
                  <div key={field} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`subadmin-customer-${field}`}
                      checked={subadminCustomerPermissionsForm[field] === 1}
                      onChange={(e) => {
                        setSubadminCustomerPermissionsForm({
                          ...subadminCustomerPermissionsForm,
                          [field]: e.target.checked ? 1 : 0
                        });
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`subadmin-customer-${field}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {field.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end space-x-3 pb-5 px-5 mt-6">
                <button
                  onClick={() => {
                    setShowSubadminCustomerPermissionsModal(false);
                    setSelectedSubadmin(null);
                    setSubadminCustomerPermissionsForm({});
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubadminCustomerPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CA Customer Permissions Modal */}
      {showCACustomerPermissionsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="relative">
              <button
                onClick={() => {
                  setShowCACustomerPermissionsModal(false);
                  setSelectedCA(null);
                  setCaCustomerPermissionsForm({});
                }}
                className="absolute top-4 right-4 text-white hover:text-gray-200 z-10"
              >
                <IoMdClose size={24} />
              </button>
              <div className="flex justify-between items-center bg-[#7A306D] p-5 mb-4">
                <h3 className="text-lg font-medium text-white">
                  Manage Customer Permissions for {selectedCA?.name}
                </h3>
                <button
                  onClick={() => {
                    const fields = ['name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'income_type', 'mobile_no', 'mail_id', 'filling_type', 'last_ay_income', 'profile_photo', 'user_id', , 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'apply_date', 'income_slab', 'comment_box', 'customer_type'];
                    const allSelected = fields.every(f => caCustomerPermissionsForm[f] === 1);
                    const newValue = allSelected ? 0 : 1;
                    const newPermissions = { ...caCustomerPermissionsForm };
                    fields.forEach(f => newPermissions[f] = newValue);
                    setCaCustomerPermissionsForm(newPermissions);
                  }}
                  className="text-white hover:text-[#7A306D] hover:bg-white text-sm font-bold border border-white/30 px-3 py-1 rounded transition-colors mr-8"
                >
                  {['name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'income_type', 'mobile_no', 'mail_id', 'filling_type', 'last_ay_income', 'profile_photo', 'user_id', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'apply_date', 'income_slab', 'comment_box', 'customer_type'].every(f => caCustomerPermissionsForm[f] === 1) ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div className="grid p-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  'name', 'father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'income_type', 'mobile_no', 'mail_id', 'filling_type', 'last_ay_income', 'profile_photo', 'user_id', 'attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5', 'apply_date', 'income_slab', 'comment_box', 'customer_type'
                ].map((field) => (
                  <div key={field} className="flex items-center">
                    <input
                      type="checkbox"
                      id={`ca-customer-${field}`}
                      checked={caCustomerPermissionsForm[field] === 1}
                      onChange={(e) => {
                        setCaCustomerPermissionsForm({
                          ...caCustomerPermissionsForm,
                          [field]: e.target.checked ? 1 : 0
                        });
                      }}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`ca-customer-${field}`} className="ml-2 block text-sm text-gray-900 capitalize">
                      {field.replace('_', ' ')}
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex justify-end p-5 space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowCACustomerPermissionsModal(false);
                    setSelectedCA(null);
                    setCaCustomerPermissionsForm({});
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateCACustomerPermissions}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Detail Modal */}
      {showTxDetailModal && selectedTx && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity duration-300 overflow-y-auto h-full px-4 w-full z-[80] flex items-center justify-center">
          <div className="relative mx-auto border-none w-full max-w-lg shadow-2xl rounded-2xl bg-white overflow-hidden transform transition-all scale-100">
            {/* Gradient Header */}
            <div className={`px-6 py-8 text-white flex justify-between items-start ${selectedTx.transaction_type === 'credit' ? 'bg-gradient-to-br from-red-600 to-red-800' : 'bg-gradient-to-br from-green-600 to-green-800'
              }`}>
              <div>
                <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm w-fit mb-3">
                  <i className={`fas ${selectedTx.transaction_type === 'credit' ? 'fa-arrow-down' : 'fa-arrow-up'} text-xl`}></i>
                </div>
                <h3 className="text-2xl font-black tracking-tight uppercase">
                  {selectedTx.transaction_type === 'credit' ? 'Recharge Detail' : 'Payment Detail'}
                </h3>
                <p className="text-white/80 text-xs font-bold mt-1 tracking-widest uppercase">Transaction ID: #{selectedTx.id}</p>
              </div>
              <button
                onClick={() => {
                  setShowTxDetailModal(false);
                  setSelectedTx(null);
                }}
                className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all hover:rotate-90"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>

            <div className="p-8 space-y-6">
              {/* Amount Highlight */}
              <div className="text-center py-4 bg-gray-50 rounded-2xl border border-gray-100">
                <span className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] block mb-1">Transaction Amount</span>
                <div className={`text-4xl font-black ${selectedTx.transaction_type === 'credit' ? 'text-red-600' : 'text-green-600'}`}>
                  {selectedTx.transaction_type === 'credit' ? '-' : '+'}₹{selectedTx.amount}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Customer Name</label>
                  <p className="text-sm font-bold text-gray-800">{selectedTx.customer_name || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">PAN Number</label>
                  <p className="text-sm font-bold text-gray-800 mono tracking-tighter">{selectedTx.pan_number || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Date & Time</label>
                  <p className="text-sm font-bold text-gray-800">{new Date(selectedTx.created_at).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Status</label>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${selectedTx.status === 'success' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                    {selectedTx.status}
                  </span>
                </div>
              </div>

              <div className="space-y-1 pt-4 border-t border-gray-100">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Description</label>
                <p className="text-sm text-gray-600 italic bg-gray-50 p-4 rounded-xl border border-gray-100 min-h-[60px]">
                  {selectedTx.description || 'No description provided.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest block mb-1">Balance Before</span>
                  <span className="text-sm font-bold text-gray-700">₹{selectedTx.balance_before}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest block mb-1">Balance After</span>
                  <span className="text-sm font-bold text-gray-700">₹{selectedTx.balance_after}</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-gray-50 flex justify-center">
              <button
                onClick={() => setShowTxDetailModal(false)}
                className="w-full py-4 bg-gray-800 text-white rounded-xl font-black text-xs uppercase tracking-[0.2em] hover:bg-black transition-all shadow-lg active:scale-95"
              >
                Return to History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Agent Wallet Transaction History Modal */}
      {showAgentTransactionModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full px-2 w-full z-[60]">
          <div className="relative top-10 md:top-20 mx-auto border w-full max-w-4xl shadow-lg rounded-xl bg-white max-h-screen overflow-y-auto">
            <div className="px-6 py-4 bg-[#2563eb] text-white flex justify-between items-center shrink-0 shadow-lg mb-2 rounded-t-xl">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-2.5 rounded-xl backdrop-blur-md shadow-inner">
                  <CiWallet className="text-2xl" />
                </div>
                <div>
                  <h3 className="text-xl font-bold tracking-tight">Wallet Transaction History</h3>
                  <p className="text-white text-[10px] font-medium uppercase tracking-wider flex items-center gap-1 opacity-80">
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse"></span>
                    Transactions for {selectedAgent?.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAgentTransactionModal(false);
                  setAgentTransactions([]);
                }}
                className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-colors"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            <div className="p-6">
              {loadingTransactions ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                  <p className="text-gray-500 font-medium">Fetching transactions...</p>
                </div>
              ) : agentTransactions.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  No wallet transactions found for this agent.
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto max-h-[500px] overflow-y-auto relative border border-gray-100 rounded-lg">
                    <table className="w-full text-sm text-left text-gray-500">
                      <thead className="text-xs text-gray-700 uppercase bg-gray-50 font-bold border-b sticky top-0 z-10 shadow-sm">
                        <tr>
                          <th className="px-6 py-4">Date</th>
                          <th className="px-6 py-4">Customer Name</th>
                          <th className="px-6 py-4">PAN Number</th>
                          <th className="px-6 py-4">Type</th>
                          <th className="px-6 py-4">Amount</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-center">Info</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {agentTransactions.map((tx, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 text-xs font-semibold text-gray-900">
                              {new Date(tx.created_at).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                            </td>
                            <td className="px-6 py-4 text-xs font-medium text-gray-800">
                              {tx.customer_name || 'N/A'}
                            </td>
                            <td className="px-6 py-4 text-xs font-mono">
                              {tx.pan_number || 'N/A'}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${tx.transaction_type === 'credit' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                                }`}>
                                {tx.transaction_type === 'credit' ? 'Recharge' : 'ITR Payment'}
                              </span>
                            </td>
                            <td className={`px-6 py-4 font-bold ${tx.transaction_type === 'credit' ? 'text-red-600' : 'text-green-600'}`}>
                              {tx.transaction_type === 'credit' ? '-' : '+'}₹{tx.amount}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${tx.status === 'success' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                }`}>
                                {tx.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <button
                                onClick={() => {
                                  setSelectedTx(tx);
                                  setShowTxDetailModal(true);
                                }}
                                className="text-blue-600 hover:text-blue-800 transition-colors"
                              >
                                <i className="fas fa-info-circle text-lg"></i>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Pagination Controls */}
                  <div className="flex items-center justify-between mt-4 px-2 bg-gray-50 p-3 rounded-lg border border-gray-100">
                    <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">
                      Page {transactionPage} • Showing {agentTransactions.length} of {totalTransactions} records
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => fetchAgentTransactions(selectedAgent.id, transactionPage - 1)}
                        disabled={transactionPage === 1 || loadingTransactions}
                        className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-black uppercase tracking-widest enabled:hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 flex items-center gap-2 shadow-sm"
                      >
                        <i className="fas fa-chevron-left"></i>
                        Previous
                      </button>
                      <button
                        onClick={() => fetchAgentTransactions(selectedAgent.id, transactionPage + 1)}
                        disabled={transactionPage * 10 >= totalTransactions || loadingTransactions}
                        className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-black uppercase tracking-widest enabled:hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 flex items-center gap-2 shadow-sm"
                      >
                        Next
                        <i className="fas fa-chevron-right"></i>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end p-6 border-t bg-gray-50 rounded-b-xl gap-3">
              <button
                onClick={() => setShowAgentTransactionModal(false)}
                className="px-6 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-bold text-sm transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Agent ITR History Modal */}
      {showAgentHistoryModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full px-2 w-full z-[60]">
          <div className="relative top-10 md:top-20 mx-auto border w-full max-w-5xl shadow-lg rounded-xl bg-white max-h-screen overflow-y-auto">
            <div className="px-6 py-4 bg-[#6366f1] text-white flex justify-between items-center shrink-0 shadow-lg mb-2 rounded-t-xl">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-2.5 rounded-xl backdrop-blur-md shadow-inner">
                  <i className="fas fa-history text-2xl"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold tracking-tight">Agent ITR History</h3>
                  <p className="text-white text-[10px] font-medium uppercase tracking-wider flex items-center gap-1 opacity-80">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                    ITRs filed by {selectedAgent?.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAgentHistoryModal(false);
                  setAgentHistoryItrs([]);
                  setCurrentPageAgentHistory(1);
                }}
                className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-colors"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            {agentHistoryItrs.length > 0 && (
              <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="relative w-full sm:w-72">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                    <i className="fas fa-search"></i>
                  </span>
                  <input
                    type="text"
                    placeholder="Search by Name or PAN..."
                    value={agentHistorySearchQuery}
                    onChange={(e) => {
                      setAgentHistorySearchQuery(e.target.value);
                      setCurrentPageAgentHistory(1);
                    }}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                  />
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Status:</label>
                  <select
                    value={agentHistoryStatusFilter}
                    onChange={(e) => {
                      setAgentHistoryStatusFilter(e.target.value);
                      setCurrentPageAgentHistory(1);
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all min-w-[140px]"
                  >
                    <option value="">All Statuses</option>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="inprogress">In Progress</option>
                    <option value="everification">E-Verification</option>
                    <option value="rejected">Rejected</option>
                    <option value="filled">Filled</option>
                    <option value="unavailable">Un-Available</option>
                  </select>
                </div>
              </div>
            )}

            <div className="p-6">
              {agentHistoryItrs.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  No ITRs found for this agent.
                </div>
              ) : filteredAgentHistoryItrs.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  No matching records found.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[500px] overflow-y-auto relative border border-gray-100 rounded-lg">
                  <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 font-bold border-b sticky top-0 z-10 shadow-sm">
                      <tr>
                        <th className="px-6 py-4">ID</th>
                        <th className="px-6 py-4">Customer Name</th>
                        <th className="px-6 py-4">PAN Number</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredAgentHistoryItrs
                        .slice((currentPageAgentHistory - 1) * 10, currentPageAgentHistory * 10)
                        .map((itr, index) => (
                        <tr key={index} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 font-bold text-gray-900">{(currentPageAgentHistory - 1) * 10 + index + 1}</td>
                          <td className="px-6 py-4 font-medium">{itr.customer_name || 'N/A'}</td>
                          <td className="px-6 py-4 text-xs font-mono">{itr.pan_number || 'N/A'}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${itr.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                              }`}>
                              {itr.status || 'Pending'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs">{new Date(itr.created_at).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</td>
                          <td className="px-6 py-4">
                            <button
                              onClick={() => {
                                setSelectedITR(itr);
                                setShowITRModal(true);
                              }}
                              className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition-all shadow-sm active:scale-95"
                            >
                              Detail
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Pagination Controls */}
                  {filteredAgentHistoryItrs.length > 10 && (
                    <div className="px-4 py-4 flex items-center justify-between border-t border-gray-100 sm:px-6">
                      <div className="flex-1 flex justify-between sm:hidden">
                        <button
                          onClick={() => setCurrentPageAgentHistory(prev => Math.max(prev - 1, 1))}
                          disabled={currentPageAgentHistory === 1}
                          className="relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                        >
                          <i className="fas fa-chevron-left mr-2"></i>
                          Previous
                        </button>
                        <button
                          onClick={() => setCurrentPageAgentHistory(prev => Math.min(prev + 1, Math.ceil(filteredAgentHistoryItrs.length / 10)))}
                          disabled={currentPageAgentHistory === Math.ceil(filteredAgentHistoryItrs.length / 10)}
                          className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-200 text-xs font-bold rounded-xl text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all active:scale-95 shadow-sm"
                        >
                          Next
                          <i className="fas fa-chevron-right ml-2"></i>
                        </button>
                      </div>
                      <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs text-gray-500 font-medium">
                            Showing <span className="font-bold text-gray-900">{(currentPageAgentHistory - 1) * 10 + 1}</span> to <span className="font-bold text-gray-900">{Math.min(currentPageAgentHistory * 10, filteredAgentHistoryItrs.length)}</span> of{' '}
                            <span className="font-bold text-gray-900">{filteredAgentHistoryItrs.length}</span> results
                          </p>
                        </div>
                        <div>
                          <nav className="relative z-0 inline-flex gap-1" aria-label="Pagination">
                            <button
                              onClick={() => setCurrentPageAgentHistory(prev => Math.max(prev - 1, 1))}
                              disabled={currentPageAgentHistory === 1}
                              className="relative inline-flex items-center px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                            >
                              <span className="sr-only">Previous</span>
                              <i className="fas fa-chevron-left"></i>
                            </button>

                            {getPaginationRange(currentPageAgentHistory, Math.ceil(filteredAgentHistoryItrs.length / 10)).map((page, index) => (
                              <button
                                key={index}
                                onClick={() => typeof page === 'number' && setCurrentPageAgentHistory(page)}
                                className={`relative inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 min-w-[32px] justify-center ${currentPageAgentHistory === page
                                  ? 'z-10 bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-110'
                                  : page === '...'
                                    ? 'text-gray-400 cursor-default'
                                    : 'bg-white border border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 shadow-sm active:scale-90'
                                  }`}
                              >
                                {page}
                              </button>
                            ))}

                            <button
                              onClick={() => setCurrentPageAgentHistory(prev => Math.min(prev + 1, Math.ceil(filteredAgentHistoryItrs.length / 10)))}
                              disabled={currentPageAgentHistory === Math.ceil(filteredAgentHistoryItrs.length / 10)}
                              className="relative inline-flex items-center px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition-all active:scale-90 shadow-sm"
                            >
                              <span className="sr-only">Next</span>
                              <i className="fas fa-chevron-right"></i>
                            </button>
                          </nav>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end p-6 border-t bg-gray-50 rounded-b-xl gap-3">
              <button
                onClick={() => {
                  setShowAgentHistoryModal(false);
                  setAgentHistoryItrs([]);
                  setCurrentPageAgentHistory(1);
                }}
                className="px-6 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-bold text-sm transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ITR Flow Modal */}
      {showITRFlowModal && selectedITRFlow && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden transform transition-all duration-300 scale-100 border border-gray-100 flex flex-col">
            {/* Header */}
            <div className="bg-[#7A306D] px-8 py-6 text-white shrink-0">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="bg-white/20 p-3 rounded-xl backdrop-blur-md">
                    <i className="fas fa-project-diagram text-2xl"></i>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">ITR Processing Workflow</h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <p className="text-blue-100 text-sm opacity-90">Tracking ID: #{selectedITRFlow.id} | Customer: {selectedITRFlow.customer_name}</p>
                      <div className="h-4 w-px bg-white/20 hidden md:block"></div>
                      <p className="text-blue-100 text-sm font-bold flex items-center gap-2">
                        <i className="fas fa-user-tie text-[10px] opacity-70"></i>
                        Agent: <span className="text-white bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">{selectedITRFlow.agent_name || 'N/A'}</span>
                      </p>
                      <p className="text-blue-100 text-sm font-bold flex items-center gap-2">
                        <i className="fas fa-mobile-alt text-[10px] opacity-70"></i>
                        Mob: <span className="text-white bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">{selectedITRFlow.agent_mobile || 'N/A'}</span>
                      </p>
                      <div className="h-4 w-px bg-white/20 hidden md:block"></div>
                      <p className="text-blue-100 text-sm font-bold flex items-center gap-2">
                        <i className="fas fa-user-shield text-[10px] opacity-70"></i>
                        Assigned CA: <span className="text-white bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">{selectedITRFlow.ca_name || 'Not Assigned'}</span>
                        {selectedITRFlow.ca_id && <span className="text-[10px] opacity-50">(ID: {selectedITRFlow.ca_id})</span>}
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowITRFlowModal(false);
                    setSelectedITRFlow(null);
                    setItrFlowHistory(null);
                  }}
                  className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-colors"
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Side: Timeline */}
                <div className="lg:col-span-7 space-y-8">
                  <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest pl-1 mb-6 flex items-center gap-2">
                    <i className="fas fa-stream text-blue-500"></i>
                    Progress Timeline
                  </h4>

                  <div className="relative pl-8 space-y-12 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100 before:z-0">
                    {/* Stage 1: Application Created */}
                    <div className="relative">
                      <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.itr_date ? 'bg-green-500' : 'bg-gray-300'}`}>
                        {itrFlowHistory?.flow?.itr_date && <i className="fas fa-check text-[10px] text-white"></i>}
                      </div>
                      <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 shadow-sm transition-all hover:shadow-md">
                        <div className="flex justify-between items-start mb-2">
                          <h5 className="font-bold text-gray-800">ITR Application Started</h5>
                          <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full uppercase">Initiated</span>
                        </div>
                        <p className="text-xs text-gray-500 flex items-center gap-2">
                          <i className="far fa-calendar-alt"></i>
                          {itrFlowHistory?.flow?.itr_date ? new Date(itrFlowHistory.flow.itr_date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) : 'Pending'}
                        </p>
                      </div>
                    </div>

                    {/* Stage 2-5: Processing OR Rejection Milestone */}
                    {selectedITRFlow.status?.toLowerCase() === 'rejected' ? (
                      <div className="relative">
                        <div className="absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center bg-red-500">
                          <i className="fas fa-times text-[10px] text-white"></i>
                        </div>
                        <div className="bg-red-50 rounded-2xl p-6 border-2 border-red-100 shadow-sm transition-all hover:shadow-md">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-red-500 text-white flex items-center justify-center text-xl shadow-lg shadow-red-200">
                              <i className="fas fa-exclamation-triangle"></i>
                            </div>
                            <div>
                              <h5 className="text-lg font-black text-red-900">Application Rejected</h5>
                              <p className="text-sm text-red-700 font-bold">
                                {itrFlowHistory?.rejections?.[(itrFlowHistory?.rejections?.length || 0) - 1]?.reason || selectedITRFlow.Comment || 'Review the rejection details on the right.'}
                              </p>
                              <p className="text-[10px] text-red-400 uppercase tracking-widest mt-1 font-bold">
                                Rejected on: {itrFlowHistory?.rejections?.[(itrFlowHistory?.rejections?.length || 0) - 1]?.created_at ? new Date(itrFlowHistory.rejections[itrFlowHistory.rejections.length - 1].created_at).toLocaleDateString('en-GB') : 'N/A'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Stage 2: Subadmin Review */}
                        <div className="relative">
                          <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.subadmin_take_date ? 'bg-blue-500' : 'bg-gray-300'}`}>
                            {itrFlowHistory?.flow?.subadmin_take_date && <i className="fas fa-check text-[10px] text-white"></i>}
                          </div>
                          <div className={`rounded-2xl p-5 border shadow-sm transition-all hover:shadow-md ${itrFlowHistory?.flow?.subadmin_take_date ? 'bg-blue-50/30 border-blue-100' : 'bg-gray-50/50 border-gray-100'}`}>
                            <div className="flex justify-between items-start mb-2">
                              <h5 className={`font-bold ${itrFlowHistory?.flow?.subadmin_take_date ? 'text-blue-900' : 'text-gray-400'}`}>Subadmin Verification</h5>
                              {itrFlowHistory?.flow?.subadmin_take_date && (
                                <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full uppercase">In Review</span>
                              )}
                            </div>
                            {itrFlowHistory?.flow?.subadmin_take_date ? (
                              <div className="space-y-2">
                                <p className="text-xs text-gray-600 flex items-center gap-2">
                                  <i className="fas fa-user-shield opacity-70"></i>
                                  Taken by: <span className="font-bold">{itrFlowHistory.flow.subadmin_username}</span>
                                </p>
                                <p className="text-xs text-blue-600/70 flex items-center gap-2">
                                  <i className="far fa-clock"></i>
                                  {new Date(itrFlowHistory.flow.subadmin_take_date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}
                                </p>
                              </div>
                            ) : (
                              <p className="text-xs text-gray-400 italic">Waiting for subadmin to pick up...</p>
                            )}
                          </div>
                        </div>

                        {/* Stage 3: CA Assignment */}
                        <div className="relative">
                          <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.ca_assign_date ? 'bg-purple-500' : 'bg-gray-300'}`}>
                            {itrFlowHistory?.flow?.ca_assign_date && <i className="fas fa-check text-[10px] text-white"></i>}
                          </div>
                          <div className={`rounded-2xl p-5 border shadow-sm transition-all hover:shadow-md ${itrFlowHistory?.flow?.ca_assign_date ? 'bg-purple-50/30 border-purple-100' : 'bg-gray-50/50 border-gray-100'}`}>
                            <div className="flex justify-between items-start mb-2">
                              <h5 className={`font-bold ${itrFlowHistory?.flow?.ca_assign_date ? 'text-purple-900' : 'text-gray-400'}`}>CA Assignment & Filling</h5>
                              {itrFlowHistory?.flow?.ca_assign_date && (
                                <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full uppercase">Assigned</span>
                              )}
                            </div>
                            {itrFlowHistory?.flow?.ca_assign_date ? (
                              <div className="space-y-3">
                                <div className="grid grid-cols-3 gap-4">
                                  <div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assigned By</p>
                                    <p className="text-xs text-gray-700 font-bold">
                                      {[...(itrFlowHistory?.assignments || [])].reverse().find(asg => asg.assigned_to_username === itrFlowHistory?.flow?.ca_name)?.assigned_by_username || itrFlowHistory?.flow?.subadmin_username}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assigned To</p>
                                    <p className="text-xs text-gray-700 font-bold">{itrFlowHistory.flow.ca_name}</p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assignment Date</p>
                                    <p className="text-xs text-gray-600">{new Date(itrFlowHistory.flow.ca_assign_date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</p>
                                  </div>
                                </div>
                                {itrFlowHistory.flow.ca_filled_date && (
                                  <div className="pt-3 border-t border-purple-100/50">
                                    <p className="text-[10px] font-bold text-purple-400 uppercase tracking-tighter mb-1">Filing Completed</p>
                                    <p className="text-xs text-purple-700 font-bold flex items-center gap-2">
                                      <i className="fas fa-file-invoice text-purple-400"></i>
                                      {new Date(itrFlowHistory.flow.ca_filled_date).toLocaleDateString('en-GB')}
                                    </p>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <p className="text-xs text-gray-400 italic">Waiting for CA assignment...</p>
                            )}
                          </div>
                        </div>

                        {/* Stage 4: E-verification */}
                        <div className="relative">
                          <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.everification_date ? 'bg-teal-500' : 'bg-gray-300'}`}>
                            {itrFlowHistory?.flow?.everification_date && <i className="fas fa-check text-[10px] text-white"></i>}
                          </div>
                          <div className={`rounded-2xl p-5 border shadow-sm transition-all hover:shadow-md ${itrFlowHistory?.flow?.everification_date ? 'bg-teal-50/30 border-teal-100' : 'bg-gray-50/50 border-gray-100'}`}>
                            <div className="flex justify-between items-start mb-2">
                              <h5 className={`font-bold ${itrFlowHistory?.flow?.everification_date ? 'text-teal-900' : 'text-gray-400'}`}>E-Verification & Final Audit</h5>
                            </div>
                            {itrFlowHistory?.flow?.everification_date ? (
                              <p className="text-xs text-teal-700 font-bold flex items-center gap-2">
                                <i className="fas fa-shield-check"></i>
                                Verified on: {new Date(itrFlowHistory.flow.everification_date).toLocaleDateString('en-GB')}
                              </p>
                            ) : (
                              <p className="text-xs text-gray-400 italic">Pending verification...</p>
                            )}
                          </div>
                        </div>

                        {/* Stage 5: Completion */}
                        <div className="relative">
                          <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 border-white shadow-md z-10 flex items-center justify-center ${itrFlowHistory?.flow?.completed_date ? 'bg-emerald-600' : 'bg-gray-300'}`}>
                            {itrFlowHistory?.flow?.completed_date ? <i className="fas fa-trophy text-[10px] text-white"></i> : <i className="fas fa-flag-checkered text-[10px] text-gray-400"></i>}
                          </div>
                          <div className={`rounded-2xl p-6 border-2 shadow-lg transition-all ${itrFlowHistory?.flow?.completed_date ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-100'}`}>
                            <div className="flex items-center gap-4">
                              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${itrFlowHistory?.flow?.completed_date ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-400'}`}>
                                <i className="fas fa-check-double"></i>
                              </div>
                              <div>
                                <h5 className={`text-lg font-black ${itrFlowHistory?.flow?.completed_date ? 'text-emerald-900' : 'text-gray-400'}`}>Processing Complete</h5>
                                {itrFlowHistory?.flow?.completed_date && (
                                  <p className="text-sm text-emerald-700 font-bold">Successfully completed on {new Date(itrFlowHistory.flow.completed_date).toLocaleDateString('en-GB')}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Right Side: Rejection History & Details */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Assignment History */}
                  <div className="bg-white rounded-2xl border-2 border-blue-50 overflow-hidden flex flex-col max-h-[300px]">
                    <div className="bg-blue-50 px-6 py-4 flex items-center justify-between border-b border-blue-100">
                      <h4 className="font-bold text-blue-800 flex items-center gap-2">
                        <i className="fas fa-exchange-alt text-blue-500"></i>
                        Assignment History
                      </h4>
                      <span className="text-[10px] font-bold bg-white text-blue-600 px-3 py-1 rounded-full shadow-sm">
                        {itrFlowHistory?.assignments?.length || 0} Events
                      </span>
                    </div>
                    <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-3">
                      {itrFlowHistory?.assignments?.length > 0 ? (
                        itrFlowHistory.assignments.map((asg, i) => (
                          <div key={asg.id} className="relative pl-4 before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:bg-blue-200 before:rounded-full">
                            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 group transition-all hover:border-blue-200">
                              <div className="flex justify-between items-start mb-1">
                                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-md bg-blue-100 text-blue-700`}>
                                  {asg.status}
                                </span>
                                <span className="text-[10px] text-gray-400">{new Date(asg.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                              </div>
                              <div className="text-xs space-y-1">
                                <p className="text-gray-600"><span className="font-bold text-gray-400">By:</span> {asg.assigned_by_username}</p>
                                <p className="text-gray-800"><span className="font-bold text-gray-400">To:</span> <span className="font-bold">{asg.assigned_to_username}</span> ({asg.assigned_to_type})</p>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-300 py-6">
                          <i className="fas fa-user-clock text-3xl mb-2 opacity-20"></i>
                          <p className="text-xs font-medium">No assignment history</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rejection History */}
                  <div className="bg-white rounded-2xl border-2 border-red-50 overflow-hidden flex flex-col max-h-[400px]">
                    <div className="bg-red-50 px-6 py-4 flex items-center justify-between border-b border-red-100">
                      <h4 className="font-bold text-red-800 flex items-center gap-2">
                        <i className="fas fa-history text-red-500"></i>
                        Rejection History
                      </h4>
                      <span className="text-[10px] font-bold bg-white text-red-600 px-3 py-1 rounded-full shadow-sm">
                        {itrFlowHistory?.rejections?.length || 0} Events
                      </span>
                    </div>
                    <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-3">
                      {itrFlowHistory?.rejections?.length > 0 ? (
                        itrFlowHistory.rejections.map((rej, i) => (
                          <div key={rej.id} className="relative pl-4 before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:bg-red-200 before:rounded-full">
                            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 group transition-all hover:border-red-200">
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-md ${rej.rejected_by_type === 'ca' ? 'bg-purple-100 text-purple-700' : rej.rejected_by_type === 'subadmin' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                                    {rej.rejected_by_type}
                                  </span>
                                  <span className="text-xs font-bold text-gray-800">{rej.rejected_by_name}</span>
                                </div>
                                <span className="text-[10px] text-gray-400">{new Date(rej.created_at).toLocaleDateString('en-GB')}</span>
                              </div>
                              <p className="text-xs text-gray-600 bg-white p-2 rounded-lg border border-gray-50 italic">"{rej.reason}"</p>
                              {rej.extra_charge && (
                                <div className="mt-2 text-[10px] font-bold text-red-600 flex items-center gap-1">
                                  <i className="fas fa-exclamation-circle text-[9px]"></i>
                                  Penalty Charged: ₹{rej.extra_charge}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-300 py-10">
                          <i className="fas fa-shield-check text-4xl mb-2 opacity-20"></i>
                          <p className="text-sm font-medium">No rejections recorded</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Summary Details */}
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest pl-1 mb-6 flex items-center gap-2">
                      <i className="fas fa-info-circle text-gray-400"></i>
                      Application Info
                    </h4>
                    <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">PAN Number</p>
                        <p className="text-sm text-gray-800 font-bold font-mono">{selectedITRFlow.pan_number || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Assessment Year</p>
                        <p className="text-sm text-gray-800 font-bold">{selectedITRFlow.asst_year || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Filing Type</p>
                        <span className="px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-bold text-indigo-600">{selectedITRFlow.filling_type || 'N/A'}</span>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-1">Income Slab</p>
                        <p className="text-sm text-gray-800 font-bold">{selectedITRFlow.income_slab || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#7A306D] rounded-3xl p-6 text-white shadow-xl shadow-indigo-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest mb-1">Current Status</p>
                      <h5 className="text-xl font-black">{selectedITRFlow.status}</h5>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-xl">
                      <i className="fas fa-sync-alt fa-spin"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 flex justify-end shrink-0">
              <button
                onClick={() => {
                  setShowITRFlowModal(false);
                  setSelectedITRFlow(null);
                  setItrFlowHistory(null);
                }}
                className="px-10 py-3 bg-white border-2 border-gray-200 text-gray-600 font-bold rounded-2xl hover:bg-gray-100 transition-all shadow-sm"
              >
                Close Workflow
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ITR Modal */}
      {showITRModal && selectedITR && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full px-2 w-full z-[70]">
          <div className="relative top-10 md:top-20 mx-auto  border w-full max-w-4xl shadow-lg rounded-xl bg-white max-h-screen overflow-y-auto">
            <div className="">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-5 bg-[#7A306D] mb-4 rounded-t-xl gap-4">
                <div className="flex flex-col gap-1 text-white">
                  <h3 className="text-2xl font-bold">ITR Details</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <p className="text-blue-100 text-sm opacity-90">Tracking ID: #{selectedITR.id} | Customer: {selectedITR.customer_name}</p>
                    <div className="h-4 w-px bg-white/20 hidden md:block"></div>
                    <p className="text-blue-100 text-sm font-bold flex items-center gap-2">
                      <i className="fas fa-user-tie text-[10px] opacity-70"></i>
                      Agent: <span className="text-white bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">{selectedITR.agent_name || 'N/A'}</span>
                    </p>
                    <p className="text-blue-100 text-sm font-bold flex items-center gap-2">
                      <i className="fas fa-mobile-alt text-[10px] opacity-70"></i>
                      Mob: <span className="text-white bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">{selectedITR.agent_mobile || 'N/A'}</span>
                    </p>
                    <div className="h-4 w-px bg-white/20 hidden md:block"></div>
                    <p className="text-blue-100 text-sm font-bold flex items-center gap-2">
                      <i className="fas fa-user-shield text-[10px] opacity-70"></i>
                      Assigned CA: <span className="text-white bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">{selectedITR.ca_name || 'Not Assigned'}</span>
                      {selectedITR.ca_id && <span className="text-[10px] opacity-50">(ID: {selectedITR.ca_id})</span>}
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2 shrink-0">
                  {['Completed', 'E-verification', 'Rejected','Unavailable'].includes(selectedITR.status) ? null : (
                    !isEditingITR ? (
                      <button
                        onClick={() => handleEditITR(selectedITR)}
                        className="px-3 py-1 bg-white text-[#7A306D] rounded-md text-sm font-bold hover:bg-gray-100"
                      >
                        Edit
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={handleSaveITR}
                          className="px-3 py-1 bg-green-500 text-white rounded-md text-sm font-bold hover:bg-green-600"
                        >
                          Save
                        </button>
                        <button
                          onClick={handleCancelEditITR}
                          className="px-3 py-1 bg-red-500 text-white rounded-md text-sm font-bold hover:bg-red-600"
                        >
                          Cancel
                        </button>
                      </>
                    )
                  )}
                  <div className="text-white items-center flex hover:bg-purple-900 bg-purple-800 cursor-pointer rounded-full p-2"><IoMdClose onClick={() => {
                    setShowITRModal(false);
                    setIsEditingITR(false);
                  }}
                  /></div>
                </div>
              </div>

              {/* Validation Popup */}
              <div className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-[100] transition-all duration-500 ease-in-out ${showItrValidationPopup ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10 pointer-events-none'}`}>
                <div className="bg-red-500 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3">
                  <i className="fas fa-exclamation-triangle text-xl"></i>
                  <p className="font-bold text-sm tracking-wide">{itrValidationMessage}</p>
                </div>
              </div>

              {!isEditingITR && (
                <div className="px-5 pb-4 border-b border-gray-100 flex flex-wrap gap-2">
                  <button
                    onClick={() => handleViewITRFlow(selectedITR)}
                    className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all active:scale-95 text-[10px] font-black uppercase tracking-widest border border-indigo-100 flex items-center gap-1.5"
                  >
                    <i className="fas fa-project-diagram"></i> Flow
                  </button>
                  {selectedITR.status === "E-verification" && (
                    <button
                      onClick={() => {
                        setSelectedITRForOtp(selectedITR);
                        setShowOtpCheckModal(true);
                      }}
                      className={`px-3 py-1.5 rounded-xl transition-all active:scale-95 text-[10px] font-black uppercase tracking-widest shadow-sm flex items-center gap-1.5 ${selectedITR.Superadmin_doc1 ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-orange-50 text-orange-600 border border-orange-100'
                        }`}
                    >
                      <i className="fas fa-key"></i> OTP
                    </button>
                  )}
                  <button
                    onClick={() => handleViewHistory(selectedITR)}
                    className="px-3 py-1.5 bg-gray-50 text-gray-600 rounded-xl hover:bg-gray-700 hover:text-white transition-all active:scale-95 text-[10px] font-black uppercase tracking-widest border border-gray-100 flex items-center gap-1.5"
                  >
                    <i className="fas fa-history"></i> Payment
                  </button>
                  {selectedITR.status === "Completed" && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedFilledDocument(selectedITR.Superadmin_doc1);
                          setShowFilledDocumentModal(true);
                        }}
                        className={`px-3 py-1.5 rounded-xl transition-all active:scale-95 text-[10px] font-black uppercase tracking-widest shadow-sm flex items-center gap-1.5 ${selectedITR.Superadmin_doc1 ? 'bg-green-600 text-white' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                          }`}
                      >
                        <i className="fas fa-file-pdf"></i> Doc
                      </button>
                      {selectedITR.Superadmin_doc1 && (
                        <button
                          onClick={() => handleDownloadAllDocuments(selectedITR)}
                          className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all active:scale-95 text-[10px] font-black uppercase tracking-widest shadow-sm flex items-center gap-1.5"
                        >
                          <i className="fas fa-download"></i> Download All
                        </button>
                      )}
                    </div>
                  )}
                  {(selectedITR.status !== "Completed" && selectedITR.status !== "E-verification" && selectedITR.status != "Rejected" && selectedITR.status != "Unavailable") && (
                    <button
                      onClick={() => {
                        setSelectedForReject(selectedITR);
                        setIsRejectOpen(true);
                      }}
                      disabled={isRejecting}
                      className={`px-3 py-1.5 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest border flex items-center gap-1.5 ${
                        isRejecting
                          ? 'bg-red-100 text-red-400 border-red-200 cursor-not-allowed'
                          : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-600 hover:text-white active:scale-95'
                      }`}
                    >
                      {isRejecting ? (
                        <>
                          <i className="fas fa-spinner fa-spin"></i> Rejecting...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-ban"></i> Reject
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 p-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Customer Name</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.customer_name || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedITR.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                      {selectedITR.status || 'Pending'}
                    </span>
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Agent ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.agent_id || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Created At</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{new Date(selectedITR.created_at).toLocaleDateString('en-GB')}</p>
                </div>

                {['father_name', 'dob', 'pan_number', 'adhar_number', 'account_number', 'bank_name', 'ifsc_code', 'tds_amount', 'itr_password', 'asst_year', 'mobile_no', 'mail_id', 'income_slab', 'income_type', 'filling_type', 'last_ay_income', 'customer_type'].map(field => (
                  <div key={field}>
                    <label className="block text-sm font-medium text-gray-700 capitalize">
                      {field.replaceAll('_', ' ')}
                    </label>
                    {isEditingITR ? (
                      <>
                        {field === 'income_slab' ? (
                          <select
                            id={`itr-edit-${field}`}
                            name={field}
                            value={itrEditForm[field] || ''}
                            onChange={(e) => handleItrInputChange(field, e.target.value)}
                            className={`mt-1 block w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${itrEditErrors[field] ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                          >
                            <option value="">Select</option>
                            <option value="0 TO 3 LAC">0 TO 3 LAC</option>
                            <option value="3 TO 5 LAC">3 TO 5 LAC</option>
                            <option value="5 TO 7 LAC">5 TO 7 LAC</option>
                            <option value="7 TO 12 LAC">7 TO 12 LAC</option>
                            <option value="12 LAC ABOVE">12 LAC ABOVE</option>
                          </select>
                        ) : field === 'asst_year' ? (
                          <select
                            id={`itr-edit-${field}`}
                            name={field}
                            value={itrEditForm[field] || ''}
                            onChange={(e) => handleItrInputChange(field, e.target.value)}
                            className={`mt-1 block w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${itrEditErrors[field] ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                          >
                            <option value="">Select Assessment Year</option>
                            <option value="2023-24">2023-24</option>
                            <option value="2024-25">2024-25</option>
                            <option value="2025-26">2025-26</option>
                            <option value="2026-27">2026-27</option>
                            <option value="2027-28">2027-28</option>
                          </select>
                        ) : field === 'customer_type' ? (
                          <select
                            id={`itr-edit-${field}`}
                            name={field}
                            value={itrEditForm[field] || ''}
                            onChange={(e) => handleItrInputChange(field, e.target.value)}
                            className={`mt-1 block w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${itrEditErrors[field] ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                          >
                            <option value="">Select Customer Type</option>
                            <option value="PRIME">PRIME</option>
                            <option value="NON PRIME">NON PRIME</option>
                          </select>
                        ) : field === 'income_type' ? (
                          <select
                            id={`itr-edit-${field}`}
                            name={field}
                            value={itrEditForm[field] || ''}
                            onChange={(e) => handleItrInputChange(field, e.target.value)}
                            className={`mt-1 block w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${itrEditErrors[field] ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                          >
                            <option value="">Select Income Type</option>
                            <option value="Salary">Salary</option>
                            <option value="Business">Business</option>
                          </select>
                        ) : field === 'filling_type' ? (
                          <select
                            id={`itr-edit-${field}`}
                            name={field}
                            value={itrEditForm[field] || ''}
                            onChange={(e) => handleItrInputChange(field, e.target.value)}
                            className={`mt-1 block w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${itrEditErrors[field] ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                          >
                            <option value="">Select Filling Type</option>
                            <option value="NEW">NEW</option>
                            <option value="RENEW">RENEW</option>
                          </select>
                        ) : (
                          <input
                            id={`itr-edit-${field}`}
                            name={field}
                            type={field.includes('date') || field === 'dob' ? 'date' : 'text'}
                            value={field === 'dob' && itrEditForm[field] && !isNaN(new Date(itrEditForm[field]).getTime())
                              ? new Date(itrEditForm[field]).toISOString().split('T')[0]
                              : (itrEditForm[field] || '')}
                            onChange={(e) => handleItrInputChange(field, e.target.value)}
                            max={field === 'dob' ? maxDobDate : undefined}
                            min={field === 'dob' ? minDobDate : undefined}
                            className={`mt-1 block w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${itrEditErrors[field] ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                          />
                        )}
                        {itrEditErrors[field] && <p className="text-red-500 text-xs mt-1 font-semibold">{itrEditErrors[field]}</p>}
                      </>
                    ) : (
                      <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                        {field === 'dob' && selectedITR[field] && !isNaN(new Date(selectedITR[field]).getTime())
                          ? new Date(selectedITR[field]).toLocaleDateString('en-GB')
                          : (selectedITR[field] || 'N/A')}
                      </p>
                    )}
                  </div>
                ))}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Comment Box</label>
                  {isEditingITR ? (
                    <>
                      <textarea
                        id="itr-edit-comment_box"
                        name="comment_box"
                        value={itrEditForm.comment_box || ''}
                        onChange={(e) => handleItrInputChange('comment_box', e.target.value)}
                        className={`mt-1 block w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${itrEditErrors.comment_box ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                        rows="3"
                      />
                      {itrEditErrors.comment_box && <p className="text-red-500 text-xs mt-1 font-semibold">{itrEditErrors.comment_box}</p>}
                    </>
                  ) : (
                    <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.comment_box || 'N/A'}</p>
                  )}
                </div>

                {/* <div>
                  <label className="block text-sm font-medium text-gray-700">Updated At</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.updated_at ? new Date(selectedITR.updated_at).toLocaleDateString('en-GB') : 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Attachments</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.attachments || 'N/A'}</p>
                  </div>
                  <div>
                  <label className="block text-sm font-medium text-gray-700">CA ID</label>
                  <p className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">{selectedITR.ca_id || 'N/A'}</p>
                </div> */}

                <div>
                  <label className="block text-sm font-medium text-indigo-700 font-bold tracking-tight">Assigned CA</label>
                  {selectedITR.status === 'Filled' ? (
                    <select
                      value={selectedITR.ca_id || ''}
                      onChange={(e) => handleUpdateAssignCA(selectedITR.id, e.target.value)}
                      className="mt-1 block w-full px-3 py-2 border border-indigo-100 rounded-md bg-indigo-50/30 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-bold text-indigo-600 outline-none cursor-pointer hover:bg-indigo-50 transition-all shadow-sm"
                    >
                      <option value="">Select CA</option>
                      {cas.map(ca => (
                        <option key={ca.id} value={ca.id}>{ca.name}</option>
                      ))}
                    </select>)
                    : (
                      <span className='bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] py-1.5 px-4 font-black uppercase tracking-widest rounded-full shadow-sm'>
                        {selectedITR.ca_name || cas.find(ca => ca.id === selectedITR.ca_id)?.name || 'N/A'}
                      </span>
                    )}
                </div>
              </div>

              {/* Uploads Section */}
              <div className="mt-6 p-5">
                <h4 className="text-xl font-bold text-gray-900 border-b pb-2 mb-4">Document Management</h4>

                {/* Customer Uploads */}
                <div className="mb-8">
                  <h5 className="text-md font-semibold text-indigo-700 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-indigo-700 rounded-full mr-2"></span>
                    Customer Documents
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['attachments_1', 'attachments_2', 'attachments_3', 'attachments_4', 'attachments_5'].filter(field => selectedITR[field]).map((field, idx) => {
                      const labels = {
                        1: 'PAN card',
                        2: 'Aadhar card',
                        3: 'Passbook',
                      };
                      return (
                        <DocumentDisplay
                          key={field}
                          label={labels[idx + 1] || `Customer Doc ${idx + 1}`}
                          fieldName={field}
                          url={selectedITR[field]}
                          itrId={selectedITR.id}
                          onUpdate={refreshSelectedITR}
                          disableDelete={selectedITR.status === 'Completed'}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Subadmin Uploads */}
                <div className="mb-8">
                  <h5 className="text-md font-semibold text-green-700 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-green-700 rounded-full mr-2"></span>
                    Subadmin Documents
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['Subadmin_doc1', 'Subadmin_doc2'].filter(field => selectedITR[field]).map((field) => (
                      <DocumentDisplay
                        key={field}
                        label={field === 'Subadmin_doc1' ? 'Tax-26-AS' : 'Form-16'}
                        fieldName={field}
                        url={selectedITR[field]}
                        itrId={selectedITR.id}
                        onUpdate={refreshSelectedITR}
                        disableDelete={selectedITR.status === 'Completed'}
                      />
                    ))}
                  </div>
                </div>

                {/* CA Uploads */}
                <div className="mb-8">
                  <h5 className="text-md font-semibold text-blue-700 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-blue-700 rounded-full mr-2"></span>
                    CA Documents
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['Ca_doc1', 'Ca_doc2', 'Ca_doc3'].filter(field => selectedITR[field]).map((field, idx) => {
                      const labels = {
                        1: 'Acknowledgement',
                        2: 'Balance Sheet',
                        3: 'Computation',
                      };
                      return (
                        <DocumentDisplay
                          key={field}
                          label={labels[idx + 1] || `CA Doc ${idx + 1}`}
                          fieldName={field}
                          url={selectedITR[field]}
                          itrId={selectedITR.id}
                          onUpdate={refreshSelectedITR}
                        // disableDelete={selectedITR.status === 'Completed'}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Superadmin Uploads */}
                <div className="mb-6">
                  <h5 className="text-md font-semibold text-purple-700 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-purple-700 rounded-full mr-2"></span>
                    Superadmin Documents
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['Superadmin_doc1'].map((field, idx) => (
                      <DocumentDisplay
                        key={field}
                        label="Verified Acknowledgment"
                        fieldName={field}
                        url={selectedITR[field]}
                        itrId={selectedITR.id}
                        onUpdate={refreshSelectedITR}
                      // disableDelete={selectedITR.status === 'Completed'}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 p-5">
                <button
                  onClick={() => {
                    setShowITRModal(false);
                    setSelectedITR(null);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )
      }



      {/* Document Modal */}
      {
        showDocumentModal && selectedDocument && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[80]">
            <div className="relative top-20 mx-auto p-5 border w-full max-w-5xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Document Preview</h3>
                <div className="w-full h-96 border border-gray-200 rounded overflow-hidden">
                  <iframe
                    src={selectedDocument}
                    className="w-full h-full"
                    title="Document Preview"
                  />
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowDocumentModal(false);
                      setSelectedDocument(null);
                    }}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* OTP Check Modal */}
      {
        showOtpCheckModal && selectedITRForOtp && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 px-2 bg-opacity-50 overflow-y-auto h-full w-full z-[80]">
            <div className="relative top-20 mx-auto p-5 border w-full max-w-lg max-h-xl shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 mb-4">OTP Check for ITR #{selectedITRForOtp.id}</h3>
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="otpChecked"
                      checked={otpCheckForm.otpChecked}
                      onChange={(e) => setOtpCheckForm({ ...otpCheckForm, otpChecked: e.target.checked })}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="otpChecked" className="ml-2 block text-sm text-gray-900">
                      OTP check is done
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Upload Document (Optional)</label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        setOtpCheckForm({
                          ...otpCheckForm,
                          document: file,
                          documentUrl: file ? URL.createObjectURL(file) : null
                        });
                      }}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {otpCheckForm.documentUrl && (
                      <iframe src={otpCheckForm.documentUrl} className="mt-2 w-[50%] h-64 border border-gray-300 rounded"></iframe>
                    )}
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowOtpCheckModal(false);
                      setSelectedITRForOtp(null);
                      setOtpCheckForm({ otpChecked: false, document: null });
                    }}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (!otpCheckForm.otpChecked) {
                        alert('Please confirm that OTP check is done');
                        return;
                      }

                      if (window.confirm('Does the ITR is completed?')) {
                        try {
                          await updateITRstatusAndOtp(selectedITRForOtp.id, otpCheckForm.document);
                          // Refresh ITRs list
                          await refreshSelectedITR();
                          setShowOtpCheckModal(false);
                          setShowITRModal(false);
                          setSelectedITRForOtp(null);
                          setOtpCheckForm({ otpChecked: false, document: null });
                          alert('OTP check completed successfully');
                        } catch (error) {
                          console.error('Error updating OTP check:', error);
                          alert('Failed to complete OTP check');
                        }
                      }
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* Filled Document Modal */}
      {
        showFilledDocumentModal && selectedFilledDocument && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 overflow-y-auto h-full w-full z-[80]">
            <div className="relative top-20 mx-auto p-5 border w-full max-w-5xl shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Filled Document Preview</h3>
                <div className="w-full h-96 border border-gray-200 rounded overflow-hidden">
                  <iframe
                    src={selectedFilledDocument}
                    className="w-full h-full"
                    title="Filled Document Preview"
                  />
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  {selectedFilledDocument && (
                    <a
                      href={selectedFilledDocument}
                      download={`Filled_Document.pdf`}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 font-bold text-sm flex items-center gap-2 shadow-sm"
                    >
                      <i className="fas fa-download"></i> Download
                    </a>
                  )}
                  <button
                    onClick={() => {
                      setShowFilledDocumentModal(false);
                      setSelectedFilledDocument(null);
                    }}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 font-bold text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* Recharge Modal */}
      {
        rechargeModalOpen && selectedWalletAgent && (
          <RechargeModal
            isOpen={rechargeModalOpen}
            onClose={() => {
              setRechargeModalOpen(false);
              setSelectedWalletAgent(null);
            }}
            agent={selectedWalletAgent}
            onRechargeSuccess={async () => {
              setRechargeModalOpen(false);
              setSelectedWalletAgent(null);
              try {
                const agentsData = await getAgents();
                setAgents(agentsData);
                if (selectedAgent) {
                  const updated = agentsData.find(a => a.id === selectedAgent.id);
                  if (updated) setSelectedAgent(updated);
                }
              } catch (error) {
                console.error('Error refreshing agents after recharge:', error);
              }
            }}
          />
        )
      }

      {/* Rejection Modal */}
      {
        isRejectOpen && selectedForReject && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all duration-300 scale-100 border border-gray-100">
              {/* Header */}
              <div className="bg-gradient-to-r from-red-500 to-red-600 px-6 py-6 text-white relative">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                    <i className="fas fa-exclamation-circle text-2xl"></i>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">Reject Application</h3>
                    <p className="text-red-100 text-sm opacity-90">ITR: {selectedForReject.id}</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsRejectOpen(false)}
                  disabled={isRejecting}
                  className={`absolute top-6 right-6 text-white hover:text-red-100 transition-colors ${
                    isRejecting ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>

              {/* Body */}
              <div className="p-8 space-y-6">
                {/* Reject Type Selector */}
                <div className="grid grid-cols-2 gap-4 p-1 bg-gray-100 rounded-2xl">
                  <button
                    onClick={() => {
                      setRejectType('reason_only');
                      setExtraCharge('');
                    }}
                    className={`py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 ${rejectType === 'reason_only'
                      ? 'bg-white text-red-600 shadow-md transform scale-[1.02]'
                      : 'text-gray-500 hover:text-gray-700'
                      }`}
                  >
                    Reason Only
                  </button>
                  <button
                    onClick={() => setRejectType('reason_extra')}
                    className={`py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 ${rejectType === 'reason_extra'
                      ? 'bg-white text-red-600 shadow-md transform scale-[1.02]'
                      : 'text-gray-500 hover:text-gray-700'
                      }`}
                  >
                    Reason + Extra Payment
                  </button>
                </div>

                {/* Reason Field */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 ml-1">Rejection Reason</label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Explain why this application is being rejected..."
                    className="w-full h-32 px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-red-500 focus:ring-0 transition-all duration-300 resize-none placeholder:text-gray-400"
                  />
                </div>

                {/* Extra Payment Field */}
                {rejectType === 'reason_extra' && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-4 duration-300">
                    <label className="text-sm font-bold text-gray-700 ml-1">Extra Payment (₹)</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">₹</div>
                      <input
                        type="number"
                        value={extraCharge}
                        onChange={(e) => setExtraCharge(e.target.value)}
                        placeholder="Enter amount"
                        className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-red-500 focus:ring-0 transition-all duration-300 placeholder:text-gray-400 font-semibold"
                      />
                    </div>
                  </div>
                )}

                {/* Confirmation Checkbox */}
                <label className="flex items-center gap-3 p-4 bg-red-50 rounded-2xl cursor-pointer hover:bg-red-100/80 transition-colors group">
                  <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${rejectChecked ? 'bg-red-500 border-red-500' : 'bg-white border-red-200 group-hover:border-red-400'}`}>
                    {rejectChecked && <i className="fas fa-check text-white text-xs"></i>}
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={rejectChecked}
                      onChange={(e) => setRejectChecked(e.target.checked)}
                    />
                  </div>
                  <span className="text-sm font-semibold text-red-900">
                    I confirm that I want to reject this application
                  </span>
                </label>
              </div>

              {/* Footer */}
              <div className="px-8 py-6 bg-gray-50 flex gap-4">
                <button
                  onClick={() => setIsRejectOpen(false)}
                  disabled={isRejecting}
                  className={`flex-1 py-3 px-6 bg-white border-2 border-gray-200 text-gray-600 font-bold rounded-2xl transition-all duration-300 ${
                    isRejecting ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 hover:border-gray-300'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleRejectITR}
                  disabled={isRejecting || !(rejectChecked && rejectReason && (rejectType === 'reason_only' || extraCharge))}
                  className={`flex-[1.5] py-3 px-6 font-bold rounded-2xl shadow-lg transition-all duration-300 flex items-center justify-center gap-2 ${
                    isRejecting
                      ? 'bg-red-300 text-red-100 cursor-not-allowed'
                      : rejectChecked && rejectReason && (rejectType === 'reason_only' || extraCharge)
                      ? 'bg-red-500 text-white hover:bg-red-600 hover:shadow-red-200 transform hover:-translate-y-1'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {isRejecting ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i> Rejecting...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-ban"></i> Reject Now
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )
      }

      {
        isCropping && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-75 p-4">
            <div className="bg-white rounded-2xl overflow-hidden w-full max-w-lg">
              <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-800">Crop Profile Photo</h3>
                <button onClick={() => setIsCropping(false)} className="text-gray-400 hover:text-red-500">
                  <i className="fas fa-times"></i>
                </button>
              </div>
              <div className="relative h-80 w-full bg-gray-900">
                <Cropper
                  image={tempImage}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                />
              </div>
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-4">
                  <span className="text-xs font-bold text-gray-500 uppercase">Zoom</span>
                  <input
                    type="range"
                    value={zoom}
                    min={1}
                    max={3}
                    step={0.1}
                    aria-labelledby="Zoom"
                    onChange={(e) => setZoom(e.target.value)}
                    className="flex-1 accent-purple-600"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsCropping(false)}
                    className="flex-1 py-2 rounded-xl font-bold text-gray-500 bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAgentCropSave}
                    className="flex-1 py-2 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 transition-colors"
                  >
                    Save & Apply
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {
        showAgentCropper && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl overflow-hidden w-full max-w-lg shadow-2xl border border-white/20 transform transition-all">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-indigo-600">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <i className="fas fa-crop-alt"></i>
                  Crop Agent Photo
                </h3>
                <button
                  onClick={() => setShowAgentCropper(false)}
                  className="text-white hover:bg-white/20 p-2 rounded-xl transition-all"
                >
                  <IoMdClose size={24} />
                </button>
              </div>

              <div className="relative h-96 w-full bg-slate-900 shadow-inner">
                <Cropper
                  image={tempAgentImage}
                  crop={agentCrop}
                  zoom={agentZoom}
                  aspect={1}
                  onCropChange={setAgentCrop}
                  onCropComplete={onAgentCropComplete}
                  onZoomChange={setAgentZoom}
                  cropShape="round"
                  showGrid={true}
                />
              </div>

              <div className="p-6 space-y-6 bg-gray-50">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Adjust Zoom</span>
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">{Math.round(agentZoom * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    value={agentZoom}
                    min={1}
                    max={3}
                    step={0.1}
                    aria-labelledby="Zoom"
                    onChange={(e) => setAgentZoom(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => setShowAgentCropper(false)}
                    className="flex-1 py-3 rounded-2xl font-bold text-gray-500 bg-white border-2 border-gray-100 hover:bg-gray-50 hover:border-gray-200 transition-all active:scale-95"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAgentCreateCropSave}
                    className="flex-[1.5] py-3 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <i className="fas fa-check"></i>
                    Apply Crop
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* Agent View Password Modal */}
      {
        showAgentViewPasswordModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
              <div className="bg-gradient-to-r from-yellow-600 to-orange-600 p-4 flex justify-between items-center">
                <h3 className="text-white font-bold text-lg flex items-center gap-2">
                  <i className="fas fa-key"></i>
                  Agent Credentials
                </h3>
                <button onClick={() => setShowAgentViewPasswordModal(false)} className="text-white hover:bg-white/20 p-1 rounded-lg transition-colors">
                  <IoMdClose size={24} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Mobile (Username)</label>
                  <div className="bg-gray-50 border border-gray-200 p-3 rounded-lg font-mono text-gray-700 flex justify-between items-center group">
                    <span>{agentViewPasswordData.username}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(agentViewPasswordData.username);
                        alert('Username copied!');
                      }}
                      className="text-gray-400 hover:text-orange-600 transition-colors"
                    >
                      <i className="fas fa-copy"></i>
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Password Hash</label>
                  <div className="bg-gray-50 border border-gray-200 p-3 rounded-lg font-mono text-xs break-all text-gray-600 flex justify-between items-start gap-2">
                    <span className="flex-1">{agentViewPasswordData.password}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(agentViewPasswordData.password);
                        alert('Hash copied!');
                      }}
                      className="text-gray-400 hover:text-orange-600 transition-colors pt-1"
                    >
                      <i className="fas fa-copy"></i>
                    </button>
                  </div>
                </div>
                <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg flex gap-3">
                  <i className="fas fa-info-circle text-blue-500 mt-1"></i>
                  <p className="text-xs text-blue-700 leading-relaxed">
                    Passwords are stored securely using bcrypt hashing.
                  </p>
                </div>
                <button
                  onClick={() => setShowAgentViewPasswordModal(false)}
                  className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* Agent Change Password Modal */}
      {
        showAgentChangePasswordModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
              <div className="bg-gradient-to-r from-orange-600 to-red-600 p-4 flex justify-between items-center">
                <h3 className="text-white font-bold text-lg flex items-center gap-2">
                  <i className="fas fa-lock"></i>
                  Update Agent Password
                </h3>
                <button
                  onClick={() => {
                    setShowAgentChangePasswordModal(false);
                    setAgentChangePasswordForm({ password: '' });
                  }}
                  className="text-white hover:bg-white/20 p-1 rounded-lg transition-colors"
                >
                  <IoMdClose size={24} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">New Password for {selectedAgent?.name}</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={agentChangePasswordForm.password}
                      onChange={(e) => setAgentChangePasswordForm({ password: e.target.value })}
                      className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all font-medium"
                      placeholder="Enter new strong password"
                      autoFocus
                    />
                  </div>
                  <p className="text-[10px] text-gray-500 italic">
                    * Note: This will directly update the agent's password without requiring the old one.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setShowAgentChangePasswordModal(false);
                      setAgentChangePasswordForm({ password: '' });
                    }}
                    className="flex-1 py-3 text-sm font-bold text-gray-500 hover:text-gray-700 bg-gray-50 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAgentChangePassword}
                    className="flex-1 py-3 text-sm font-bold bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-xl hover:shadow-lg hover:shadow-orange-500/30 transition-all active:scale-95"
                  >
                    Update Password
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
};

export default Superadmin;
