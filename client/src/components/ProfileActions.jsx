import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { MessageCircle, UserCheck, UserPlus } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import { fetchUser } from "../features/user/userSlice";
import { fetchConnections } from "../features/connections/connectionSlice";

// Follow / connect / message buttons shown on other people's profiles
const ProfileActions = ({ userId }) => {
  const me = useSelector((state) => state.user.value);
  const { getToken } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const sent = useSelector((state) => state.connections.sentRequests) || [];
  const [requested, setRequested] = useState(false);
  const pending = requested || sent.includes(userId);

  const following = me?.following?.includes(userId);
  const connected = me?.connections?.includes(userId);

  const call = async (url) => {
    try {
      const token = await getToken();
      const { data } = await api.post(url, { id: userId }, { headers: { Authorization: `Bearer ${token}` } });
      if (!data.success) throw new Error(data.message);
      toast.success(data.message);
      dispatch(fetchUser(token));
      dispatch(fetchConnections(token));
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
      return false;
    }
  };

  const base = "flex items-center gap-2 px-4 py-2 rounded-md text-sm transition active:scale-95";

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => call(following ? "/api/user/unfollow" : "/api/user/follow")}
        className={`${base} ${following ? "border border-indigo-600 text-indigo-700" : "bg-indigo-700 text-white"}`}
      >
        {following ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
        {following ? "Following" : "Follow"}
      </button>

      {connected ? (
        <button onClick={() => navigate("/messages/" + userId)} className={`${base} border border-gray-300 text-gray-700`}>
          <MessageCircle className="w-4 h-4" /> Message
        </button>
      ) : (
        <button
          disabled={pending}
          onClick={async () => {
            if (await call("/api/user/connect")) setRequested(true);
          }}
          className={`${base} border border-gray-300 text-gray-700 disabled:opacity-60`}
        >
          {pending ? "Pending" : "Connect"}
        </button>
      )}
    </div>
  );
};

export default ProfileActions;
