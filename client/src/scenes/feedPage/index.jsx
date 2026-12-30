import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Alert, Dialog, DialogContent, DialogTitle, IconButton, Snackbar } from "@mui/material";
import Feed from "@mui/icons-material/DynamicFeedRounded";
import Mail from "@mui/icons-material/EmailRounded";
import Forum from "@mui/icons-material/ForumRounded";
import Group from "@mui/icons-material/PeopleAltRounded";
import Photo from "@mui/icons-material/PhotoLibraryRounded";
import Gear from "@mui/icons-material/SettingsRounded";
import Bookmark from "@mui/icons-material/BookmarkRounded";
import Close from "@mui/icons-material/CloseRounded";
import Search from "@mui/icons-material/SearchRounded";
import { setFriends, setLogout, setMode, setPosts } from "state";
import { asset, Face, fullName, Person, pictures, request, topics } from "./shared";
import { Chat, Composer, PostCard } from "./Interactions";
import "./feed.css";

const links = [
  ["News Feed", Feed], ["Messages", Mail], ["Forums", Forum], ["Friends", Group],
  ["Media", Photo], ["Saved", Bookmark], ["Settings", Gear],
];
const empty = [];
const time = p => Date.parse(p.createdAt) || 0;

export default function FeedPage() {
  const dispatch = useDispatch();
  const user = useSelector(s => s.user);
  const token = useSelector(s => s.token);
  const mode = useSelector(s => s.mode);
  const posts = useSelector(s => s.posts);
  const savedByUser = useSelector(s => s.savedByUser);
  const call = useMemo(() => request(token), [token]);
  const [people, setPeople] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [view, setView] = useState("Recents");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [panel, setPanel] = useState("");
  const [chat, setChat] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [busy, setBusy] = useState(false);
  const saved = savedByUser[user._id] || empty;
  const friendIds = new Set((user.friends || []).map(f => f._id || f));
  const friends = people.filter(p => friendIds.has(p._id));
  const suggestions = people.filter(p => !friendIds.has(p._id));
  const fail = useCallback(() => setError("Something went wrong. Please try again."), []);

  useEffect(() => {
    const controller = new AbortController();
    const get = path => call(path, "GET", undefined, controller.signal);
    get("/posts").then(data => {
      if (controller.signal.aborted) return;
      dispatch(setPosts({ posts: data }));
      setStatus("ready");
    }).catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    Promise.all([get("/users"), get("/users/" + user._id + "/friends")])
      .then(([users, list]) => {
        if (controller.signal.aborted) return;
        setPeople(users);
        dispatch(setFriends({ friends: list }));
      }).catch(() => { if (!controller.signal.aborted) fail(); });
    return () => controller.abort();
  }, [call, dispatch, user._id, fail]);

  async function toggleFriend(id) {
    setBusy(true);
    try {
      const list = await call("/users/" + user._id + "/" + id, "PATCH");
      dispatch(setFriends({ friends: list }));
    } catch { fail(); } finally { setBusy(false); }
  }

  const feed = status === "ready" ? [...posts].sort((a, b) => time(b) - time(a)) : [];
  const stories = feed.filter(p => pictures(p).length).slice(0, 8);
  const topic = topics.includes(view) ? view : "";
  const visible = feed.filter(p => {
    if (view === "Friends" && !friendIds.has(p.userId)) return false;
    if (view === "Media" && !pictures(p).length) return false;
    if (view === "Saved" && !saved.includes(p._id)) return false;
    if (topic && !p.description?.toLowerCase().includes(topic.toLowerCase())) return false;
    return [fullName(p), p.description, p.location].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  if (view === "Popular") visible.sort((a, b) => Object.keys(b.likes || {}).length - Object.keys(a.likes || {}).length);
  if (view === "Saved") visible.sort((a, b) => saved.indexOf(a._id) - saved.indexOf(b._id));
  function select(next) {
    setView(next);
    setPanel("");
    setQuery("");
    setSearching(false);
    document.scrollingElement?.scrollTo?.(0, 0);
  }
  function open(label) {
    if (["News Feed", "Media", "Saved"].includes(label)) select(label === "News Feed" ? "Recents" : label);
    else { setChat(null); setPanel(label); }
  }
  const active = panel || (topic ? "Forums" : ["Media", "Saved", "Friends"].includes(view) ? view : "News Feed");
  const directory = panel === "Friends" ? friends : panel === "Suggestions" ? suggestions : people;
  const topicButtons = <div className="ss-topics">{topics.map((t, i) =>
    <button key={t} onClick={() => select(t)}><span aria-hidden="true">{["✎", "♫", "♨", "▲"][i]}</span>{t}</button>
  )}</div>;
  const row = (p, messaging = false) => <div className="ss-row" key={p._id}>
    <Person person={p} />
    {messaging ?
      <button className="ss-pill" onClick={() => setChat(p)}>Chat</button> :
      <button className="ss-pill" disabled={busy} onClick={() => toggleFriend(p._id)}>
        {friendIds.has(p._id) ? "Remove" : "Add friend"}
      </button>}
  </div>;
  return <div className={"ss-page " + mode}>
    <div className="ss-shell">
      <aside className="ss-left">
        <Link className="ss-me" to={"/profile/" + user._id}>
          <div className="ss-portrait"><img src="/mark.svg" alt="SocialSphere"/><Face person={user} size={86}/></div>
          <strong>{fullName(user)}</strong><small>{user.occupation || user.location || "My profile"}</small>
        </Link>
        <nav aria-label="Dashboard">{links.map(([label, Icon]) =>
          <button key={label} title={label} aria-label={label} aria-pressed={active === label} onClick={() => open(label)}>
            <Icon fontSize="small" /><span>{label}</span>
            {label === "Friends" && <b>{friendIds.size}</b>}
            {label === "Saved" && saved.length > 0 && <b>{saved.length}</b>}
          </button>)}</nav>
        <button className="ss-promo" onClick={() => open("Suggestions")}>
          <img src="/mark.svg" alt="" />
          {people.slice(0, 3).map(p => <Face key={p._id} person={p} size={40}/>)}
          <strong>Find your circle</strong><small>Explore SocialSphere</small>
        </button>
      </aside>

      <main className="ss-center">
        <header className="ss-heading">
          <h1>{topic || (["Media", "Saved"].includes(view) ? view : "Feeds")}</h1>
          {["Recents", "Friends", "Popular"].map(t => <button key={t} aria-pressed={view === t} onClick={() => select(t)}>{t}</button>)}
          <button aria-label="Search posts" aria-expanded={searching} onClick={() => { setSearching(!searching); setQuery(""); }}><Search fontSize="small"/></button>
        </header>
        {searching && <input className="ss-search" autoFocus type="search" aria-label="Search feed" placeholder="Search posts, people or places" value={query} onChange={e => setQuery(e.target.value)} />}
        {status === "loading" && <div className="ss-empty" role="status">Loading posts…</div>}
        {status === "error" && <Alert severity="error" action={<button onClick={() => window.location.reload()}>Retry</button>}>Could not load posts.</Alert>}
        {status === "ready" && !visible.length && <div className="ss-empty">
          <Feed sx={{ fontSize: 42 }}/><h2>{query ? "No matching posts" : view === "Saved" ? "No saved posts yet" : topic ? "Start the discussion" : "No posts yet"}</h2>
          <p>{query ? "Try another search." : view === "Saved" ? "Bookmark posts to find them here." : topic ? "Your post will include #" + topic : view === "Friends" ? "Add friends to see their posts here." : "Share a moment below."}</p>
        </div>}
        {visible.map(p => <PostCard key={p._id} post={p} saved={saved.includes(p._id)} call={call} fail={fail} show={setViewer} />)}
        <Composer user={user} topic={topic} call={call} fail={fail} onPosted={data => {
          dispatch(setPosts({ posts: data })); setStatus("ready"); select(topic || "Recents");
        }}/>
      </main>

      <aside className="ss-right">
        <section><h2>Stories</h2>
          <div className="ss-stories">
            {stories.slice(0, 2).map((p, i) => <button key={p._id} onClick={() => setViewer({ items: stories.map(s => ({ post: s, src: pictures(s)[0] })), index: i })}>
              <img alt="" src={asset(pictures(p)[0])}/><span><Face person={p} size={22}/>{p.firstName}</span>
            </button>)}
            {stories.length < 2 && <button className="ss-add" onClick={() => document.getElementById("ss-files").click()}>＋<strong>Share photo</strong></button>}
          </div>
        </section>
        <section><h2>Suggestions</h2>
          {suggestions.slice(0, 3).map(p => row(p))}
          {!suggestions.length && <small>No new suggestions yet.</small>}
          <button className="ss-more" onClick={() => open("People")}>See all</button>
        </section>
        <section><h2>Recommendations</h2>{topicButtons}</section>
      </aside>
      {people.slice(0, 2).map(p => <Link key={p._id} className="ss-floating" aria-label={fullName(p)} to={"/profile/" + p._id}>
        <Face person={p} size={64}/>
      </Link>)}
    </div>

    <Dialog open={!!panel} onClose={() => setPanel("")} fullWidth maxWidth="xs">
      <DialogTitle>{chat && panel === "Messages" ? fullName(chat) : panel}
        <IconButton aria-label="Close" sx={{ float: "right" }} onClick={() => setPanel("")}><Close/></IconButton>
      </DialogTitle>
      <DialogContent className={"ss-panel " + mode}>
        {panel === "Settings" ? <div className="ss-actions">
          <button onClick={() => dispatch(setMode())}>Switch to {mode === "light" ? "dark" : "light"} mode</button>
          <Link to={"/profile/" + user._id}>My profile</Link>
          <button onClick={() => dispatch(setLogout())}>Sign out</button>
        </div> : panel === "Forums" ? topicButtons : panel === "Messages" && chat ?
          <Chat key={chat._id} person={chat} user={user} call={call} fail={fail} back={() => setChat(null)} /> :
          <>
            {panel === "Friends" && <button className="ss-pill" onClick={() => select("Friends")}>View friends’ posts</button>}
            {directory.map(p => row(p, panel === "Messages"))}
            {!directory.length && <p>No people here yet.</p>}
          </>}
      </DialogContent>
    </Dialog>
    <Dialog open={!!viewer} onClose={() => setViewer(null)} maxWidth="md">
      {viewer && <DialogContent className={"ss-panel " + mode}>
        <div className="ss-row"><Person person={viewer.items[viewer.index].post}/>
          <IconButton aria-label="Close photo" onClick={() => setViewer(null)}><Close/></IconButton></div>
        <img className="ss-large" src={asset(viewer.items[viewer.index].src)} alt="Post detail"/>
        {viewer.items.length > 1 && <div className="ss-row">
          <button disabled={!viewer.index} onClick={() => setViewer({ ...viewer, index: viewer.index - 1 })}>Previous</button>
          {viewer.index + 1} / {viewer.items.length}
          <button disabled={viewer.index === viewer.items.length - 1} onClick={() => setViewer({ ...viewer, index: viewer.index + 1 })}>Next</button>
        </div>}
      </DialogContent>}
    </Dialog>
    <Snackbar open={!!error} autoHideDuration={4000} message={error} onClose={() => setError("")}/>
  </div>;
}
