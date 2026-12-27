import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { useSelector } from "react-redux";
import { Bookmark, Star } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import Loading from "../components/Loading";
import ReportButton from "../components/ReportButton";

const field = "w-full p-2 border border-gray-300 rounded-md bg-white text-sm";
const button =
  "p-2 px-4 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-50";

const Resources = () => {
  const me = useSelector((state) => state.user.value);
  const { getToken } = useAuth();
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("new");
  const [savedOnly, setSavedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  const load = useCallback(
    async (text, order, onlySaved) => {
      const data = await request({
        url: "/api/resource",
        params: { search: text, sort: order, saved: onlySaved ? "1" : "" },
      });
      if (data) setResources(data.resources);
      setLoading(false);
    },
    [request],
  );

  useEffect(() => {
    load(search, sort, savedOnly);
    // search text is applied only on submit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, sort, savedOnly]);

  const reload = () => load(search, sort, savedOnly);

  const handleUpload = async (e) => {
    e.preventDefault();
    const form = e.target;
    const file = new FormData(form).get("file");
    if (!file || file.type !== "application/pdf") {
      return toast.error("Only PDF files are allowed.");
    }
    if (file.size > 4 * 1024 * 1024) {
      return toast.error("File size must not exceed 4 MB.");
    }
    setSaving(true);
    const data = await request({
      method: "post",
      url: "/api/resource",
      data: new FormData(form),
    });
    setSaving(false);
    if (data) {
      toast.success(data.message);
      form.reset();
      reload();
    }
  };

  const act = async (config) => {
    if (await request(config)) reload();
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-slate-900 mb-6">
        Academic Resources
      </h1>

      <form onSubmit={handleUpload} className="grid sm:grid-cols-2 gap-3 mb-8">
        <input
          name="title"
          placeholder="Title"
          required
          maxLength={150}
          className={field}
        />
        <input
          name="course"
          placeholder="Course"
          required
          maxLength={100}
          className={field}
        />
        <select name="type" className={field}>
          <option value="summary">Summary</option>
          <option value="exam">Exam</option>
          <option value="slides">Slides</option>
          <option value="other">Other</option>
        </select>
        <input
          name="file"
          type="file"
          accept="application/pdf"
          required
          className={field}
        />
        <button disabled={saving} className={button}>
          {saving ? "Uploading..." : "Upload PDF (max 4 MB)"}
        </button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          reload();
        }}
        className="flex flex-wrap gap-3 mb-4"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title or course"
          className={`${field} flex-1 min-w-48`}
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className={`${field} w-auto`}
        >
          <option value="new">Newest</option>
          <option value="top">Top rated</option>
        </select>
        <button
          type="button"
          onClick={() => setSavedOnly(!savedOnly)}
          className={`${field} w-auto ${savedOnly ? "border-indigo-600 text-indigo-700" : ""}`}
        >
          Saved only
        </button>
        <button className={button}>Search</button>
      </form>

      {loading ? (
        <Loading height="30vh" />
      ) : resources.length === 0 ? (
        <p className="text-slate-500">
          {savedOnly ? "Nothing saved yet." : "No resources yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {resources.map((item) => {
            const own = item.user?._id === me._id;
            return (
              <li
                key={item._id}
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{item.title}</p>
                    <p className="text-sm text-slate-500">
                      {item.course} · {item.type} · {item.user?.full_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-sm shrink-0">
                    <button
                      onClick={() =>
                        act({
                          method: "post",
                          url: `/api/resource/${item._id}/save`,
                        })
                      }
                      aria-label={item.saved ? "Remove from saved" : "Save"}
                      title={item.saved ? "Remove from saved" : "Save"}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${item.saved ? "fill-gold text-gold" : "text-gray-500"}`}
                      />
                    </button>
                    <a
                      href={item.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600"
                    >
                      Open
                    </a>
                    {own ? (
                      <button
                        onClick={() =>
                          act({
                            method: "delete",
                            url: `/api/resource/${item._id}`,
                          })
                        }
                        className="text-red-600"
                      >
                        Delete
                      </button>
                    ) : (
                      <ReportButton type="resource" id={item._id} />
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span
                    className="flex"
                    role={own ? undefined : "group"}
                    aria-label="Rating"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        disabled={own}
                        aria-label={`${n} stars`}
                        onClick={() =>
                          act({
                            method: "post",
                            url: `/api/resource/${item._id}/rate`,
                            data: { value: n },
                          })
                        }
                      >
                        <Star
                          className={`w-4 h-4 ${n <= (item.myRating || Math.round(item.average)) ? "fill-gold text-gold" : "text-gray-300"}`}
                        />
                      </button>
                    ))}
                  </span>
                  <span>
                    {item.ratingsCount
                      ? `${item.average} (${item.ratingsCount})`
                      : "No ratings yet"}
                    {item.savesCount > 0 && ` · ${item.savesCount} saved`}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default Resources;
