import { api } from "api";
import SearchRounded from "@mui/icons-material/SearchRounded";
import { Alert, Box, InputAdornment, Tab, Tabs, TextField, Typography } from "@mui/material";
import WidgetWrapper from "components/WidgetWrapper";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setPosts } from "state";
import PostWidget from "./PostWidget";

const noBookmarks = [];

export default function PostsWidget({ userId, isProfile = false }) {
  const [status, setStatus] = useState("loading");
  const [view, setView] = useState("latest");
  const [query, setQuery] = useState("");
  const dispatch = useDispatch();
  const posts = useSelector(state => state.posts);
  const token = useSelector(state => state.token);
  const saved = useSelector(state => state.savedByUser[state.user._id] || noBookmarks);

  useEffect(() => {
    const controller = new AbortController();
    const path = isProfile ? "/posts/" + userId + "/posts" : "/posts";
    async function loadPosts() {
      try {
        const response = await fetch(api + path, {
          headers: { Authorization: "Bearer " + token },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Unable to load posts");
        const data = await response.json();
        if (controller.signal.aborted) return;
        dispatch(setPosts({ posts: data }));
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }
    loadPosts();
    return () => controller.abort();
  }, [dispatch, isProfile, token, userId]);

  if (status === "error") return <Alert severity="error">Could not load posts. Please refresh.</Alert>;
  if (status === "loading") return <Typography role="status" mt={3}>Loading posts...</Typography>;

  const ranks = new Map(saved.map((id, index) => [id, index]));
  const search = query.trim().toLowerCase();
  const visible = posts.filter(post => {
    if (isProfile && post.userId !== userId) return false;
    if (view === "photos" && !post.picturePath) return false;
    if (view === "saved" && !ranks.has(post._id)) return false;
    return [post.firstName, post.lastName, post.description, post.location]
      .join(" ").toLowerCase().includes(search);
  }).sort((a, b) => {
    if (view === "saved") return ranks.get(a._id) - ranks.get(b._id);
    const newest = (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
    if (view === "popular") return Object.keys(b.likes).length - Object.keys(a.likes).length || newest;
    return newest;
  });

  return (
    <>
      {!isProfile && (
        <Box mt={3}>
          <TextField type="search" fullWidth size="small" value={query}
            placeholder="Search posts, people or places"
            inputProps={{ "aria-label": "Search feed" }}
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment>,
              sx: { bgcolor: "background.paper", borderRadius: 3 },
            }}
            onChange={event => setQuery(event.target.value)}
          />
          <Tabs value={view} onChange={(_, value) => setView(value)}
            aria-label="Feed view" variant="fullWidth"
            sx={{ mt: 1, borderBottom: 1, borderColor: "divider",
              "& .MuiTab-root": { minWidth: 0, px: 0.5, textTransform: "none", fontWeight: 600 } }}>
            <Tab label="Latest" value="latest" />
            <Tab label="Popular" value="popular" />
            <Tab label="Photos" value="photos" />
            <Tab label="Saved" value="saved" />
          </Tabs>
        </Box>
      )}
      {!visible.length && (
        <WidgetWrapper mt={3} textAlign="center" role="status">
          <Typography variant="h5" mb={1}>
            {search ? "No matching posts" : view === "saved" ? "No saved posts yet"
              : view === "photos" ? "No photos yet" : "No posts yet"}
          </Typography>
          <Typography color="text.secondary">
            {search ? "Try a different name, place or keyword."
              : view === "saved" ? "Tap the bookmark on a post to save it in this browser."
              : isProfile ? "Posts from this profile will appear here." : "Share a photo or write the first post."}
          </Typography>
        </WidgetWrapper>
      )}
      {visible.map(post => (
        <PostWidget key={post._id} postId={post._id} postUserId={post.userId}
          name={[post.firstName, post.lastName].join(" ")} saved={ranks.has(post._id)}
          description={post.description} location={post.location} picturePath={post.picturePath}
          userPicturePath={post.userPicturePath} likes={post.likes} comments={post.comments}
        />
      ))}
    </>
  );
}
