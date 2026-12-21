import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import Loading from "../components/Loading";
import ReportButton from "../components/ReportButton";

const field = "w-full p-2 border border-gray-300 rounded-md bg-white text-sm";
const button =
  "py-2 px-4 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-50";

const Projects = () => {
  const me = useSelector((state) => state.user.value);
  const { getToken } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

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
    const data = await request({ url: "/api/project" });
    if (data) setProjects(data.projects);
    setLoading(false);
  }, [request]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (config) => {
    const data = await request(config);
    if (data) {
      toast.success(data.message);
      load();
    }
    return data;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const { title, description, skills } = Object.fromEntries(
      new FormData(form),
    );
    const data = await act({
      method: "post",
      url: "/api/project",
      data: { title, description, skills: skills.split(/[,،]/) },
    });
    if (data) form.reset();
  };

  const respond = (id, memberId, accept) =>
    act({
      method: "post",
      url: `/api/project/${id}/respond`,
      data: { memberId, accept },
    });

  const name = (user) => (
    <Link to={`/profile/${user._id}`} className="text-indigo-600">
      {user.full_name}
    </Link>
  );

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-slate-900 mb-6">Projects</h1>

      <form onSubmit={handleSubmit} className="space-y-3 mb-8">
        <input
          name="title"
          placeholder="Project title"
          required
          maxLength={150}
          className={field}
        />
        <textarea
          name="description"
          placeholder="Description"
          required
          maxLength={1000}
          rows={3}
          className={field}
        />
        <input
          name="skills"
          placeholder="Required skills (comma separated)"
          className={field}
        />
        <button className={button}>Publish project</button>
      </form>

      {loading ? (
        <Loading height="30vh" />
      ) : projects.length === 0 ? (
        <p className="text-slate-500">No projects yet.</p>
      ) : (
        <ul className="space-y-4">
          {projects.map((project) => {
            const isOwner = project.owner?._id === me._id;
            const isMember = project.members.some((u) => u._id === me._id);
            return (
              <li
                key={project._id}
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold">{project.title}</h2>
                  {!isOwner && <ReportButton type="project" id={project._id} />}
                </div>
                <p className="text-sm text-slate-500">
                  By {project.owner && name(project.owner)}
                </p>
                <p className="text-sm whitespace-pre-line">
                  {project.description}
                </p>
                <p className="text-xs text-indigo-700">
                  {project.skills.join(" · ")}
                </p>
                {project.members.length > 0 && (
                  <p className="text-sm">
                    Members:{" "}
                    {project.members.map((u) => (
                      <span key={u._id} className="me-2">
                        {name(u)}
                      </span>
                    ))}
                  </p>
                )}

                {project.requests.map((u) => (
                  <div key={u._id} className="flex items-center gap-3 text-sm">
                    {name(u)} wants to join
                    <button
                      onClick={() => respond(project._id, u._id, true)}
                      className="text-green-600"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => respond(project._id, u._id, false)}
                      className="text-red-600"
                    >
                      Reject
                    </button>
                  </div>
                ))}

                {isOwner ? (
                  <button
                    onClick={() =>
                      act({
                        method: "delete",
                        url: `/api/project/${project._id}`,
                      })
                    }
                    className="text-red-600 text-sm"
                  >
                    Delete project
                  </button>
                ) : (
                  <button
                    disabled={isMember || project.requested}
                    onClick={() =>
                      act({
                        method: "post",
                        url: `/api/project/${project._id}/join`,
                      })
                    }
                    className={button}
                  >
                    {isMember
                      ? "Member"
                      : project.requested
                        ? "Request sent"
                        : "Ask to join"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default Projects;
