// src/pages/SchemeDetails.js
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
  FaFileAlt,
  FaQuestionCircle,
  FaCheckCircle,
  FaGift,
  FaInfoCircle,
  FaExclamationTriangle,
  FaPhone,
  FaGlobe
} from "react-icons/fa";
import { GiFarmer, GiHealthNormal } from "react-icons/gi";
import { RiGovernmentFill } from "react-icons/ri";
import SchemeFormModal from "../components/SchemeFormModal";
import Navbar from "../components/Navbar";
import { getSchemeDetails } from "../services/api";
import { useParams } from "react-router-dom";

const SchemeDetails = () => {
  const { schemeId } = useParams();
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedSection, setExpandedSection] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const fetchSchemeDetails = async () => {
      try {
        const data = await getSchemeDetails(schemeId);
        setScheme(data);
      } catch (error) {
        console.error("Error fetching scheme details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSchemeDetails();
  }, [schemeId]);

  const toggleSection = (section) => {
    if (expandedSection === section) {
      setExpandedSection(null);
    } else {
      setExpandedSection(section);
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case "Agriculture":
        return <FaSeedling className="mr-2" />;
      case "Women Empowerment":
        return <FaFemale className="mr-2" />;
      case "Education":
        return <FaBookOpen className="mr-2" />;
      case "Financial Support":
        return <FaPiggyBank className="mr-2" />;
      case "Business":
        return <FaBusinessTime className="mr-2" />;
      case "Health":
        return <GiHealthNormal className="mr-2" />;
      case "Emergency":
        return <FaAmbulance className="mr-2" />;
      case "Government":
        return <RiGovernmentFill className="mr-2" />;
      case "Rural Development":
        return <GiFarmer className="mr-2" />;
      case "Social Welfare":
        return <FaFemale className="mr-2" />;
      default:
        return <RiGovernmentFill className="mr-2" />;
    }
  };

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
          <p className="text-xl font-medium text-gray-700">Loading scheme details...</p>
        </motion.div>
      </div>
    );
  }

  if (!scheme) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center">
          <h2 className="text-2xl font-medium text-gray-700">Scheme not found</h2>
          <p className="text-gray-500 mt-2">The requested scheme could not be loaded.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 pb-20">
        {/* Hero Section */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20"></div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
                {scheme.title}
              </h1>
              <div className="flex flex-wrap justify-center gap-2 mb-6">
                {scheme.categories.map((category, index) => (
                  <motion.span
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                  >
                    {getCategoryIcon(category)}
                    {category}
                  </motion.span>
                ))}
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate(``)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-full shadow-lg transition-all"
              >
                Apply for this Scheme
              </motion.button>
            </motion.div>
          </div>
        </div>

        {/* Scheme Details Content */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Overview */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Scheme Overview</h2>
            <p className="text-gray-600 leading-relaxed mb-4">{scheme.description}</p>
            {scheme.personalized_guide?.overview && (
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h3 className="font-semibold text-blue-800 mb-2 flex items-center">
                  <FaInfoCircle className="mr-2" /> Personalized Guidance
                </h3>
                <p className="text-gray-700">{scheme.personalized_guide.overview}</p>
              </div>
            )}
          </div>

          {/* Personalized Guide Sections */}
          {scheme.personalized_guide && (
            <div className="space-y-4">
              {/* Eligibility */}
              {scheme.personalized_guide.sections.find(s => s.title === "Eligibility Criteria") && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <button
                    onClick={() => toggleSection('eligibility')}
                    className="w-full flex justify-between items-center p-6 text-left"
                  >
                    <h3 className="text-xl font-bold text-gray-800">Eligibility Criteria</h3>
                    <FaChevronDown 
                      className={`transition-transform ${expandedSection === 'eligibility' ? 'transform rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'eligibility' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-6 pb-6"
                      >
                        <p className="text-gray-700 mb-4">{scheme.personalized_guide.sections.find(s => s.title === "Eligibility Criteria").content}</p>
                        <ul className="space-y-4">
                          {scheme.personalized_guide.sections.find(s => s.title === "Eligibility Criteria").steps.map((step, index) => (
                            <li key={index} className="flex">
                              <div className="flex-shrink-0 mr-4">
                                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-bold">
                                  {index + 1}
                                </div>
                              </div>
                              <div>
                                <h4 className="font-medium text-gray-800">{step.title}</h4>
                                <p className="text-gray-600 mt-1">{step.content}</p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Application Process */}
              {scheme.personalized_guide.sections.find(s => s.title === "Application Process") && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <button
                    onClick={() => toggleSection('application')}
                    className="w-full flex justify-between items-center p-6 text-left"
                  >
                    <h3 className="text-xl font-bold text-gray-800">Application Process</h3>
                    <FaChevronDown 
                      className={`transition-transform ${expandedSection === 'application' ? 'transform rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'application' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-6 pb-6"
                      >
                        <p className="text-gray-700 mb-4">{scheme.personalized_guide.sections.find(s => s.title === "Application Process").content}</p>
                        <ol className="space-y-4">
                          {scheme.personalized_guide.sections.find(s => s.title === "Application Process").steps.map((step, index) => (
                            <li key={index} className="flex">
                              <div className="flex-shrink-0 mr-4">
                                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-bold">
                                  {index + 1}
                                </div>
                              </div>
                              <div>
                                <h4 className="font-medium text-gray-800">{step.title}</h4>
                                <p className="text-gray-600 mt-1">{step.content}</p>
                                {step.sub_steps && step.sub_steps.length > 0 && (
                                  <ul className="mt-2 space-y-2 pl-4">
                                    {step.sub_steps.map((subStep, subIndex) => (
                                      <li key={subIndex} className="flex items-start">
                                        <span className="text-blue-500 mr-2">•</span>
                                        <span className="text-gray-600">{subStep}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </li>
                          ))}
                        </ol>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Documents Required */}
              {scheme.personalized_guide.sections.find(s => s.title === "Required Documents") && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <button
                    onClick={() => toggleSection('documents')}
                    className="w-full flex justify-between items-center p-6 text-left"
                  >
                    <h3 className="text-xl font-bold text-gray-800">Documents Required</h3>
                    <FaChevronDown 
                      className={`transition-transform ${expandedSection === 'documents' ? 'transform rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'documents' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-6 pb-6"
                      >
                        <p className="text-gray-700 mb-4">{scheme.personalized_guide.sections.find(s => s.title === "Required Documents").content}</p>
                        <ul className="space-y-3">
                          {scheme.personalized_guide.sections.find(s => s.title === "Required Documents").steps.map((doc, index) => (
                            <li key={index} className="flex items-start">
                              <FaFileAlt className="text-purple-500 mt-1 mr-3 flex-shrink-0" />
                              <div>
                                <h4 className="font-medium text-gray-800">{doc.title}</h4>
                                <p className="text-gray-600">{doc.content}</p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Subsidy Details */}
              {scheme.personalized_guide.sections.find(s => s.title === "Subsidy Details") && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <button
                    onClick={() => toggleSection('subsidy')}
                    className="w-full flex justify-between items-center p-6 text-left"
                  >
                    <h3 className="text-xl font-bold text-gray-800">Subsidy Details</h3>
                    <FaChevronDown 
                      className={`transition-transform ${expandedSection === 'subsidy' ? 'transform rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'subsidy' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-6 pb-6"
                      >
                        <p className="text-gray-700">{scheme.personalized_guide.sections.find(s => s.title === "Subsidy Details").content}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Tips */}
              {scheme.personalized_guide.tips && scheme.personalized_guide.tips.length > 0 && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <button
                    onClick={() => toggleSection('tips')}
                    className="w-full flex justify-between items-center p-6 text-left"
                  >
                    <h3 className="text-xl font-bold text-gray-800">Helpful Tips</h3>
                    <FaChevronDown 
                      className={`transition-transform ${expandedSection === 'tips' ? 'transform rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'tips' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-6 pb-6"
                      >
                        <ul className="space-y-3">
                          {scheme.personalized_guide.tips.map((tip, index) => (
                            <li key={index} className="flex items-start">
                              <FaCheckCircle className="text-green-500 mt-1 mr-3 flex-shrink-0" />
                              <span className="text-gray-700">{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Warnings */}
              {scheme.personalized_guide.warnings && scheme.personalized_guide.warnings.length > 0 && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <button
                    onClick={() => toggleSection('warnings')}
                    className="w-full flex justify-between items-center p-6 text-left"
                  >
                    <h3 className="text-xl font-bold text-gray-800">Important Warnings</h3>
                    <FaChevronDown 
                      className={`transition-transform ${expandedSection === 'warnings' ? 'transform rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'warnings' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-6 pb-6"
                      >
                        <ul className="space-y-3">
                          {scheme.personalized_guide.warnings.map((warning, index) => (
                            <li key={index} className="flex items-start">
                              <FaExclamationTriangle className="text-yellow-500 mt-1 mr-3 flex-shrink-0" />
                              <span className="text-gray-700">{warning}</span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Contacts */}
              {scheme.personalized_guide.contacts && scheme.personalized_guide.contacts.length > 0 && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <button
                    onClick={() => toggleSection('contacts')}
                    className="w-full flex justify-between items-center p-6 text-left"
                  >
                    <h3 className="text-xl font-bold text-gray-800">Contact Information</h3>
                    <FaChevronDown 
                      className={`transition-transform ${expandedSection === 'contacts' ? 'transform rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'contacts' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="px-6 pb-6"
                      >
                        <div className="space-y-4">
                          {scheme.personalized_guide.contacts.map((contact, index) => (
                            <div key={index} className="bg-gray-50 p-4 rounded-lg">
                              <h4 className="font-medium text-gray-800">{contact.name}</h4>
                              <p className="text-gray-600 text-sm mb-2">{contact.role}</p>
                              {contact.phone && (
                                <div className="flex items-center text-blue-600 mt-2">
                                  <FaPhone className="mr-2" />
                                  <a href={`tel:${contact.phone}`}>{contact.phone}</a>
                                </div>
                              )}
                              {contact.website && (
                                <div className="flex items-center text-blue-600 mt-2">
                                  <FaGlobe className="mr-2" />
                                  <a href={contact.website} target="_blank" rel="noopener noreferrer">
                                    {contact.website}
                                  </a>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}
        </div>

        
      </div>
    </>
  );
};

export default SchemeDetails;