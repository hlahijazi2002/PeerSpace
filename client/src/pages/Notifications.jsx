import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useAuth } from "@clerk/react";
import moment from "moment";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import Loading from "../components/Loading";
import { setUnread } from "../features/notifications/notificationSlice.js";
import { notificationText } from "../utils/notificationText.js";

const Notifications = () => {
  const dispatch = useDispatch();
  const { getToken } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const headers = { Authorization: `Bearer ${await getToken()}` };
        const { data } = await api.get("/api/notification", { headers });
        if (!data.success) throw new Error(data.message);
        setItems(data.notifications);
        if (data.unread > 0) {
          await api.post("/api/notification/read-all", {}, { headers });
          dispatch(setUnread(0));
        }
      } catch (error) {
        toast.error(error.message);
      }
      setLoading(false);
    };
    load();
  }, [getToken, dispatch]);

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-slate-900 mb-6">Notifications</h1>
      {loading ? (
        <Loading height="30vh" />
      ) : items.length === 0 ? (
        <p className="text-slate-500">No notifications yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item._id}>
              <Link
                to={item.link}
                className={`flex items-center gap-3 rounded-lg border p-3 ${
                  item.read
                    ? "bg-white border-slate-200"
                    : "bg-indigo-50 border-indigo-200"
                }`}
              >
                <img
                  src={item.actor?.profile_picture}
                  alt=""
                  className="w-10 h-10 rounded-full bg-slate-200"
                />
                <div className="text-sm">
                  <p>
                    <span className="font-semibold">
                      {item.actor?.full_name}
                    </span>{" "}
                    {notificationText[item.type]}
                  </p>
                  <p className="text-xs text-slate-500">
                    {moment(item.createdAt).fromNow()}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Notifications;
