import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import { setUser } from "../features/user/userSlice";

const field = "w-full p-3 border border-gray-200 rounded-lg bg-white";
const button =
  "w-full p-3 rounded-lg bg-indigo-600 text-white disabled:opacity-50";

const VerifyStudent = () => {
  const user = useSelector((state) => state.user.value);
  const dispatch = useDispatch();
  const { getToken } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const call = async (url, body) => {
    setBusy(true);
    try {
      const { data } = await api.post(url, body, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (!data.success) throw new Error(data.message);
      toast.success(data.message);
      return data;
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const sendCode = async (e) => {
    e.preventDefault();
    if (await call("/api/user/verify/send", { email })) setSent(true);
  };

  const confirm = async (e) => {
    e.preventDefault();
    const data = await call("/api/user/verify/confirm", { code });
    if (data) dispatch(setUser(data.user));
  };

  if (user.isVerified) {
    return (
      <div className="max-w-xl mx-auto p-6 space-y-3">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <BadgeCheck className="text-gold" /> Verified student
        </h1>
        <p className="text-gray-600">
          Your account is verified with your university email.
        </p>
        <Link to="/profile" className="text-indigo-600">
          Back to profile
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">
        Verify your student status
      </h1>
      <p className="text-gray-600 text-sm">
        We send a 6-digit code to your university email. Your email is never
        shown to other users.
      </p>

      <form onSubmit={sendCode} className="space-y-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@university.edu.ps"
          className={field}
        />
        <button disabled={busy} className={button}>
          {sent ? "Send a new code" : "Send code"}
        </button>
      </form>

      {sent && (
        <form onSubmit={confirm} className="space-y-3">
          <input
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6-digit code"
            className={field}
          />
          <button disabled={busy} className={button}>
            Verify
          </button>
        </form>
      )}
    </div>
  );
};

export default VerifyStudent;
