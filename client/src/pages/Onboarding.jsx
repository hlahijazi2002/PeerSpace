import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { updateAcademic } from "../features/user/userSlice";

const field = "w-full p-3 border border-gray-200 rounded-lg bg-white";
const toList = (text) =>
  text
    .split(/[,،]/)
    .map((v) => v.trim())
    .filter(Boolean);

const Onboarding = () => {
  const user = useSelector((state) => state.user.value);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const [saving, setSaving] = useState(false);
  const [firstTime] = useState(!user.university);
  const [form, setForm] = useState({
    role: user.role || "student",
    university: user.university || "",
    major: user.major || "",
    year: user.year || "",
    skills: user.skills?.join(", ") || "",
    interests: user.interests?.join(", ") || "",
  });

  const bind = (name) => ({
    id: name,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    className: field,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const info = {
      ...form,
      skills: toList(form.skills),
      interests: toList(form.interests),
    };
    const token = await getToken();
    const result = await dispatch(updateAcademic({ info, token }));
    setSaving(false);
    if (updateAcademic.fulfilled.match(result)) navigate(firstTime ? "/" : "/profile");
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">
        Your academic profile
      </h1>

      <label className="block text-sm" htmlFor="role">
        I am a
      </label>
      <select {...bind("role")}>
        <option value="student">Student</option>
        <option value="graduate">Graduate</option>
      </select>

      <label className="block text-sm" htmlFor="university">
        University
      </label>
      <input {...bind("university")} required maxLength={100} />

      <label className="block text-sm" htmlFor="major">
        Major
      </label>
      <input {...bind("major")} required maxLength={100} />

      {form.role === "student" && (
        <>
          <label className="block text-sm" htmlFor="year">
            Study year
          </label>
          <select {...bind("year")} required>
            <option value="">Select</option>
            {[1, 2, 3, 4, 5, 6, 7].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </>
      )}

      <label className="block text-sm" htmlFor="skills">
        Skills (comma separated)
      </label>
      <input {...bind("skills")} placeholder="React, UI design" />

      <label className="block text-sm" htmlFor="interests">
        Interests (comma separated)
      </label>
      <input {...bind("interests")} placeholder="AI, Cybersecurity" />

      <button
        disabled={saving}
        className="w-full p-3 rounded-lg bg-indigo-600 text-white disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save"}
      </button>
    </form>
  );
};

export default Onboarding;
