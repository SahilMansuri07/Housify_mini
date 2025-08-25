import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { backendurl } from '../config/constants';
import { X, Upload } from 'lucide-react';

const PROPERTY_TYPES = ['House', 'Apartment', 'Office', 'Villa'];
const AVAILABILITY_TYPES = ['rent', 'buy','seller']; // We normalize "sale" -> "buy" below
const AMENITIES = [
  'Lake View', 'Fireplace', 'Central heating and air conditioning', 'Dock',
  'Pool', 'Garage', 'Garden', 'Gym', 'Security system', 'Master bathroom',
  'Guest bathroom', 'Home theater', 'Exercise room/gym', 'Covered parking',
  'High-speed internet ready'
];

// ---------- helpers ----------
const toArray = (v) => (Array.isArray(v) ? v : v ? [v] : []);

// amenities can be ["Gym","Pool"] OR "['Gym','Pool']" OR "Gym,Pool"
const normalizeAmenities = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;

  // Try JSON parse after single -> double quote replacement
  try {
    const s = String(raw).trim();
    if (s.startsWith('[') && s.endsWith(']')) {
      return JSON.parse(s.replace(/'/g, '"'));
    }
  } catch {
    // fall through to comma split
  }

  // Fallback: comma-separated string
  return String(raw)
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
};

// extract an integer (or '') from values like "1200 sq.ft."
const digitsOrEmpty = (val) => {
  if (val === null || val === undefined) return '';
  const n = parseInt(String(val).replace(/[^0-9]/g, ''), 10);
  return Number.isNaN(n) ? '' : n;
};

// beds/baths may come as number or "3 BHK", etc.
const normalizeBedrooms = (val, fallback = '') => {
  if (val === null || val === undefined) return fallback;
  const m = String(val).match(/(\d+)/);
  return m ? Number(m[1]) : fallback;
};
const normalizeBathrooms = (val, fallback = '') => {
  if (val === null || val === undefined) return fallback;
  const m = String(val).match(/(\d+)/);
  return m ? Number(m[1]) : fallback;
};

// normalize availability to 'rent' | 'buy'
const normalizeAvailability = (v) => {
  const s = String(v || '').toLowerCase().trim();
  if (['sale', 'for sale', 'sell', 'buy'].includes(s)) return 'buy';
  if (['rent', 'rental', 'for rent'].includes(s)) return 'rent';
  return s || '';
};

const Update = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // Core form state
  const [formData, setFormData] = useState({
    title: '',
    type: '',
    price: '',        // string like "1.24 Cr"
    location: '',
    description: '',
    beds: '',
    baths: '',
    sqft: '',
    phone: '',
    availability: '',
    amenities: [],
  });

  // We separate images into existing (URLs) and new (Files)
  const [existingImages, setExistingImages] = useState([]); // array of URL strings
  const [newImages, setNewImages] = useState([]);           // array of File objects

  // Previews are derived from both existing + new
  const previewUrls = useMemo(() => {
    const newPreviews = newImages.map((f) => URL.createObjectURL(f));
    return [...existingImages, ...newPreviews];
  }, [existingImages, newImages]);

  const [loading, setLoading] = useState(false);

  // Cleanup object URLs on unmount/newImages change
  useEffect(() => {
    return () => {
      // revoke any created ObjectURLs
      newImages.forEach((f) => URL.revokeObjectURL(f));
    };
  }, [newImages]);

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const response = await axios.get(`${backendurl}/api/products/single/${id}`);
        console.log('Response:', response);

        if (response.data.success) {
          const property = response.data.property || {};

          // normalize incoming shapes
          const amenities = normalizeAmenities(property.amenities);
          const imagesFromApi = toArray(property.image || property.images);
          const availability = normalizeAvailability(property.availability);

          setFormData({
            title: property.title || '',
            type: property.type || '',
            price: property.price || '', // now a display string
            location: property.location || '',
            description: property.description || '',
            beds: normalizeBedrooms(property.beds ?? property.bedrooms, ''),
            baths: normalizeBathrooms(property.baths ?? property.bathrooms, ''),
            sqft: digitsOrEmpty(property.sqft),
            phone: property.phone || property.phone_number || '',
            availability,
            amenities,
          });

          setExistingImages(imagesFromApi);
          setNewImages([]); // no new files yet
        } else {
          toast.error(response.data.message || 'Failed to load property');
        }
      } catch (error) {
        console.log('Error fetching property:', error);
        toast.error('An error occurred. Please try again.');
      }
    };

    fetchProperty();
  }, [id]);

  // ---------- handlers ----------
  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAmenityToggle = (amenity) => {
    setFormData((prev) => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenity)
          : [...prev.amenities, amenity]
      };
    });
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);

    // limit total images to 4 (existing + new)
    const capacity = Math.max(0, 4 - (existingImages.length + newImages.length));
    const toAdd = files.slice(0, capacity);

    if (toAdd.length === 0) {
      toast.error('Maximum 4 images allowed');
      return;
    }

    setNewImages((prev) => [...prev, ...toAdd]);
  };

  const removeImage = (index) => {
    // If index within existingImages -> remove from existing
    if (index < existingImages.length) {
      setExistingImages((prev) => prev.filter((_, i) => i !== index));
    } else {
      // else remove from new images (adjust index)
      const newIndex = index - existingImages.length;
      setNewImages((prev) => {
        // revoke the objectURL (optional but nice)
        const file = prev[newIndex];
        if (file) URL.revokeObjectURL(file);
        return prev.filter((_, i) => i !== newIndex);
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formdata = new FormData();
      formdata.append('id', id);

      // strings as-is (price is a string like "1.24 Cr")
      formdata.append('title', formData.title);
      formdata.append('type', formData.type);
      formdata.append('price', formData.price);
      formdata.append('location', formData.location);
      formdata.append('description', formData.description);
      formdata.append('beds', String(formData.beds ?? ''));
      formdata.append('baths', String(formData.baths ?? ''));
      formdata.append('sqft', String(formData.sqft ?? ''));
      formdata.append('phone', formData.phone);
      formdata.append('availability', formData.availability);

      // amenities as JSON array string
      formdata.append('amenities', JSON.stringify(formData.amenities || []));

      // Preserve existing images by sending them as JSON array.
      // Your backend should merge these with newly uploaded files.
      formdata.append('existingImages', JSON.stringify(existingImages || []));

      // New files (use keys image1..imageN to match your previous API)
      newImages.forEach((file, index) => {
        formdata.append(`image${index + 1}`, file);
      });

      const response = await axios.post(`${backendurl}/api/products/update`, formdata, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        toast.success('Property updated successfully');
        navigate('/list');
      } else {
        toast.error(response.data.message || 'Update failed');
      }
    } catch (error) {
      console.log(error);
      toast.error('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-32 px-4 bg-gray-50">
      <div className="max-w-2xl mx-auto rounded-lg shadow-xl bg-white p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Update Property</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                Property Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border border-gray-100 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                required
                value={formData.description}
                onChange={handleInputChange}
                rows={3}
                className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="type" className="block text-sm font-medium text-gray-700">
                  Property Type
                </label>
                <select
                  id="type"
                  name="type"
                  required
                  value={formData.type}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                  <option value="">Select Type</option>
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="availability" className="block text-sm font-medium text-gray-700">
                  Availability
                </label>
                <select
                  id="availability"
                  name="availability"
                  required
                  value={formData.availability}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                  <option value="">Select Availability</option>
                  {AVAILABILITY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                  Price (e.g., 1.24 Cr, 85 L)
                </label>
                <input
                  type="text"   // IMPORTANT: price is a string like "1.24 Cr"
                  id="price"
                  name="price"
                  required
                  value={formData.price}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="location" className="block text-sm font-medium text-gray-700">
                  Location
                </label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  required
                  value={formData.location}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label htmlFor="beds" className="block text-sm font-medium text-gray-700">
                  Bedrooms
                </label>
                <input
                  type="number"
                  id="beds"
                  name="beds"
                  required
                  min="0"
                  value={formData.beds}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="baths" className="block text-sm font-medium text-gray-700">
                  Bathrooms
                </label>
                <input
                  type="number"
                  id="baths"
                  name="baths"
                  required
                  min="0"
                  value={formData.baths}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="sqft" className="block text-sm font-medium text-gray-700">
                  Square Feet
                </label>
                <input
                  type="number"
                  id="sqft"
                  name="sqft"
                  required
                  min="0"
                  value={formData.sqft}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Contact Phone
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                required
                value={formData.phone}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border border-gray-100 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
            </div>
          </div>

          {/* Amenities */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amenities
            </label>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((amenity) => (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => handleAmenityToggle(amenity)}
                  className={`px-4 py-2 rounded-md text-sm font-medium ${
                    formData.amenities.includes(amenity)
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {amenity}
                </button>
              ))}
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Property Images (Max 4)
            </label>

            <div className="grid grid-cols-2 gap-4 mb-4">
              {previewUrls.map((url, index) => (
                <div key={index} className="relative">
                  <img
                    src={url}
                    alt={`Preview ${index + 1}`}
                    className="h-40 w-full object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                    title="Remove image"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>

            {previewUrls.length < 4 && (
              <div className="flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label
                      htmlFor="images"
                      className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                    >
                      <span>Upload images</span>
                      <input
                        id="images"
                        name="images"
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              disabled={loading}
            >
              {loading ? 'Updating...' : 'Update Property'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Update;
