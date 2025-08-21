import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { FaSearch, FaHandshake, FaUserCheck } from "react-icons/fa"; // Cool icons from react-icons
import video from "../../public/video.mp4";
import Navbar from "../components/Navbar";

const Home = () => {
  return (
    <>
      <Navbar />
      <motion.div
        className="h-screen flex flex-col items-center justify-center text-center overflow-hidden relative"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.5 }}
      >
        {/* Background Video */}
        <video
          autoPlay
          loop
          muted
          className="absolute top-0 left-0 w-full h-full object-cover z-0"
        >
          <source src="https://videos.pexels.com/video-files/4474358/4474358-hd_1920_1080_30fps.mp4" type="video/mp4" />
        </video>

        {/* Overlay */}
        <div className="absolute top-0 left-0 w-full h-full bg-black/50 z-10"></div>

        {/* Content */}
        <div className="relative z-20 px-4">
          <motion.h1
            className="text-5xl font-extrabold mb-5 text-white"
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 1 }}
          >
            Welcome to Government Scheme Navigator
          </motion.h1>

          <motion.p
            className="text-lg mb-8 text-white max-w-2xl mx-auto"
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8, duration: 1 }}
          >
            Discover Government Scehemes for You
          </motion.p>

          {/* Feature Icons */}
          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 1 }}
          >
            <div className="flex flex-col items-center p-6 bg-white/10 backdrop-blur-sm rounded-lg shadow-lg">
              <FaSearch className="text-4xl text-white mb-4" />
              <span className="text-white text-lg font-semibold">Search Schemes</span>
              <p className="text-white text-sm mt-2">
                Quickly find schemes that match your needs.
              </p>
            </div>
            <div className="flex flex-col items-center p-6 bg-white/10 backdrop-blur-sm rounded-lg shadow-lg">
              <FaHandshake className="text-4xl text-white mb-4" />
              <span className="text-white text-lg font-semibold">Eligibility Check</span>
              <p className="text-white text-sm mt-2">
                Check if you qualify for the schemes.
              </p>
            </div>
            <div className="flex flex-col items-center p-6 bg-white/10 backdrop-blur-sm rounded-lg shadow-lg">
              <FaUserCheck className="text-4xl text-white mb-4" />
              <span className="text-white text-lg font-semibold">Apply Online</span>
              <p className="text-white text-sm mt-2">
                Apply for schemes seamlessly online.
              </p>
            </div>
          </motion.div>

          {/* CTA Button */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 1.5, duration: 0.5 }}
          >
            <Link
              to="/schemes"
              className="bg-white w-fit justify-self-center text-blue-600 px-8 py-3 rounded-lg font-bold hover:bg-blue-50 transition flex items-center justify-center space-x-2"
            >
              <span>Browse Schemes</span>
              <FaSearch className="text-lg" />
            </Link>
          </motion.div>
        </div>

        {/* Footer Section */}
        <motion.footer
          className="absolute bottom-0 w-full py-4 bg-black bg-opacity-50 text-white z-20"
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 2, duration: 1 }}
        >
          <p className="text-sm">
            © 2023 Tamil Nadu Scheme Navigator. All rights reserved.
          </p>
        </motion.footer>
      </motion.div>
    </>
  );
};

export default Home;