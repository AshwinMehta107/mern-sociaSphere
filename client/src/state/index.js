import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  mode: "light",
  user: null,
  token: null,
  posts: [],
  savedByUser: {},
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    toggleSaved: (state, { payload: postId }) => {
      const userId = state.user._id;
      const saved = state.savedByUser[userId] || [];
      state.savedByUser[userId] = saved.includes(postId)
        ? saved.filter(id => id !== postId)
        : [postId, ...saved];
    },
    setMode: (state) => {
      state.mode = state.mode === "light" ? "dark" : "light";
    },
    setLogin: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
    },
    setLogout: (state) => {
      state.user = null;
      state.token = null;
    },
    setFriends: (state, action) => {
      if (state.user) {
        state.user.friends = action.payload.friends;
      } else {
        console.error("user friends non-existent :(");
      }
    },
    setPosts: (state, action) => {
      state.posts = action.payload.posts;
    },
    setPost: (state, action) => {
      const updatedPosts = state.posts.map((post) => {
        if (post._id === action.payload.post._id) return action.payload.post;
        return post;
      });
      state.posts = updatedPosts;
    },
  },
});

export const { setMode, setLogin, setLogout, setFriends, setPosts, setPost, toggleSaved } =
  authSlice.actions;
export default authSlice.reducer;
