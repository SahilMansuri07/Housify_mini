import { useState } from "react";
import { Search, MapPin, ArrowRight, Star, Users, Home, Shield, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import heroimage from "../assets/images/heroimage.png";

const popularLocations = [
  "Mumbai",
  "Delhi", 
  "Bangalore",
  "Hyderabad",
  "Chennai"
];

const quickFilters = [
  { label: "Apartments", icon: Home, count: "2.5k+" },
  { label: "Houses", icon: Home, count: "1.8k+" },
  { label: "Villas", icon: Home, count: "750+" },
  { label: "Studios", icon: Home, count: "1.2k+" }
];

const stats = [
  { icon: Users, value: "50K+", label: "Happy Customers" },
  { icon: Home, value: "25K+", label: "Properties Listed" },
  { icon: Star, value: "4.9", label: "Average Rating" },
  { icon: Shield, value: "100%", label: "Verified Properties" }
];

const Hero = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [propertyType, setPropertyType] = useState("All");

  const handleSubmit = (location = searchQuery) => {
    if (location.trim()) {
      navigate(`/properties?location=${encodeURIComponent(location)}&type=${propertyType}`);
    }
  };

  const handleLocationClick = (location) => {
    setSearchQuery(location);
    setShowSuggestions(false);
    handleSubmit(location);
  };

  return (
    <div className="relative min-h-screen">
      {/* Simplified Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `url(${heroimage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-24">
        <div className="max-w-4xl w-full text-center">
          {/* Trust Badge */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white text-blue-700 rounded-full text-sm font-semibold mb-8 shadow border border-blue-100"
          >
            <Shield className="w-4 h-4" />
            <span>Trusted by 50,000+ families</span>
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
              ))}
            </div>
          </motion.div>

          {/* Main Heading */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8"
          >
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">
              Find Your Perfect <br />
              <span className="text-gray-900">Dream Home</span>
            </h1>
            <p className="text-gray-700 text-lg sm:text-xl mb-8 max-w-2xl mx-auto">
              Discover properties in prime locations with our search and expert guidance
            </p>
          </motion.div>

          {/* Search Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="relative max-w-3xl mx-auto mb-12"
          >
            <div className="bg-white rounded-xl p-4 shadow-lg border">
              {/* Property Type Filters */}
              <div className="flex flex-wrap justify-center gap-2 mb-4">
                {quickFilters.map((filter) => (
                  <motion.button
                    key={filter.label}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setPropertyType(filter.label)}
                    className={`px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-1 ${
                      propertyType === filter.label
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <filter.icon className="w-4 h-4" />
                    <span>{filter.label}</span>
                  </motion.button>
                ))}
              </div>

              {/* Search Input */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    placeholder="Enter city, locality, or landmark..."
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 text-base"
                  />
                </div>
                
                <motion.button
                  onClick={() => handleSubmit()}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:shadow flex items-center gap-2 font-medium"
                >
                  <Search className="w-5 h-5" />
                  <span>Search</span>
                </motion.button>
              </div>

              {/* Location Suggestions */}
              {showSuggestions && searchQuery.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute left-0 right-0 top-full mt-2 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-10"
                >
                  <div className="p-4">
                    <h3 className="text-sm font-bold text-gray-900 mb-2">Popular Locations</h3>
                    <div className="space-y-2">
                      {popularLocations.map((location) => (
                        <button
                          key={location}
                          onClick={() => handleLocationClick(location)}
                          className="w-full text-left p-2 hover:bg-blue-50 rounded transition-all text-sm"
                        >
                          {location}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* Stats Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto"
          >
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                whileHover={{ y: -4 }}
                className="bg-white rounded-lg p-4 text-center shadow border border-gray-100"
              >
                <div className="w-10 h-10 mx-auto mb-2 bg-blue-100 rounded-lg flex items-center justify-center">
                  <stat.icon className="w-5 h-5 text-blue-600" />
                </div>
                <div className="text-xl font-bold text-gray-900">{stat.value}</div>
                <div className="text-xs text-gray-600">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Hero;