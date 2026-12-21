import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../api/axios.js";
import toast from "react-hot-toast";

const initialState = {
  value: null,
  loading: false,
  error: null,
};

export const fetchUser = createAsyncThunk(
  "user/fetchUser",
  async (token, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/api/user/data", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data.success ? data.user : null;
    } catch (error) {
      console.error("fetchUser error:", error.response?.data || error.message);

      return rejectWithValue(error.response?.data?.message || error.message);
    }
  },
);

export const updateUser = createAsyncThunk(
  "user/update",
  async ({ userData, token }, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/api/user/update", userData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data.success) {
        toast.success(data.message);
        return data.user;
      }

      toast.error(data.message);
      return rejectWithValue(data.message);
    } catch (error) {
      console.error("updateUser error:", error.response?.data || error.message);

      const message = error.response?.data?.message || error.message;

      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

export const updateAcademic = createAsyncThunk(
  "user/academic",
  async ({ info, token }, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/api/user/academic", info, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!data.success) throw new Error(data.message);
      toast.success(data.message);
      return data.user;
    } catch (error) {
      const message = error.response?.data?.message || error.message;
      toast.error(message);
      return rejectWithValue(message);
    }
  },
);

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.value = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.loading = false;
        state.value = action.payload;
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(updateAcademic.fulfilled, (state, action) => {
        state.value = action.payload;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        state.value = action.payload;
      });
  },
});

export const { setUser } = userSlice.actions;
export default userSlice.reducer;
