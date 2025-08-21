import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import SchemeLibrary from "./pages/SchemeLibrary";
import SchemeResults from "./pages/SchemeResults";
import InfoPage from "./pages/InfoPage";
import SchemeDetails from "./pages/SchemeDetails"
function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/info" element={<InfoPage />} />
        <Route path="/scheme/:schemeId" element={<SchemeDetails />} />
        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/schemes" element={<SchemeLibrary />} />
          <Route path="/results" element={<SchemeResults />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
