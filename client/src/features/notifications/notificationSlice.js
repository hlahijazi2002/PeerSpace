import { createSlice } from "@reduxjs/toolkit";

const notificationSlice = createSlice({
  name: "notifications",
  initialState: { unread: 0 },
  reducers: {
    setUnread: (state, action) => {
      state.unread = action.payload;
    },
    incrementUnread: (state) => {
      state.unread += 1;
    },
  },
});

export const { setUnread, incrementUnread } = notificationSlice.actions;
export default notificationSlice.reducer;
