import { Route, Routes } from "react-router-dom";
import Feed from "./pages/Feed";
import Messages from "./pages/Messages";
import Connections from "./pages/Connections";
import CreatePost from "./pages/CreatePost";
import Profile from "./pages/Profile";
import Layout from "./pages/Layout";
import Chat from "./pages/Chat";
import Discover from "./pages/Discover";
import Login from "./pages/Login";
import Onboarding from "./pages/Onboarding";
import Resources from "./pages/Resources";
import Projects from "./pages/Projects";
import Admin from "./pages/Admin";
import Notifications from "./pages/Notifications";
import VerifyStudent from "./pages/VerifyStudent";
import { useUser, useAuth } from "@clerk/clerk-react";
import { Toaster } from "react-hot-toast";
import "./index.css";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { fetchUser } from "./features/user/userSlice";
import { fetchConnections } from "./features/connections/connectionSlice";

const App = () => {
  const { user } = useUser();
  const { getToken } = useAuth();
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchData = async () => {
      console.log("1. user:", user?.id);
      if (!user) return;
      try {
        const token = await getToken();
        console.log("2. token:", Boolean(token));
        dispatch(fetchUser(token));
        dispatch(fetchConnections(token));
        console.log("3. request sent");
      } catch (error) {
        console.error("getToken failed:", error);
      }
    };
    fetchData();
  }, [user, getToken, dispatch]);

  return (
    <>
      <Toaster />
      <Routes>
        <Route path="/" element={!user ? <Login /> : <Layout />}>
          <Route index element={<Feed />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:userId" element={<Chat />} />
          <Route path="connections" element={<Connections />} />
          <Route path="discover" element={<Discover />} />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/:profileId" element={<Profile />} />
          <Route path="onboarding" element={<Onboarding />} />
          <Route path="resources" element={<Resources />} />
          <Route path="projects" element={<Projects />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="verify" element={<VerifyStudent />} />
          <Route path="admin" element={<Admin />} />
          <Route path="create-post" element={<CreatePost />} />
        </Route>
      </Routes>
    </>
  );
};

export default App;
