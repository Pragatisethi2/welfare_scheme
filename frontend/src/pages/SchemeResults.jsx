import { motion, AnimatePresence } from "framer-motion";
import { 
  FaExternalLinkAlt, 
  FaRupeeSign, 
  FaUserTie, 
  FaHome, 
  FaGraduationCap,
  FaFilter,
  FaSearch,
  FaChevronDown,
  FaRegBookmark,
  FaBookmark,
  FaSeedling,
  FaFemale 
} from "react-icons/fa";
import { RiGovernmentFill } from "react-icons/ri";
import Navbar from "../components/Navbar";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SchemeFormModalNew from "../components/SchemeFormModalNew";

const SchemeResults = () => {
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [savedSchemes, setSavedSchemes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedScheme, setSelectedScheme] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      // Simulating API response with the new format
      const mockResponse = JSON.parse(localStorage.getItem('schemeRecommendations'));
      setSchemes(mockResponse.schemes);
      setLoading(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  const toggleSaveScheme = (schemeId) => {
    if (savedSchemes.includes(schemeId)) {
      setSavedSchemes(savedSchemes.filter(id => id !== schemeId));
    } else {
      setSavedSchemes([...savedSchemes, schemeId]);
    }
  };

  const handleApplyClick = (scheme) => {
    console.log(scheme.id)
    setSelectedScheme(scheme);
    setShowModal(true);
  };

  const filteredSchemes = schemes.filter(scheme => {
    return scheme.title.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex flex-col">
        <Navbar />
        <div className="flex-grow flex items-center justify-center">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1.2 }}
            transition={{ 
              repeat: Infinity,
              repeatType: "reverse",
              duration: 0.8
            }}
            className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 rounded-full shadow-2xl"
          >
            <RiGovernmentFill className="text-white text-4xl" />
          </motion.div>
          <motion.p
            className="ml-4 text-xl font-medium text-gray-700"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            Finding your perfect schemes...
          </motion.p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <div className="max-w-7xl mx-auto text-center mb-12">
          <motion.h1
            className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6"
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.8, type: "spring" }}
          >
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
              Your Personalized Scheme Matches
            </span>
          </motion.h1>
          
          <motion.p
            className="text-xl text-gray-600 max-w-3xl mx-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            Discover the best Tamil Nadu government schemes tailored for your needs
          </motion.p>
        </div>

        {/* Search Bar */}
        <motion.div
          className="max-w-7xl mx-auto mb-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        >
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FaSearch className="text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Search schemes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </motion.div>

        {/* Results Summary */}
        <motion.div
          className="max-w-7xl mx-auto mb-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.5 }}
        >
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl shadow-xl overflow-hidden text-white">
            <div className="p-6 sm:p-8 md:p-10">
              <div className="flex flex-col md:flex-row md:items-center justify-between">
                <div className="mb-6 md:mb-0">
                  <h3 className="text-2xl font-bold mb-3">Your Scheme Matches</h3>
                  <p className="text-blue-100 leading-relaxed max-w-2xl">
                    Based on your profile, we've found these government schemes that you may be eligible for.
                  </p>
                </div>
                <div className="bg-white/20 p-4 rounded-xl">
                  <div className="text-4xl font-bold">{filteredSchemes.length}</div>
                  <div className="text-blue-100">Matching Schemes</div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Scheme Cards */}
        <div className="max-w-7xl mx-auto">
          {filteredSchemes.length > 0 ? (
            <div className="grid grid-cols-2 gap-8">
              <AnimatePresence>
                {filteredSchemes.map((scheme) => (
                  <motion.div
                    key={scheme.id}
                    layout
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 50 }}
                    transition={{ duration: 0.3 }}
                    className="relative"
                  >
                    {/* Save button */}
                    <button 
                      onClick={() => toggleSaveScheme(scheme.id)}
                      className="absolute top-4 right-4 z-10 bg-white/90 p-2 rounded-full shadow-md hover:bg-white transition-colors"
                    >
                      {savedSchemes.includes(scheme.id) ? (
                        <FaBookmark className="text-yellow-500" />
                      ) : (
                        <FaRegBookmark className="text-gray-400" />
                      )}
                    </button>

                    <div className="relative h-full bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 hover:shadow-xl transition-shadow">
                      {/* Scheme Header */}
                      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 text-white relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent"></div>
                        <div className="relative">
                          <h2 className="text-xl font-bold mb-2">{scheme.title}</h2>
                          <div className="flex items-center text-blue-100 text-sm">
                            <RiGovernmentFill className="mr-1" />
                            <span>Govt. of Tamil Nadu</span>
                          </div>
                        </div>
                      </div>

                      {/* Scheme Content */}
                      <div className="p-6">
                        {/* Match Score */}
                        <div className="mb-6">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-500">Match Score</span>
                            <span className="text-lg font-bold text-blue-600">
                              {(scheme.match_score * 100).toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
                            <div 
                              className="bg-gradient-to-r from-blue-500 to-purple-600 h-2.5 rounded-full" 
                              style={{ width: `${scheme.match_score * 100}%` }}
                            ></div>
                          </div>
                        </div>

                        {/* CTA Buttons */}
                        <div className="mt-8 space-y-3">
                          <motion.button
                            onClick={() => handleApplyClick(scheme)}
                            className="block w-full text-center bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-bold hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            <span className="flex items-center justify-center">
                              <FaExternalLinkAlt className="mr-2" />
                              Apply Now
                            </span>
                          </motion.button>
                         
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <motion.div
              className="text-center py-16"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <div className="max-w-md mx-auto">
                <div className="bg-gradient-to-r from-blue-100 to-purple-100 p-8 rounded-2xl mb-6">
                  <RiGovernmentFill className="text-6xl text-gray-400 mx-auto" />
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-3">No schemes match your criteria</h3>
                <p className="text-gray-600 mb-6">
                  Try adjusting your search term to see more relevant schemes.
                </p>
                <button 
                  onClick={() => setSearchTerm("")}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-bold hover:shadow-lg transition-all duration-300"
                >
                  Reset Search
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Application Modal */}
      <AnimatePresence>
        {showModal && selectedScheme && (
          <SchemeFormModalNew
            schemeId={selectedScheme.id}
            schemeTitle={selectedScheme.title}
            onClose={() => setShowModal(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default SchemeResults;