import { Navigate, Route, Routes } from "react-router-dom";
import { AuthPage } from "./pages/AuthPage";
import { FamilySetupPage } from "./pages/FamilySetupPage";
import { DashboardPage } from "./pages/DashboardPage";
import { TasksPage } from "./pages/TasksPage";
import { ActivityPage } from "./pages/ActivityPage";
import { useSession } from "./hooks/useSession";
import { useFamily } from "./hooks/useFamily";
import { LoadingScreen } from "./components/LoadingScreen";

const AuthedApp = () => {
  const { family, loading } = useFamily();

  if (loading) {
    return <LoadingScreen message="Loading your family..." />;
  }

  return (
    <Routes>
      <Route path="/family" element={<FamilySetupPage />} />
      <Route
        path="/dashboard"
        element={family ? <DashboardPage /> : <Navigate to="/family" replace />}
      />
      <Route
        path="/tasks"
        element={family ? <TasksPage /> : <Navigate to="/family" replace />}
      />
      <Route
        path="/activity"
        element={family ? <ActivityPage /> : <Navigate to="/family" replace />}
      />
      <Route path="/" element={<Navigate to={family ? "/dashboard" : "/family"} replace />} />
      <Route path="*" element={<Navigate to={family ? "/dashboard" : "/family"} replace />} />
    </Routes>
  );
};

const App = () => {
  const { session, loading } = useSession();

  if (loading) {
    return <LoadingScreen message="Checking your session..." />;
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    );
  }

  return <AuthedApp />;
};

export default App;