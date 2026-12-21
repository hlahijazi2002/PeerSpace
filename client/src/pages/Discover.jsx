import { useCallback, useEffect, useState } from "react";
import Loading from "../components/Loading";
import UserCard from "../components/UserCard";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import api from "../api/axios.js";

const empty = { input: "", university: "", major: "", year: "" };
const field = "w-full p-2 border border-gray-300 rounded-md bg-white text-sm";

const Discover = () => {
  const [filters, setFilters] = useState(empty);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const { getToken } = useAuth();

  const load = useCallback(
    async (values) => {
      setLoading(true);
      try {
        const { data } = await api.post("/api/user/discover", values, {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        if (data.success) {
          setUsers(data.users);
          setSearched(Object.values(values).some((v) => String(v).trim()));
        } else {
          toast.error(data.message);
        }
      } catch (error) {
        toast.error(error.message);
      }
      setLoading(false);
    },
    [getToken],
  );

  useEffect(() => {
    load(empty);
  }, [load]);

  const bind = (name) => ({
    value: filters[name],
    onChange: (e) => setFilters({ ...filters, [name]: e.target.value }),
    className: field,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    load(filters);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">
          Discover People
        </h1>

        <form
          onSubmit={handleSubmit}
          className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-8"
        >
          <input {...bind("input")} placeholder="Name, skill or interest" />
          <input {...bind("university")} placeholder="University" />
          <input {...bind("major")} placeholder="Major" />
          <select {...bind("year")}>
            <option value="">Any year</option>
            {[1, 2, 3, 4, 5, 6, 7].map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>
          <button className="p-2 rounded-md bg-indigo-600 text-white text-sm">
            Search
          </button>
        </form>

        <h2 className="font-semibold text-slate-700 mb-4">
          {searched ? "Results" : "Suggested for you"}
        </h2>
        {loading ? (
          <Loading height="40vh" />
        ) : users.length === 0 ? (
          <p className="text-slate-500">No users found.</p>
        ) : (
          <div className="flex flex-wrap gap-6">
            {users.map((user) => (
              <UserCard user={user} key={user._id} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Discover;
