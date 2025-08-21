import { useState } from "react";
import { motion } from "framer-motion";
import { FaSearch, FaHandshake, FaUserCheck, FaGlobe, FaInfoCircle, FaList, FaQuestionCircle, FaLightbulb } from "react-icons/fa"; // Icons for steps and sections
import Navbar from "../components/Navbar";

const InfoPage = () => {
  const [language, setLanguage] = useState("tamil"); // State for language

  // Content based on language
  const content = {
    english: {
      title: "How to Find the Perfect Scheme for You",
      steps: [
        {
          title: "Step 1: Search for Schemes",
          description: "Use the search bar to find schemes based on your needs, such as agriculture, education, or health.",
          icon: <FaSearch className="text-4xl text-blue-600" />,
        },
        {
          title: "Step 2: Check Eligibility",
          description: "Review the eligibility criteria for each scheme to ensure you qualify.",
          icon: <FaHandshake className="text-4xl text-blue-600" />,
        },
        {
          title: "Step 3: Apply Online",
          description: "Fill out the application form and submit it online to apply for the scheme.",
          icon: <FaUserCheck className="text-4xl text-blue-600" />,
        },
      ],
      additionalSections: [
        {
          title: "Why Use This Platform?",
          description: "Our platform simplifies the process of finding and applying for government schemes. Here’s why you should use it:",
          points: [
            "Comprehensive database of schemes.",
            "Easy-to-use search and filter options.",
            "Step-by-step guidance for applications.",
          ],
          icon: <FaInfoCircle className="text-4xl text-blue-600" />,
        },
        {
          title: "Tips for Success",
          description: "Follow these tips to maximize your chances of success:",
          points: [
            "Double-check eligibility criteria.",
            "Gather all required documents beforehand.",
            "Apply early to avoid last-minute issues.",
          ],
          icon: <FaLightbulb className="text-4xl text-blue-600" />,
        },
        {
          title: "Frequently Asked Questions",
          description: "Here are some common questions and answers:",
          points: [
            "How do I know if I’m eligible?",
            "What documents are required?",
            "Can I apply for multiple schemes?",
          ],
          icon: <FaQuestionCircle className="text-4xl text-blue-600" />,
        },
      ],
      button: "Change Language",
    },
    hindi: {
      title: "अपने लिए सही योजना कैसे खोजें",
      steps: [
        {
          title: "चरण 1: योजनाओं की खोज करें",
          description: "कृषि, शिक्षा या स्वास्थ्य जैसी अपनी आवश्यकताओं के आधार पर योजनाओं को खोजने के लिए खोज बार का उपयोग करें।",
          icon: <FaSearch className="text-4xl text-blue-600" />,
        },
        {
          title: "चरण 2: पात्रता जांचें",
          description: "यह सुनिश्चित करने के लिए कि आप योग्य हैं, प्रत्येक योजना के लिए पात्रता मानदंड की समीक्षा करें।",
          icon: <FaHandshake className="text-4xl text-blue-600" />,
        },
        {
          title: "चरण 3: ऑनलाइन आवेदन करें",
          description: "आवेदन पत्र भरें और योजना के लिए आवेदन करने के लिए इसे ऑनलाइन जमा करें।",
          icon: <FaUserCheck className="text-4xl text-blue-600" />,
        },
      ],
      additionalSections: [
        {
          title: "इस प्लेटफॉर्म का उपयोग क्यों करें?",
          description: "हमारा प्लेटफॉर्म सरकारी योजनाओं को खोजने और आवेदन करने की प्रक्रिया को सरल बनाता है। यहां बताया गया है कि आपको इसका उपयोग क्यों करना चाहिए:",
          points: [
            "योजनाओं का व्यापक डेटाबेस।",
            "उपयोग में आसान खोज और फ़िल्टर विकल्प।",
            "आवेदन के लिए चरण-दर-चरण मार्गदर्शन।",
          ],
          icon: <FaInfoCircle className="text-4xl text-blue-600" />,
        },
        {
          title: "सफलता के लिए टिप्स",
          description: "सफलता की संभावना को अधिकतम करने के लिए इन टिप्स का पालन करें:",
          points: [
            "पात्रता मानदंड को दोबारा जांचें।",
            "सभी आवश्यक दस्तावेज़ पहले से तैयार करें।",
            "अंतिम समय की समस्याओं से बचने के लिए जल्दी आवेदन करें।",
          ],
          icon: <FaLightbulb className="text-4xl text-blue-600" />,
        },
        {
          title: "अक्सर पूछे जाने वाले प्रश्न",
          description: "यहां कुछ सामान्य प्रश्न और उत्तर दिए गए हैं:",
          points: [
            "मैं कैसे जान सकता हूं कि मैं पात्र हूं?",
            "किन दस्तावेज़ों की आवश्यकता है?",
            "क्या मैं कई योजनाओं के लिए आवेदन कर सकता हूं?",
          ],
          icon: <FaQuestionCircle className="text-4xl text-blue-600" />,
        },
      ],
      button: "भाषा बदलें",
    },
    tamil: {
      title: "உங்களுக்கான சரியான திட்டத்தை எவ்வாறு கண்டுபிடிப்பது",
      steps: [
        {
          title: "படி 1: திட்டங்களைத் தேடுங்கள்",
          description: "விவசாயம், கல்வி அல்லது சுகாதாரம் போன்ற உங்கள் தேவைகளின் அடிப்படையில் திட்டங்களைக் கண்டறிய தேடல் பட்டியைப் பயன்படுத்தவும்.",
          icon: <FaSearch className="text-4xl text-blue-600" />,
        },
        {
          title: "படி 2: தகுதியைச் சரிபார்க்கவும்",
          description: "நீங்கள் தகுதியானவரா என்பதை உறுதிப்படுத்த, ஒவ்வொரு திட்டத்திற்கான தகுதி விதிமுறைகளை மதிப்பாய்வு செய்யுங்கள்.",
          icon: <FaHandshake className="text-4xl text-blue-600" />,
        },
        {
          title: "படி 3: ஆன்லைனில் விண்ணப்பிக்கவும்",
          description: "விண்ணப்பப் படிவத்தை நிரப்பி, திட்டத்திற்கு விண்ணப்பிக்க ஆன்லைனில் சமர்ப்பிக்கவும்.",
          icon: <FaUserCheck className="text-4xl text-blue-600" />,
        },
      ],
      additionalSections: [
        {
          title: "இந்த தளத்தை ஏன் பயன்படுத்த வேண்டும்?",
          description: "எங்கள் தளம் அரசுத் திட்டங்களைக் கண்டறிந்து விண்ணப்பிக்கும் செயல்முறையை எளிதாக்குகிறது. இதை ஏன் பயன்படுத்த வேண்டும் என்பதற்கான காரணங்கள் இங்கே:",
          points: [
            "திட்டங்களின் விரிவான தரவுத்தளம்.",
            "பயன்படுத்த எளிதான தேடல் மற்றும் வடிகட்டி விருப்பங்கள்.",
            "விண்ணப்பங்களுக்கான படிப்படியான வழிகாட்டி.",
          ],
          icon: <FaInfoCircle className="text-4xl text-blue-600" />,
        },
        {
          title: "வெற்றிக்கான உதவிக்குறிப்புகள்",
          description: "வெற்றியின் வாய்ப்புகளை அதிகரிக்க இந்த உதவிக்குறிப்புகளைப் பின்பற்றவும்:",
          points: [
            "தகுதி விதிமுறைகளை இரட்டை சரிபார்க்கவும்.",
            "தேவையான அனைத்து ஆவணங்களையும் முன்கூட்டியே சேகரிக்கவும்.",
            "கடைசி நிமிட சிக்கல்களைத் தவிர்க்க விரைவாக விண்ணப்பிக்கவும்.",
          ],
          icon: <FaLightbulb className="text-4xl text-blue-600" />,
        },
        {
          title: "அடிக்கடி கேட்கப்படும் கேள்விகள்",
          description: "இங்கே சில பொதுவான கேள்விகள் மற்றும் பதில்கள் உள்ளன:",
          points: [
            "நான் தகுதியானவனா என்பதை எப்படி அறிவது?",
            "எந்த ஆவணங்கள் தேவை?",
            "நான் பல திட்டங்களுக்கு விண்ணப்பிக்கலாமா?",
          ],
          icon: <FaQuestionCircle className="text-4xl text-blue-600" />,
        },
      ],
      button: "மொழியை மாற்று",
    },
  };

  // Toggle language
  const toggleLanguage = () => {
    if (language === "english") setLanguage("hindi");
    else if (language === "hindi") setLanguage("tamil");
    else setLanguage("english");
  };

  return (
    <div>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-r from-blue-50 to-purple-50 p-10 pt-32">
        {/* Language Toggle Button */}
        <motion.button
          className=" absolute top-32 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700 transition"
          onClick={toggleLanguage}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <FaGlobe />
          <span>{content[language].button}</span>
        </motion.button>

        {/* Page Title */}
        <motion.h1
          className="text-4xl font-bold text-center mb-12 text-gray-800"
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          {content[language].title}
        </motion.h1>

        {/* Steps Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {content[language].steps.map((step, index) => (
            <motion.div
              key={index}
              className="bg-white p-6 rounded-xl shadow-md hover:shadow-md transition-shadow duration-300 text-center"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.3, duration: 0.8 }}
            >
              {/* Step Icon */}
              <motion.div
                className="flex justify-center mb-4"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: index * 0.5, duration: 0.5 }}
              >
                {step.icon}
              </motion.div>

              {/* Step Title */}
              <h2 className="text-2xl font-bold mb-4 text-blue-800">{step.title}</h2>

              {/* Step Description */}
              <p className="text-gray-700">{step.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Additional Sections */}
        <div className="space-y-12">
          {content[language].additionalSections.map((section, index) => (
            <motion.div
              key={index}
              className="bg-white p-8 rounded-xl shadow-md hover:shadow-3xl transition-shadow duration-300"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.3, duration: 0.8 }}
            >
              {/* Section Icon */}
              <motion.div
                className="flex justify-center mb-6"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: index * 0.5, duration: 0.5 }}
              >
                {section.icon}
              </motion.div>

              {/* Section Title */}
              <h2 className="text-2xl font-bold mb-6 text-blue-800 text-center">{section.title}</h2>

              {/* Section Description */}
              <p className="text-gray-700 mb-6 text-center">{section.description}</p>

              {/* Section Points */}
              <ul className="space-y-4">
                {section.points.map((point, i) => (
                  <li key={i} className="flex items-center text-gray-700">
                    <FaList className="mr-2 text-blue-600" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default InfoPage;