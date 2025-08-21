import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FaSeedling, 
  FaFemale, 
  FaBookOpen, 
  FaPiggyBank, 
  FaBusinessTime, 
  FaAmbulance,
  FaSearch,
  FaChevronDown,
  FaPenAlt,
  FaArrowRight,
  FaLanguage
} from "react-icons/fa";
import { GiFarmer, GiHealthNormal } from "react-icons/gi";
import { RiGovernmentFill } from "react-icons/ri";
import SchemeFormModal from "../components/SchemeFormModal";
import Navbar from "../components/Navbar";
import { getCategories, getRecommendations } from "../services/api";
import { useNavigate } from "react-router-dom";
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import axios from "axios";

const SchemeLibrary = () => {
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [descriptionSearch, setDescriptionSearch] = useState("");
  const [showDescriptionSearch, setShowDescriptionSearch] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [activeLanguage, setActiveLanguage] = useState("english"); // 'english' or 'tamil'
  const [translationLoading, setTranslationLoading] = useState(false);
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();

  const navigate = useNavigate();

  let recognition;

  if ('webkitSpeechRecognition' in window) {
    recognition = new window.webkitSpeechRecognition();
  } else if ('SpeechRecognition' in window) {
    recognition = new window.SpeechRecognition();
  }
  
  useEffect(() => {
    setIsListening(listening);
  }, [listening]);
  
  useEffect(() => {
    if (transcript) {
      console.log("Transcript:", transcript);
      setDescriptionSearch(prev => prev + (prev ? ' ' : '') + transcript);
    }
  }, [transcript]);
  
  const handleVoiceInput = () => {
    if (!recognition) {
      alert('Your browser does not support Speech Recognition.');
      return;
    }
  
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-IN';
  
    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.start();
      setIsListening(true);
  
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        console.log("Transcript:", transcript);
        setDescriptionSearch((prev) => prev + (prev ? " " : "") + transcript);
      };
  
      recognition.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        alert("Speech recognition error: " + event.error);
        setIsListening(false);
      };
  
      recognition.onend = () => {
        console.log("Speech recognition ended");
        setIsListening(false);
      };
    }
  };

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getCategories();
        setCategories(data);
      } catch (error) {
        console.error("Error fetching categories:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  const getCategoryIcon = (category) => {
    const iconMap = {
      "Agriculture": <GiFarmer className="text-5xl" />,
      "Women Empowerment": <FaFemale className="text-5xl" />,
      "Education": <FaBookOpen className="text-5xl" />,
      "Financial Services": <FaPiggyBank className="text-5xl" />,
      "Business": <FaBusinessTime className="text-5xl" />,
      "Health": <GiHealthNormal className="text-5xl" />,
      "Government": <RiGovernmentFill className="text-5xl" />
    };
    return iconMap[category] || <RiGovernmentFill className="text-5xl" />;
  };

  const getCategoryColor = (category) => {
    const colorMap = {
      "Agriculture": "bg-emerald-500",
      "Women Empowerment": "bg-pink-500",
      "Education": "bg-blue-500",
      "Financial Services": "bg-yellow-500",
      "Business": "bg-purple-500",
      "Health": "bg-red-500",
      "Child Welfare": "bg-indigo-500",
      "Government": "bg-blue-500",
      "Disability Support": "bg-sky-500",
      "Elderly Care": "bg-emerald-500",
      "Employment": "bg-indigo-500",
      "Energy": "bg-pink-500",
      "Entrepreneurship": "bg-yellow-500",
      "Environmental Protection": "bg-purple-500",
      "Financial Inclusion": "bg-blue-500",
      "Healthcare": "bg-sky-500",
      "Housing": "bg-indigo-500",
      "Infrastructure": "bg-pink-500",
      "Minority Welfare": "bg-yellow-500",
      "Rural Development": "bg-purple-500",
      "Skill Development": "bg-blue-500",
      "Social Welfare": "bg-sky-500",
      "Tribal Welfare": "bg-indigo-500",
      "Urban Development": "bg-yellow-500",
      


    };
    return colorMap[category] || "bg-gray-500";
  };

  const translateTamilToEnglish = async (text) => {
    try {
      setTranslationLoading(true);
      const response = await axios.post("http://127.0.0.1:8000/translate", {
        text,
        source_language: "tamil",
        target_language: "english"
      });
      return response.data.translated_text;
    } catch (error) {
      console.error("Translation error:", error);
      throw error;
    } finally {
      setTranslationLoading(false);
    }
  };

  const handleDescriptionSearch = async () => {
    if (!descriptionSearch.trim()) return;
    
    setIsSearching(true);
    try {
      let searchQuery = descriptionSearch;
      
      // If language is Tamil, translate to English first
      if (activeLanguage === 'tamil') {
        const translatedText = await translateTamilToEnglish(descriptionSearch);
        searchQuery = translatedText;
      }

      const recommendations = await getRecommendations({
        description: searchQuery
      });
      
      localStorage.setItem('schemeRecommendations', JSON.stringify(recommendations));
      navigate('/results');
    } catch (error) {
      console.error("Error fetching recommendations:", error);
      
    } finally {
      setIsSearching(false);
    }
  };

  const filteredCategories = categories.filter(category => {
    const matchesSearch = category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = activeFilter === "All" || category === activeFilter;
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center"
        >
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-xl font-medium text-gray-700">Loading schemes...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 pb-20">
        {/* Hero Section */}
        <div className="relative -z-10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20"></div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <h1 className="text-5xl md:text-6xl font-bold text-gray-800 mb-6">
                Tamil Nadu <span className="text-blue-600">Scheme Finder</span>
              </h1> 
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Discover all government schemes you're eligible for in one place
              </p>
            </motion.div>
          </div>
          <motion.div 
            className="absolute  bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-blue-50 to-transparent"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          />
        </div>

        {/* Search and Filter Section */}
        <motion.div 
          className="max-w-7xl z-10 mx-auto px-4 sm:px-6 lg:px-8 -mt-12 mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="space-y-6 ">
            {/* Toggle for description search */}
            <div className="flex justify-center">
              <button
                onClick={() => setShowDescriptionSearch(!showDescriptionSearch)}
                className={`flex items-center px-4 py-2 rounded-full font-medium transition-colors ${
                  showDescriptionSearch 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white text-blue-600 border border-blue-600'
                }`}
              >
                <FaPenAlt className="mr-2" />
                {showDescriptionSearch ? 'Hide Description Search' : 'Search by Description'}
              </button>
            </div>

            {/* Description Search - Updated with Language Tabs */}
        <AnimatePresence>
          {showDescriptionSearch && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-white rounded-xl shadow-xl p-6">
                <div className="flex flex-col gap-4">
                  {/* Language Tabs */}
                  <div className="flex border-b border-gray-200">
                    <button
                      className={`px-4 py-2 font-medium flex items-center ${
                        activeLanguage === 'english'
                          ? 'text-blue-600 border-b-2 border-blue-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                      onClick={() => setActiveLanguage('english')}
                    >
                      <FaLanguage className="mr-2" />
                      English
                    </button>
                    <button
                      className={`px-4 py-2 font-medium flex items-center ${
                        activeLanguage === 'tamil'
                          ? 'text-blue-600 border-b-2 border-blue-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                      onClick={() => setActiveLanguage('tamil')}
                    >
                      <FaLanguage className="mr-2" />
                      தமிழ் (Tamil)
                    </button>
                  </div>

                  {/* Search Input */}
                  <div className="relative flex-grow">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FaPenAlt className="text-gray-400" />
                    </div>
                    <textarea
                      className="block w-full pl-10 pr-12 py-3 border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[120px]"
                      placeholder={
                        activeLanguage === 'english' 
                          ? "Describe your needs (e.g. 'I'm a farmer looking for financial assistance')"
                          : "உங்கள் தேவைகளை விவரிக்கவும் (எ.கா. 'நான் ஒரு விவசாயி, கரிம விவசாயத்திற்கான நிதி உதவி தேடுகிறேன்')"
                      }
                      value={descriptionSearch}
                      onChange={(e) => setDescriptionSearch(e.target.value)}
                    />
                    <button
                      onClick={handleVoiceInput}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      aria-label="Voice input"
                      disabled={!browserSupportsSpeechRecognition}
                    >
                      {isListening ? (
                        <div className="w-6 h-6 rounded-full bg-red-500/50 animate-pulse"></div>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className={`h-6 w-6 ${
                            browserSupportsSpeechRecognition
                              ? 'text-gray-400 hover:text-blue-500'
                              : 'text-gray-300'
                          } transition-colors`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                          />
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Search Button */}
                  <button
                    onClick={handleDescriptionSearch}
                    disabled={!descriptionSearch.trim() || isSearching || translationLoading}
                    className="flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {isSearching || translationLoading ? (
                      <span>
                        {translationLoading ? 'Translating...' : 'Searching...'}
                      </span>
                    ) : (
                      <>
                        <span>
                          {activeLanguage === 'english' 
                            ? 'Find Matching Schemes' 
                            : 'திட்டங்களைத் தேடுங்கள்'}
                        </span>
                        <FaArrowRight className="ml-2" />
                      </>
                    )}
                  </button>

                  {/* Translation Note */}
                  {activeLanguage === 'tamil' && (
                    <div className="text-sm text-gray-500 mt-2">
                      Note: Tamil descriptions will be automatically translated to English for searching.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence> 

            {/* Category Search */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <div className="bg-white rounded-xl shadow-xl p-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="relative flex-grow">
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
                  <div className="relative">
                    <select
                      className="appearance-none block w-full pl-4 pr-10 py-3 border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      value={activeFilter}
                      onChange={(e) => setActiveFilter(e.target.value)}
                    >
                      <option value="All">All Categories</option>
                      {categories.map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <FaChevronDown className="text-gray-400" />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Categories Grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h2 
            className="text-3xl font-bold text-gray-800 mb-8 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Browse by Category
          </motion.h2>

          {filteredCategories.length === 0 ? (
            <motion.div 
              className="text-center py-12"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <p className="text-xl text-gray-600">No categories found matching your search</p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              <AnimatePresence>
                {filteredCategories.map((category, index) => (
                  <motion.div
                    key={category}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    whileHover={{ y: -5 }}
                    className="relative group"
                  >
                    <div 
                      className={`absolute inset-0 ${getCategoryColor(category)} rounded-xl opacity-80 group-hover:opacity-100 transition-all duration-300`}
                    ></div>
                    <div className="relative bg-white rounded-xl shadow-lg overflow-hidden h-full border border-gray-100 group-hover:shadow-xl transition-all duration-300">
                      <div className={`${getCategoryColor(category)} h-2`}></div>
                      <div className="p-6 flex flex-col items-center text-center">
                        <div className={`w-20 h-20 ${getCategoryColor(category)} rounded-full flex items-center justify-center text-white mb-4 transform group-hover:scale-110 transition-transform duration-300`}>
                          {getCategoryIcon(category)}
                        </div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">{category}</h3>
                        <p className="text-gray-600 mb-6">Explore available government schemes</p>
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedScheme(category)}
                          className={`px-6 py-2 ${getCategoryColor(category)} text-white rounded-lg font-medium hover:opacity-90 transition-opacity`}
                        >
                          View Schemes
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Stats Section */}
        <motion.div 
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl shadow-2xl p-8 text-white">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="text-5xl font-bold mb-2">{categories.length}+</div>
                <div className="text-xl">Categories</div>
              </div>
              <div className="text-center">
                <div className="text-5xl font-bold mb-2">100+</div>
                <div className="text-xl">Schemes Available</div>
              </div>
              <div className="text-center">
                <div className="text-5xl font-bold mb-2">1M+</div>
                <div className="text-xl">Beneficiaries</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Modal */}
        <AnimatePresence>
          {selectedScheme && (
            <SchemeFormModal 
              schemeType={selectedScheme} 
              onClose={() => setSelectedScheme(null)} 
            />
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

export default SchemeLibrary;