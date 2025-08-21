// src/components/SchemeForm.js
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FaArrowLeft, 
  FaArrowRight, 
  FaCheck, 
  FaBirthdayCake, 
  FaVenusMars, 
  FaMoneyBillAlt,
  FaTimes
} from "react-icons/fa";
import { getRecommendations } from "../services/api";

const SchemeForm = ({ schemeType, onClose }) => {
  const [formData, setFormData] = useState({
    age: '',
    gender: '',
    categories: [schemeType],
    income: '',
    description:'',
  });
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  const getCategoryColor = () => {
    const colorMap = {
      "Agriculture": "bg-emerald-500",
      "Women Empowerment": "bg-pink-500",
      "Education": "bg-blue-500",
      "Financial Services": "bg-yellow-500",
      "Business": "bg-purple-500",
      "Health": "bg-red-500",
      "Government": "bg-indigo-500"
    };
    return colorMap[schemeType] || "bg-blue-500";
  };

  const steps = [
    {
      key: "age",
      label: "Enter Your Age",
      type: "number",
      icon: <FaBirthdayCake className="text-4xl mb-4" />,
      placeholder: "e.g. 25",
      description: "This helps us find age-appropriate schemes for you"
    },
    {
      key: "gender",
      label: "Select Your Gender",
      type: "select",
      options: ["Male", "Female", "Other"],
      icon: <FaVenusMars className="text-4xl mb-4" />,
      description: "Some schemes are gender-specific"
    },
    {
      key: "income",
      label: "Annual Income (optional)",
      type: "number",
      icon: <FaMoneyBillAlt className="text-4xl mb-4" />,
      placeholder: "e.g. 500000",
      description: "Income helps determine financial assistance eligibility"
    }
  ];

  const currentStep = steps[step];

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [currentStep.key]: e.target.value
    });
  };

  const handleNext = async () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      try {
        // Call the ML backend for recommendations
        const recommendations = await getRecommendations({
          age: parseInt(formData.age),
          gender: formData.gender,
          categories: [schemeType],
          description:formData.description
        });
        
        // Store results and navigate to results page
        localStorage.setItem('schemeRecommendations', JSON.stringify(recommendations));
        navigate('/results');
      } catch (error) {
        console.error("Error getting recommendations:", error);
        // Handle error (show toast or error message)
      }
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <div 
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        />
        
        <motion.div
          className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
        >
          {/* Header with progress bar */}
          <div className={`${getCategoryColor()} h-2 w-full`}></div>
          
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500">Tamil Nadu Schemes</h3>
                <h2 className="text-xl font-bold text-gray-800">{schemeType}</h2>
              </div>
              <button 
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <FaTimes className="text-xl" />
              </button>
            </div>

            {/* Progress indicator */}
            <div className="w-full bg-gray-200 rounded-full h-2 mb-8">
              <motion.div
                className={`${getCategoryColor()} h-2 rounded-full`}
                initial={{ width: "0%" }}
                animate={{ width: `${((step + 1) / steps.length) * 100}%` }}
                transition={{ duration: 0.6, type: "spring" }}
              />
            </div>

            {/* Step content */}
            <div className="text-center">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col items-center"
              >
                <div className={`${getCategoryColor()} text-white w-20 h-20 rounded-full flex items-center justify-center mb-6`}>
                  {currentStep.icon}
                </div>
                
                <h3 className="text-2xl font-bold text-gray-800 mb-2">{currentStep.label}</h3>
                {currentStep.description && (
                  <p className="text-gray-500 mb-6 max-w-xs mx-auto">{currentStep.description}</p>
                )}
              </motion.div>

              {currentStep.type === "select" ? (
                <motion.div 
                  className="space-y-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {currentStep.options.map((option, index) => (
                    <motion.button
                      key={index}
                      className={`w-full py-4 rounded-xl font-medium transition-all flex items-center justify-center
                        ${formData[currentStep.key] === option ? 
                          `${getCategoryColor()} text-white shadow-md` : 
                          'bg-gray-100 text-gray-800 hover:bg-gray-200'}`}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setFormData({ ...formData, [currentStep.key]: option });
                        setTimeout(handleNext, 300);
                      }}
                    >
                      {option}
                    </motion.button>
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <input
                    type={currentStep.type}
                    className={`w-full p-4 border-2 border-gray-200 rounded-xl text-center text-gray-700 focus:outline-none focus:ring-2 focus:${getCategoryColor()} focus:border-transparent`}
                    placeholder={currentStep.placeholder}
                    value={formData[currentStep.key] || ''}
                    onChange={handleInputChange}
                    onKeyDown={(e) => e.key === 'Enter' && handleNext()}
                    autoFocus
                  />
                </motion.div>
              )}
            </div>

            {/* Navigation buttons */}
            <div className="mt-10 flex justify-between">
              {step > 0 ? (
                <motion.button
                  className="py-3 px-6 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-all flex items-center space-x-2"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setStep(step - 1)}
                >
                  <FaArrowLeft />
                  <span>Back</span>
                </motion.button>
              ) : (
                <div></div> // Empty div for spacing
              )}
              
              {currentStep.type !== "select" && (
                <motion.button
                  className={`py-3 px-6 ${getCategoryColor()} text-white rounded-xl font-medium hover:opacity-90 transition-all flex items-center space-x-2`}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleNext}
                  disabled={!formData[currentStep.key]}
                >
                  {step < steps.length - 1 ? (
                    <>
                      <span>Continue</span>
                      <FaArrowRight />
                    </>
                  ) : (
                    <>
                      <span>Find My Schemes</span>
                      <FaCheck />
                    </>
                  )}
                </motion.button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SchemeForm;