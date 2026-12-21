import { useState } from "react";
import { Flag } from "lucide-react";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import api from "../api/axios.js";

const reasons = [
  ["spam", "Spam"],
  ["inappropriate", "Inappropriate"],
  ["harassment", "Harassment"],
  ["copyright", "Copyright"],
  ["other", "Other"],
];

const ReportButton = ({ type, id }) => {
  const { getToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");

  const send = async () => {
    try {
      const { data } = await api.post(
        "/api/report",
        { targetType: type, targetId: id, reason, details },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );
      if (!data.success) throw new Error(data.message);
      toast.success(data.message);
      setOpen(false);
      setDetails("");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        title="Report"
        aria-label="Report"
        className="flex items-center gap-1 text-gray-500 hover:text-red-600"
      >
        <Flag className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-60 space-y-2 rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded border border-gray-300 p-1.5 text-sm"
          >
            {reasons.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Details (optional)"
            className="w-full rounded border border-gray-300 p-1.5 text-sm"
          />
          <div className="flex justify-end gap-3 text-sm">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-gray-500"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={send}
              className="text-red-600 font-medium"
            >
              Send report
            </button>
          </div>
        </div>
      )}
    </span>
  );
};

export default ReportButton;
