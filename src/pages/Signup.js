import React, { useState, useCallback } from 'react';
import { register, checkMobileExistence, checkEmailExistence } from '../api/auth';
import { uploadImage } from '../api/upload';
import API from '../api/axios';
import loginImage from '../Assets/jba-logo.png';
import { useNavigate } from 'react-router-dom';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '../utils/canvasUtils';
import Swal from 'sweetalert2';

const Signup = () => {
  const [formData, setFormData] = useState({
    name: '',
    father_name: '',
    mobile_no: '',
    mail_id: '',
    address: '',
    profile_photo: null,
    alternate_mobile_no: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const navigate = useNavigate();

  // Cropping states
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [isCropping, setIsCropping] = useState(false);
  const [tempImage, setTempImage] = useState(null);

  const validateField = (name, value) => {
    let error = '';
    switch (name) {
      case 'name':
        if (!value.trim()) error = 'Name is required';
        else if (value.trim().length < 3) error = 'Name must be at least 3 characters';
        else if (value.length > 20) error = 'Name cannot exceed 20 characters';
        else if (!/^[A-Za-z\s]+$/.test(value)) error = 'Name can only contain alphabets and spaces';
        break;
      case 'father_name':
        if (!value.trim()) error = "Father's name is required";
        else if (value.trim().length < 3) error = "Father's name must be at least 3 characters";
        else if (value.length > 20) error = "Father's name cannot exceed 20 characters";
        else if (!/^[A-Za-z\s]+$/.test(value)) error = "Father's name can only contain alphabets and spaces";
        break;
      case 'mobile_no':
        if (!value.trim()) error = 'Mobile number is required';
        else if (!/^\d{10}$/.test(value)) error = 'Mobile number must be exactly 10 digits';
        break;
      case 'mail_id':
        if (!value.trim()) error = 'Email ID is required';
        else if (value.length > 20) error = 'Email cannot exceed 20 characters';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Invalid email format';
        break;
      case 'address':
        if (!value.trim()) error = 'Address is required';
        else if (value.trim().length < 6) error = 'Address must be at least 6 characters';
        else if (value.length > 60) error = 'Address cannot exceed 60 characters';
        break;
      case 'alternate_mobile_no':
        if (!value.trim()) error = 'Alternate mobile number is required';
        else if (!/^\d{10}$/.test(value)) error = 'Alternate mobile number must be 10 digits';
        else if (value && value === formData.mobile_no) error = 'Alternate mobile must be different';
        break;
      case 'password':
        if (!value) error = 'Password is required';
        else if (value.length < 6) error = 'Password must be at least 6 characters';
        break;
      case 'profile_photo':
        if (!value) error = 'Profile photo is required';
        else {
          const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
          if (!allowedTypes.includes(value.type)) {
            error = 'Only JPG and PNG files are allowed';
          }
        }
        break;
      default:
        break;
    }
    return error;
  };

  const handleChange = async (e) => {
    let { name, value } = e.target;

    // Restrict name and father_name to alphabets and spaces only
    if (name === 'name' || name === 'father_name') {
      value = value.replace(/[^A-Za-z\s]/g, '').slice(0, 20);
    }

    if (name === 'mail_id') {
      value = value.slice(0, 20);
    }

    if (name === 'address') {
      value = value.slice(0, 60);
    }

    // Restrict mobile numbers to digits only and max 10 characters
    if (name === 'mobile_no' || name === 'alternate_mobile_no') {
      value = value.replace(/\D/g, '').slice(0, 10);
    }

    setFormData({ ...formData, [name]: value });

    // Validate field on change
    let error = validateField(name, value);

    // Additional async check for mobile_no existence
    if (name === 'mobile_no' && value.length === 10 && !error) {
      try {
        const exists = await checkMobileExistence(value);
        if (exists) {
          error = 'Mobile number already taken. Please use a different one.';
        }
      } catch (err) {
        console.error('Error in mobile uniqueness check:', err);
      }
    }

    // Additional async check for email existence
    if (name === 'mail_id' && value && !error) {
      try {
        const exists = await checkEmailExistence(value);
        if (exists) {
          error = 'Email ID already taken. Please use a different one.';
        }
      } catch (err) {
        console.error('Error in email uniqueness check:', err);
      }
    }

    setErrors(prev => ({ ...prev, [name]: error }));
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCropSave = async () => {
    try {
      const croppedImageBlob = await getCroppedImg(tempImage, croppedAreaPixels);
      const croppedFile = new File([croppedImageBlob], formData.profile_photo.name, {
        type: 'image/jpeg',
      });

      setFormData({ ...formData, profile_photo: croppedFile });
      const previewUrl = URL.createObjectURL(croppedImageBlob);
      setImagePreview(previewUrl);

      const error = validateField('profile_photo', croppedFile);
      setErrors(prev => ({ ...prev, profile_photo: error }));
      setIsCropping(false);
    } catch (e) {
      console.error(e);
      setIsCropping(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        setErrors(prev => ({ ...prev, profile_photo: 'Only JPG and PNG files are allowed' }));
        return;
      }

      setFormData({ ...formData, profile_photo: file });
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setTempImage(reader.result);
        setIsCropping(true);
      });
      reader.readAsDataURL(file);
    } else {
      handleRemoveImage();
    }
  };

  const handleRemoveImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImagePreview(null);
    setFormData(prev => ({ ...prev, profile_photo: null }));
    setErrors(prev => ({ ...prev, profile_photo: '' }));
  };

  const validateForm = async () => {
    const newErrors = {};
    const keys = Object.keys(formData);

    for (const key of keys) {
      let error = validateField(key, formData[key]);

      // Async check for mobile_no
      if (key === 'mobile_no' && formData[key].length === 10 && !error) {
        try {
          const exists = await checkMobileExistence(formData[key]);
          if (exists) {
            error = 'Mobile number already taken. Please use a different one.';
          }
        } catch (err) {
          console.error('Error in mobile uniqueness check:', err);
        }
      }

      // Async check for mail_id
      if (key === 'mail_id' && formData[key] && !error) {
        try {
          const exists = await checkEmailExistence(formData[key]);
          if (exists) {
            error = 'Email ID already taken. Please use a different one.';
          }
        } catch (err) {
          console.error('Error in email uniqueness check:', err);
        }
      }

      if (error) newErrors[key] = error;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const isValid = await validateForm();
    if (!isValid) {
      setMessage('Please fill all mandatory fields correctly.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      let profilePhotoUrl = '';
      if (formData.profile_photo) {
        const formDataObj = new FormData();
        formDataObj.append('file', formData.profile_photo);
        const uploadResponse = await API.post('/upload/image', formDataObj, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        profilePhotoUrl = uploadResponse.data.url;
      }

      const signupData = { ...formData, profile_photo: profilePhotoUrl };
      await register(signupData);

      Swal.fire({
        title: 'Success!',
        text: 'Signup successful! You can now login.',
        icon: 'success',
        confirmButtonColor: '#7C3AED', // purple-600
        confirmButtonText: 'Great!'
      }).then(() => {
        navigate('/login');
      });
    } catch (error) {
      setMessage(error.message || error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-purple-100 flex items-center justify-center p-4 md:p-5">
      <div className="bg-white rounded-2xl shadow-lg flex flex-col md:flex-row max-w-4xl w-full overflow-hidden">
        {/* Left side with image and welcome text */}
        <div className="w-full md:w-1/2 p-6 md:p-10 bg-purple-50 md:bg-white flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-gray-100">
          <img src={loginImage} onClick={() => navigate('/landing')} alt="Signup Illustration" className="w-32 h-32 md:w-64 md:h-64 object-contain cursor-pointer mb-4 md:mb-0" />
          <h2 className="text-xl md:text-2xl font-bold mt-2 md:mt-6 text-purple-900">Join Us!</h2>
          <p className="text-gray-600 mt-2 text-center text-sm md:text-base px-4">
            Create your account to manage your loans and access exclusive features.
          </p>
        </div>
        {/* Right side with form */}
        <div className="w-full md:w-1/2 p-6 md:p-10 bg-white flex flex-col justify-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center text-gray-800">Signup</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="text"
                name="name"
                placeholder="Name"
                value={formData.name}
                onChange={handleChange}
                className={`w-full p-3 bg-gray-50 border ${errors.name ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm`}
              />
              {errors.name && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.name}</p>}
            </div>

            <div>
              <input
                type="text"
                name="father_name"
                placeholder="Father's Name"
                value={formData.father_name}
                onChange={handleChange}
                className={`w-full p-3 bg-gray-50 border ${errors.father_name ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm`}
              />
              {errors.father_name && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.father_name}</p>}
            </div>

            <div>
              <input
                type="text"
                name="mobile_no"
                placeholder="Mobile No."
                value={formData.mobile_no}
                onChange={handleChange}
                className={`w-full p-3 bg-gray-50 border ${errors.mobile_no ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm`}
              />
              {errors.mobile_no && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.mobile_no}</p>}
            </div>

            <div>
              <input
                type="email"
                name="mail_id"
                placeholder="Mail ID"
                value={formData.mail_id}
                onChange={handleChange}
                className={`w-full p-3 bg-gray-50 border ${errors.mail_id ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm`}
              />
              {errors.mail_id && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.mail_id}</p>}
            </div>

            <div>
              <textarea
                name="address"
                placeholder="Address"
                value={formData.address}
                onChange={handleChange}
                rows="2"
                className={`w-full p-3 bg-gray-50 border ${errors.address ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm resize-none`}
              />
              {errors.address && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.address}</p>}
            </div>

            <div className="relative">
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1 ml-1">Profile Photo (Mandatory)</label>

              <div className={`flex items-center gap-4 p-3 bg-gray-50 border ${errors.profile_photo ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} rounded-xl`}>
                {imagePreview ? (
                  <div className="flex items-center gap-3 w-full">
                    <div className="relative group">
                      <img
                        src={imagePreview}
                        alt="Profile Preview"
                        className="w-12 h-12 rounded-lg object-cover border-2 border-purple-200 shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] shadow-md hover:bg-red-600 transition-colors"
                        title="Remove image"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-xs font-bold text-purple-700 truncate">{formData.profile_photo?.name || 'Cropped Image'}</p>
                      <button
                        type="button"
                        onClick={() => document.getElementById('profile_photo_input').click()}
                        className="text-[10px] font-bold text-gray-500 hover:text-purple-600 transition-colors flex items-center gap-1"
                      >
                        <i className="fas fa-sync"></i> Change Image
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 w-full">
                    <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-300">
                      <i className="fas fa-user-circle text-2xl"></i>
                    </div>
                    <div className="flex-1">
                      <label
                        htmlFor="profile_photo_input"
                        className="cursor-pointer text-xs font-bold text-gray-500 hover:text-purple-600 transition-colors"
                      >
                        Click to select photo
                      </label>
                    </div>
                  </div>
                )}
                <input
                  id="profile_photo_input"
                  type="file"
                  name="profile_photo"
                  accept=".jpg,.jpeg,.png"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
              {errors.profile_photo && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.profile_photo}</p>}
            </div>

            <div>
              <input
                type="text"
                name="alternate_mobile_no"
                placeholder="Alternate Mobile No."
                value={formData.alternate_mobile_no}
                onChange={handleChange}
                className={`w-full p-3 bg-gray-50 border ${errors.alternate_mobile_no ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm`}
              />
              {errors.alternate_mobile_no && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.alternate_mobile_no}</p>}
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                className={`w-full p-3 bg-gray-50 border ${errors.password ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-200'} rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all font-medium text-sm pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 transition-colors"
                tabIndex="-1"
              >
                <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
              {errors.password && <p className="text-red-500 text-[10px] mt-1 ml-1">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={loading || Object.values(errors).some(err => err)}
              className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white p-3 rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Signing up...' : 'Create Account'}
            </button>
          </form>
          {message && (
            <p className={`mt-4 text-center text-sm font-medium p-2 rounded-lg ${message.includes('successful') ? 'text-green-600 bg-green-50' : 'text-red-500 bg-red-50'}`}>
              {message}
            </p>
          )}
          <div className="flex items-center mt-6">
            <hr className="flex-1 border-gray-200" />
            <span className="px-3 text-gray-400 text-sm">or</span>
            <hr className="flex-1 border-gray-200" />
          </div>
          <div className='mt-4 text-center text-gray-600 text-sm'>
            Already have an account?{' '}
            <a href="/login" className="text-purple-700 hover:text-purple-900 font-bold transition-colors">Log in</a>
          </div>
        </div>
      </div>

      {/* Image Cropping Modal */}
      {isCropping && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 p-4">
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
                  onClick={handleCropSave}
                  className="flex-1 py-2 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 transition-colors"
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

export default Signup;

