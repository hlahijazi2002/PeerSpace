import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import { Bell, ShieldCheck } from "lucide-react";
import { menuItemsData } from "../assets/assets";

const MenuItems = ({ setSideBarOpen }) => {
  const user = useSelector((state) => state.user.value);

  const unread = useSelector((state) => state.notifications.unread);
  const items = [
    ...menuItemsData,
    { to: "/notifications", label: "Notifications", Icon: Bell },
    ...(user?.accessRole === "admin" ? [{ to: "/admin", label: "Admin", Icon: ShieldCheck }] : []),
  ];

  return (
    <div className="px-6 text-grey-600 space-y-1 font-medium  ">
      {items.map(({ to, label, Icon }) => {
        const targetPath =
          to === "/profile" && user?._id ? `/profile/${user._id}` : to;
        return (
          <NavLink
            key={to}
            to={targetPath}
            end={to === "/"}
            onClick={() => {
              setSideBarOpen(false);
            }}
            className={({ isActive }) =>
              `px-3.5 py-2 flex items-center gap-3 rounded-xl ${isActive ? "bg-indigo-50 text-indigo-700 " : "hover:bg-gray-50"}`
            }
          >
            <Icon className="w-5 h-5" />
            {label}
            {to === "/notifications" && unread > 0 && (
              <span className="ml-auto rounded-full bg-gold px-2 text-xs font-semibold text-white">
                {unread}
              </span>
            )}
          </NavLink>
        );
      })}
    </div>
  );
};

export default MenuItems;
