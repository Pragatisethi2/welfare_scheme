import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FaArrowRight, 
  FaCheck, 
  FaTimes,
  FaRobot,
  FaUser,
  FaLink,
  FaFileAlt,
  FaQuestionCircle,
  FaGift,
  FaCheckCircle,
  FaChevronRight
} from "react-icons/fa";
import axios from "axios";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const SchemeFormNew = ({ schemeId, schemeTitle, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [suggestedResponses, setSuggestedResponses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [conversationState, setConversationState] = useState({});
  const [activeTab, setActiveTab] = useState("chat");
  const [showDetails, setShowDetails] = useState(false);

  // Initialize conversation
  useEffect(() => {
    sendMessage("Hi");
  }, []);

  const sendMessage = async (message) => {
    setLoading(true);
    
    try {
      // Add user message to chat
      const userMessage = {
        sender: "user",
        text: message,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, userMessage]);

      // Prepare payload for ML backend
      const payload = {
        scheme_id: schemeId.toString(),
        user_message: message,
        conversation_state: conversationState,
        language: "english"
      };

      // Call ML backend
      const response = await axios.post("http://127.0.0.1:8000/chat", payload);
      const botResponse = response.data;
      console.log(response.data)

      // Update conversation state
      setConversationState(botResponse.conversation_state || {});

      // Add bot message to chat
      const botMessage = {
        sender: "bot",
        text: botResponse.message,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, botMessage]);

      // Update suggested responses
      setSuggestedResponses(botResponse.suggested_responses || []);

      // Clear input
      setInputMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
      
      // Add error message to chat
      const errorMessage = {
        sender: "bot",
        text: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputMessage.trim() && !loading) {
      sendMessage(inputMessage);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    sendMessage(suggestion);
  };

  // Extract structured data from conversation state
  const eligibilityCriteria = conversationState.eligibility_criteria || [];
  const applicationSteps = conversationState.application_steps || [];
  const benefits = conversationState.benefits_data?.key_benefits || [];
  const faqs = conversationState.faqs_data || [];
  const documents = conversationState.documents_data || [];
  const links = conversationState.official_links || [];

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
          className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden"
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 text-white">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold">{schemeTitle}</h2>
                <p className="text-blue-100 text-sm">Tamil Nadu Government Scheme</p>
              </div>
              <button 
                onClick={onClose}
                className="text-white/80 hover:text-white transition-colors"
              >
                <FaTimes className="text-xl" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-200">
            <button
              className={`flex-1 py-4 font-medium text-center ${activeTab === "chat" ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-500 hover:text-gray-700"}`}
              onClick={() => setActiveTab("chat")}
            >
              Chat Assistant
            </button>
            <button
              className={`flex-1 py-4 font-medium text-center ${activeTab === "details" ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-500 hover:text-gray-700"}`}
              onClick={() => setActiveTab("details")}
            >
              Scheme Details
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {activeTab === "chat" ? (
              <>
                {/* Chat messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((message, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-xl p-4 ${message.sender === "user" 
                          ? "bg-blue-600 text-white rounded-br-none" 
                          : "bg-gray-100 text-gray-800 rounded-bl-none"}`}
                      >
                        <div className="flex items-center mb-1">
                          {message.sender === "bot" ? (
                            <FaRobot className="mr-2 text-blue-600" />
                          ) : (
                            <FaUser className="mr-2 text-blue-200" />
                          )}
                          <span className="font-medium">
                            {message.sender === "bot" ? "Scheme Assistant" : "You"}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap">{message.text}</p>
                      </div>
                    </motion.div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 text-gray-800 rounded-xl rounded-bl-none p-4 max-w-[80%]">
                        <div className="flex items-center">
                          <FaRobot className="mr-2 text-blue-600" />
                          <span className="font-medium">Scheme Assistant</span>
                        </div>
                        <div className="flex space-x-2 mt-2">
                          <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce"></div>
                          <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                          <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "0.4s" }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Suggested responses */}
                {suggestedResponses.length > 0 && (
                  <div className="px-4 pb-2">
                    <div className="flex flex-wrap gap-2">
                      {suggestedResponses.map((response, index) => (
                        <motion.button
                          key={index}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium hover:bg-blue-200 transition-colors"
                          onClick={() => handleSuggestionClick(response)}
                        >
                          {response}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Input form */}
                <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
                  <div className="flex items-center">
                    <input
                      type="text"
                      className="flex-1 border border-gray-300 rounded-l-lg py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Type your message..."
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      disabled={loading}
                    />
                    <button
                      type="submit"
                      className="bg-blue-600 text-white py-3 px-6 rounded-r-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                      disabled={!inputMessage.trim() || loading}
                    >
                      <FaArrowRight />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-8">
                  {/* Eligibility Criteria */}
                  {eligibilityCriteria.length > 0 && (
                    <div>
                      <div 
                        className="flex items-center justify-between cursor-pointer mb-4"
                        onClick={() => setShowDetails(prev => ({ ...prev, eligibility: !prev.eligibility }))}
                      >
                        <h3 className="text-xl font-bold text-gray-800 flex items-center">
                          <FaCheckCircle className="text-green-500 mr-3" />
                          Eligibility Criteria
                        </h3>
                        <FaChevronRight className={`transition-transform ${showDetails.eligibility ? "transform rotate-90" : ""}`} />
                      </div>
                      {showDetails.eligibility && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="overflow-hidden"
                        >
                          <ul className="space-y-3 pl-10">
                            {eligibilityCriteria.map((criteria, index) => (
                              <li key={index} className="flex items-start">
                                <div className="flex-shrink-0 mt-1 mr-3">
                                  <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                                    {index + 1}
                                  </div>
                                </div>
                                <span className="text-gray-700">{criteria.question}</span>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Application Process */}
                  {applicationSteps.length > 0 && (
                    <div>
                      <div 
                        className="flex items-center justify-between cursor-pointer mb-4"
                        onClick={() => setShowDetails(prev => ({ ...prev, application: !prev.application }))}
                      >
                        <h3 className="text-xl font-bold text-gray-800 flex items-center">
                          <FaCheckCircle className="text-blue-500 mr-3" />
                          Application Process
                        </h3>
                        <FaChevronRight className={`transition-transform ${showDetails.application ? "transform rotate-90" : ""}`} />
                      </div>
                      {showDetails.application && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="overflow-hidden"
                        >
                          <ol className="space-y-4 pl-10">
                            {applicationSteps.map((step, index) => (
                              <li key={index} className="flex">
                                <div className="flex-shrink-0 mr-4">
                                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                                    {index + 1}
                                  </div>
                                </div>
                                <p className="text-gray-700">{step.step}</p>
                              </li>
                            ))}
                          </ol>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Benefits */}
                  {benefits.length > 0 && (
                    <div>
                      <div 
                        className="flex items-center justify-between cursor-pointer mb-4"
                        onClick={() => setShowDetails(prev => ({ ...prev, benefits: !prev.benefits }))}
                      >
                        <h3 className="text-xl font-bold text-gray-800 flex items-center">
                          <FaGift className="text-purple-500 mr-3" />
                          Benefits
                        </h3>
                        <FaChevronRight className={`transition-transform ${showDetails.benefits ? "transform rotate-90" : ""}`} />
                      </div>
                      {showDetails.benefits && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="overflow-hidden"
                        >
                          <ul className="space-y-3 pl-10">
                            {benefits.map((benefit, index) => (
                              <li key={index} className="flex items-start">
                                <div className="flex-shrink-0 mt-1 mr-3">
                                  <div className="w-5 h-5 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
                                    <FaGift className="text-xs" />
                                  </div>
                                </div>
                                <div>
                                  <h4 className="font-medium text-gray-800">{benefit.title}</h4>
                                  {benefit.description && (
                                    <p className="text-gray-600 text-sm mt-1">{benefit.description}</p>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* FAQs */}
                  {faqs.length > 0 && (
                    <div>
                      <div 
                        className="flex items-center justify-between cursor-pointer mb-4"
                        onClick={() => setShowDetails(prev => ({ ...prev, faqs: !prev.faqs }))}
                      >
                        <h3 className="text-xl font-bold text-gray-800 flex items-center">
                          <FaQuestionCircle className="text-yellow-500 mr-3" />
                          Frequently Asked Questions
                        </h3>
                        <FaChevronRight className={`transition-transform ${showDetails.faqs ? "transform rotate-90" : ""}`} />
                      </div>
                      {showDetails.faqs && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-4 pl-10">
                            {faqs.map((faq, index) => (
                              <div key={index} className="border-b border-gray-200 pb-4 last:border-0">
                                <h4 className="font-medium text-gray-800">{faq.question}</h4>
                                <p className="text-gray-600 mt-2">{faq.answer}</p>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Documents Required */}
                  {documents.length > 0 && (
                    <div>
                      <div 
                        className="flex items-center justify-between cursor-pointer mb-4"
                        onClick={() => setShowDetails(prev => ({ ...prev, documents: !prev.documents }))}
                      >
                        <h3 className="text-xl font-bold text-gray-800 flex items-center">
                          <FaFileAlt className="text-red-500 mr-3" />
                          Documents Required
                        </h3>
                        <FaChevronRight className={`transition-transform ${showDetails.documents ? "transform rotate-90" : ""}`} />
                      </div>
                      {showDetails.documents && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="overflow-hidden"
                        >
                          <ul className="space-y-3 pl-10">
                            {documents.map((doc, index) => (
                              <li key={index} className="flex items-start">
                                <div className="flex-shrink-0 mt-1 mr-3">
                                  <div className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                                    <FaFileAlt className="text-xs" />
                                  </div>
                                </div>
                                <div>
                                  <h4 className="font-medium text-gray-800">{doc.name}</h4>
                                  {doc.purpose && (
                                    <p className="text-gray-600 text-sm mt-1">{doc.purpose}</p>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Official Links */}
                  {links.length > 0 && (
                    <div>
                      <div 
                        className="flex items-center justify-between cursor-pointer mb-4"
                        onClick={() => setShowDetails(prev => ({ ...prev, links: !prev.links }))}
                      >
                        <h3 className="text-xl font-bold text-gray-800 flex items-center">
                          <FaLink className="text-green-500 mr-3" />
                          Official Links
                        </h3>
                        <FaChevronRight className={`transition-transform ${showDetails.links ? "transform rotate-90" : ""}`} />
                      </div>
                      {showDetails.links && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="overflow-hidden"
                        >
                          <ul className="space-y-2 pl-10">
                            {links.map((link, index) => (
                              <li key={index} className="flex">
                                <div className="flex-shrink-0 mt-1 mr-3">
                                  <div className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
                                    <FaLink className="text-xs" />
                                  </div>
                                </div>
                                <a 
                                  href={link.includes("http") ? link : `https://${link}`} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline break-all"
                                >
                                  {link}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SchemeFormNew;