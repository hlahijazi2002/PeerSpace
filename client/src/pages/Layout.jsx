import { useState } from "react";
import { Outlet, Navigate, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Loading from "../components/Loading";
import SideBar from "../components/SideBar";
import useNotificationSocket from "../hooks/useNotificationSocket";
import { useSelector } from "react-redux";
import { useClerk } from "@clerk/react";

function Layout() {
  const user = useSelector((state) => state.user.value);
  const loading = useSelector((state) => state.user.loading);
  const error = useSelector((state) => state.user.error);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { pathname } = useLocation();
  const { signOut } = useClerk();

  useNotificationSocket(Boolean(user?._id));

  if (loading) {
    return <Loading />;
  }

  if (error && /suspended/i.test(String(error))) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-xl font-semibold text-gray-900">Account suspended</p>
        <p className="text-gray-600 text-sm max-w-sm">
          Your account has been suspended by an administrator. Please contact the PeerSpace team if you think this is a mistake.
        </p>
        <button onClick={() => signOut()} className="px-4 py-2 rounded-lg bg-indigo-700 text-white">
          Sign out
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-red-600 font-medium">Failed to load user data.</p>
        <p className="text-gray-600 text-sm text-center">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!user) {
    return <Loading />;
  }

  if (!user.university && pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <div className="w-full flex sticky top-0">
      <SideBar sideBarOpen={sidebarOpen} setSideBarOpen={setSidebarOpen} />

      <div className="flex-1 bg-slate-50 h-screen overflow-y-auto">
        <Outlet />
      </div>

      <div className="md:hidden">
        {sidebarOpen ? (
          <X
            className="absolute top-3 right-3 p-2 z-50 bg-white rounded-md shadow w-10 text-gray-600 h-10"
            onClick={() => setSidebarOpen(false)}
          />
        ) : (
          <Menu
            className="absolute top-3 right-3 p-2 z-50 bg-white rounded-md shadow w-10 h-10 text-gray-600"
            onClick={() => setSidebarOpen(true)}
          />
        )}
      </div>
    </div>
  );
}

export default Layout;
