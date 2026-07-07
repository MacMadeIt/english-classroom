import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";

import LoginScene from "./scenes/Login/LoginScene";
import SignupScene from "./scenes/Signup/SignupScene";
import ClassroomLayout from "./scenes/Classroom/ClassroomLayout";
import WhiteboardScene from "./scenes/Classroom/WhiteboardScene";
import LeftWallScene from "./scenes/Classroom/LeftWallScene";
import RightWallScene from "./scenes/Classroom/RightWallScene";
import BackWallScene from "./scenes/Classroom/BackWallScene";
import DeskScene from "./scenes/Classroom/DeskScene";
import SettingsScene from "./scenes/Settings/SettingsScene";
import ParentDashboardScene from "./scenes/ParentDashboard/ParentDashboardScene";
import TeacherClassesScene from "./scenes/TeacherClasses/TeacherClassesScene";
import JoinClassScene from "./scenes/JoinClass/JoinClassScene";
import SchoolDashboardScene from "./scenes/SchoolDashboard/SchoolDashboardScene";
import GameLibraryScene from "./scenes/GameLibrary/GameLibraryScene";
import GameBuilderScene from "./scenes/GameBuilder/GameBuilderScene";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginScene />} />
          <Route path="/signup" element={<SignupScene />} />

          <Route
            path="/classroom"
            element={
              <ProtectedRoute>
                <ClassroomLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<WhiteboardScene />} />
            <Route path="right" element={<RightWallScene />} />
            <Route path="back" element={<BackWallScene />} />
            <Route path="left" element={<LeftWallScene />} />
            <Route path="desk" element={<DeskScene />} />
          </Route>

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsScene />
              </ProtectedRoute>
            }
          />

          <Route
            path="/parent"
            element={
              <ProtectedRoute>
                <ParentDashboardScene />
              </ProtectedRoute>
            }
          />

          <Route
            path="/teacher/classes"
            element={
              <ProtectedRoute>
                <TeacherClassesScene />
              </ProtectedRoute>
            }
          />

          <Route
            path="/join-class"
            element={
              <ProtectedRoute>
                <JoinClassScene />
              </ProtectedRoute>
            }
          />

          <Route
            path="/school"
            element={
              <ProtectedRoute>
                <SchoolDashboardScene />
              </ProtectedRoute>
            }
          />

          <Route
            path="/teacher/games"
            element={
              <ProtectedRoute>
                <GameLibraryScene />
              </ProtectedRoute>
            }
          />

          <Route
            path="/teacher/games/new"
            element={
              <ProtectedRoute>
                <GameBuilderScene />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
