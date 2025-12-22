import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProjectPage from "./pages/Projectpage"
import CreatePage from "./pages/Createpage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CreatePage />} />
        <Route path="/project/:id" element={<ProjectPage />} />
      </Routes>
    </BrowserRouter>
  );
}
