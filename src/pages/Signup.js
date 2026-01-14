import React, { useState } from 'react';
import { register } from '../api/auth';
import { uploadImage } from '../api/upload';
import API from '../api/axios';
import loginImage from '../Assets/login/login.png';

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
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleFileChange = (e) => {
    setFormData({ ...formData, profile_photo: e.target.files[0] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      let profilePhotoUrl = '';
      if (formData.profile_photo) {
        // Upload image to Cloudinary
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
      // delete signupData.profile_photo; // Remove file from data

      await register(signupData);
      setMessage('Signup successful! You can now login.');
    } catch (error) {
      setMessage(error.message || error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-purple-100 flex items-center justify-center p-5">
      <div className="bg-white rounded-2xl shadow-lg flex max-w-4xl w-full">
        {/* Left side with image and welcome text */}
        <div className="w-1/2 p-10 bg-white rounded-l-2xl flex flex-col items-center justify-center">
          <img src={loginImage} alt="Signup Illustration" className="w-64 h-64 object-contain" />
          <h2 className="text-2xl font-bold mt-6">Join Us!</h2>
          <p className="text-gray-600 mt-2 text-center px-4">
            Create your account to manage your loans and access exclusive features.
          </p>
        </div>
        {/* Right side with form */}
        <div className="w-1/2 p-10 bg-white rounded-r-2xl flex flex-col justify-center">
          <h2 className="text-3xl font-bold mb-6 text-center text-black">Signup</h2>
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              name="name"
              placeholder="Name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="text"
              name="father_name"
              placeholder="Father Name"
              value={formData.father_name}
              onChange={handleChange}
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="text"
              name="mobile_no"
              placeholder="Mobile No."
              value={formData.mobile_no}
              onChange={handleChange}
              required
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="email"
              name="mail_id"
              placeholder="Mail ID"
              value={formData.mail_id}
              onChange={handleChange}
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <textarea
              name="address"
              placeholder="Address"
              value={formData.address}
              onChange={handleChange}
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="file"
              name="profile_photo"
              onChange={handleFileChange}
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="text"
              name="alternate_mobile_no"
              placeholder="Alternate Mobile No."
              value={formData.alternate_mobile_no}
              onChange={handleChange}
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              required
              className="w-full p-3 mb-4 border border-purple-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-purple-700 text-white p-3 rounded-lg hover:bg-purple-800 transition duration-300"
            >
              {loading ? 'Signing up...' : 'Signup'}
            </button>
          </form>
          {message && <p className="mt-4 text-center text-red-500">{message}</p>}
          <div className="flex items-center mt-4">
            <hr className="flex-1 border-t border-gray-300" />
            <span className="px-2 text-gray-500">or</span>
            <hr className="flex-1 border-t border-gray-300" />
          </div>
          <div className='mt-4 text-center text-gray-700'>
            Already have an account?{' '}
            <a href="/login" className="text-purple-700 hover:underline font-semibold">Log in</a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
