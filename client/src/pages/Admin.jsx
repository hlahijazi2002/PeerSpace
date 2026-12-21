import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import api from "../api/axios.js";

const labels = {
  users: "Users",
  banned: "Banned",
  posts: "Posts",
  resources: "Resources",
  projects: "Projects",
  openReports: "Open reports",
};

const Admin = () => {
  const me = useSelector((state) => state.user.value);
  const { getToken } = useAuth();
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);

  const request = useCallback(
    async (config) => {
      try {
        const headers = { Authorization: `Bearer ${await getToken()}` };
        const { data } = await api({ ...config, headers });
        if (!data.success) throw new Error(data.message);
        return data;
      } catch (error) {
        toast.error(error.response?.data?.message || error.message);
        return null;
      }
    },
    [getToken],
  );

  const load = useCallback(async () => {
    const [s, r] = await Promise.all([
      request({ url: "/api/admin/stats" }),
      request({ url: "/api/admin/reports" }),
    ]);
    if (s) setStats(s.stats);
    if (r) setReports(r.reports);
  }, [request]);

  useEffect(() => {
    if (me?.accessRole === "admin") load();
  }, [load, me]);

  if (me?.accessRole !== "admin") return <Navigate to="/" replace />;

  const act = async (url) => {
    const data = await request({ method: "post", url });
    if (data) {
      toast.success(data.message);
      load();
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-slate-900 mb-6">Admin</h1>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
          {Object.entries(labels).map(([key, label]) => (
            <div
              key={key}
              className="bg-white border border-slate-200 rounded-lg p-4"
            >
              <p className="text-2xl font-bold text-indigo-900">{stats[key]}</p>
              <p className="text-sm text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      )}

      <h2 className="font-semibold text-slate-700 mb-4">Open reports</h2>
      {reports.length === 0 ? (
        <p className="text-slate-500">No open reports.</p>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <li
              key={report._id}
              className="bg-white border border-slate-200 rounded-lg p-4 space-y-2"
            >
              <p className="text-sm text-slate-500">
                {report.targetType} · {report.reason} · reported by{" "}
                {report.reporter?.full_name}
              </p>
              <p className="text-sm whitespace-pre-line break-words">
                {report.preview}
              </p>
              {report.details && (
                <p className="text-sm text-slate-600">Note: {report.details}</p>
              )}
              {report.author && (
                <p className="text-sm">
                  Author: {report.author.full_name} (@{report.author.username})
                  {report.author.isBanned && (
                    <span className="text-red-600"> · banned</span>
                  )}
                </p>
              )}
              <div className="flex flex-wrap gap-4 text-sm">
                <button
                  onClick={() =>
                    act(`/api/admin/reports/${report._id}/dismiss`)
                  }
                  className="text-slate-600"
                >
                  Dismiss
                </button>
                {report.targetType !== "user" && (
                  <button
                    onClick={() =>
                      act(`/api/admin/reports/${report._id}/remove`)
                    }
                    className="text-red-600"
                  >
                    Remove content
                  </button>
                )}
                {report.author &&
                  report.author.accessRole !== "admin" &&
                  (report.author.isBanned ? (
                    <button
                      onClick={() =>
                        act(`/api/admin/users/${report.author._id}/unban`)
                      }
                      className="text-green-600"
                    >
                      Unban user
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        act(`/api/admin/users/${report.author._id}/ban`)
                      }
                      className="text-red-600"
                    >
                      Ban user
                    </button>
                  ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Admin;
