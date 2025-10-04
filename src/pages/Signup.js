import React, { useState } from 'react';
import { register } from '../api/auth';
import { uploadImage } from '../api/upload';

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
        const uploadResponse = await fetch('http://localhost:3000/upload/image', {
          method: 'POST',
          body: formDataObj,
        });
        const uploadData = await uploadResponse.json();
        profilePhotoUrl = uploadData.url;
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
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-5">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6">Agent Signup</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="Name"
            value={formData.name}
            onChange={handleChange}
            required
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <input
            type="text"
            name="father_name"
            placeholder="Father Name"
            value={formData.father_name}
            onChange={handleChange}
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <input
            type="text"
            name="mobile_no"
            placeholder="Mobile No."
            value={formData.mobile_no}
            onChange={handleChange}
            required
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <input
            type="email"
            name="mail_id"
            placeholder="Mail ID"
            value={formData.mail_id}
            onChange={handleChange}
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <textarea
            name="address"
            placeholder="Address"
            value={formData.address}
            onChange={handleChange}
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <input
            type="file"
            name="profile_photo"
            onChange={handleFileChange}
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <input
            type="text"
            name="alternate_mobile_no"
            placeholder="Alternate Mobile No."
            value={formData.alternate_mobile_no}
            onChange={handleChange}
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            required
            className="w-full p-3 mb-4 border border-gray-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-500 text-white p-3 rounded-lg hover:bg-blue-600"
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
        <div className='mt-4 text-center'>
          Already have an account?
          <a href="/login" className="text-blue-500 hover:underline"> Log in</a>
        </div>
      </div>
    </div>
  );
};

export default Signup;
