import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { uploadLimit } from "api";
import Heart from "@mui/icons-material/FavoriteRounded";
import Comment from "@mui/icons-material/ChatRounded";
import Bookmark from "@mui/icons-material/BookmarkRounded";
import Outline from "@mui/icons-material/BookmarkBorderRounded";
import More from "@mui/icons-material/MoreVertRounded";
import Image from "@mui/icons-material/ImageRounded";
import Smile from "@mui/icons-material/EmojiEmotionsRounded";
import Globe from "@mui/icons-material/PublicRounded";
import { Menu, MenuItem } from "@mui/material";
import { Link } from "react-router-dom";
import { setPost, toggleSaved } from "state";
import { asset, Face, Person, pictures } from "./shared";

const emojis = ["🔥", "😍", "😱", "😂", "❤️"];
function age(date) {
  const mins = Math.floor((Date.now() - Date.parse(date)) / 60000);
  if (!Number.isFinite(mins)) return "";
  if (mins < 1) return "Just now";
  if (mins < 60) return mins + "m ago";
  if (mins < 1440) return Math.floor(mins / 60) + "h ago";
  return new Date(date).toLocaleDateString();
}

export function PostCard({ post, saved, call, fail, show }) {
  const dispatch = useDispatch();
  const me = useSelector(s => s.user._id);
  const [menu, setMenu] = useState(null);
  const [reacting, setReacting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const { _id, description, likes = {}, comments = [], reactions = {} } = post;
  const photos = pictures(post);
  async function change(action, data) {
    setBusy(true);
    try {
      const updated = await call("/posts/" + _id + "/" + action, action === "comments" ? "POST" : "PATCH", data);
      dispatch(setPost({ post: updated }));
      if (action === "comments") setText("");
    } catch { fail(); } finally { setBusy(false); }
  }
  function save() { dispatch(toggleSaved(_id)); setMenu(null); }
  return <article className="ss-card">
    <div className="ss-row">
      <Person person={post} detail={[age(post.createdAt), post.location].filter(Boolean).join(" · ")}/>
      <button className="ss-round" aria-label="Post options" onClick={e => setMenu(e.currentTarget)}><More/></button>
      <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem component={Link} to={"/profile/" + post.userId}>View profile</MenuItem>
        <MenuItem onClick={save}>{saved ? "Remove from saved" : "Save post"}</MenuItem>
      </Menu>
    </div>
    {description && <p>{description}</p>}
    {!!photos.length && <div className={"ss-gallery count-" + photos.length}>
      {photos.map((src, index) => <button key={index} onClick={() => show({ items: photos.map(src => ({ src, post })), index })}>
        <img loading="lazy" src={asset(src)} alt={"Open photo " + (index + 1)}/>
      </button>)}
    </div>}
    <footer>
      <button className={likes[me] ? "liked" : ""} disabled={busy} aria-label={likes[me] ? "Unlike" : "Like"} onClick={() => change("like", { userId: me })}>
        <Heart/>{Object.keys(likes).length} <span>Like</span>
      </button>
      <button aria-label="Toggle comments" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><Comment/>{comments.length} <span>Comment</span></button>
      <button aria-label="Save post" aria-pressed={saved} onClick={save}>{saved ? <Bookmark/> : <Outline/>}</button>
      <div className="ss-reactions">
        {reacting && <div>{emojis.map(emoji => <button key={emoji} disabled={busy}
          aria-pressed={reactions[me] === emoji} onClick={() => {
            change("reaction", { emoji: reactions[me] === emoji ? "" : emoji }); setReacting(false);
          }}>{emoji}</button>)}</div>}
        <button aria-expanded={reacting} onClick={() => setReacting(!reacting)}>
          {reactions[me] || Object.values(reactions)[0] || "🔥"} {Object.keys(reactions).length || "React"}
        </button>
      </div>
    </footer>
    {expanded && <div className="ss-comments">
      {comments.map((comment, i) => <p key={i}>{comment}</p>)}
      <form onSubmit={e => { e.preventDefault(); change("comments", { text }); }}>
        <input placeholder="Write a comment" aria-label="Write a comment" maxLength={500} value={text} onChange={e => setText(e.target.value)}/>
        <button className="ss-pill" disabled={busy || !text.trim()}>Post</button>
      </form>
    </div>}
  </article>;
}

function Preview({ file, remove }) {
  const [src, setSrc] = useState();
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <button type="button" aria-label={"Remove " + file.name} onClick={remove}><img src={src} alt=""/> ×</button>;
}

export function Composer({ user, topic, call, fail, onPosted }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const input = useRef();
  async function send(e) {
    e.preventDefault();
    const form = new FormData();
    form.append("description", (topic ? "#" + topic + " " : "") + text.trim());
    files.forEach(file => form.append("picture", file));
    setBusy(true);
    try {
      const data = await call("/posts", "POST", form);
      setText(""); setFiles([]); setPicker(false); setError(""); onPosted(data);
    } catch { fail(); } finally { setBusy(false); }
  }
  return <form className="ss-compose" onSubmit={send}>
    {error && <small role="alert">{error}</small>}
    <div className="ss-previews">{files.map((file, i) => <Preview key={i} file={file} remove={() => setFiles(files.filter(f => f !== file))}/>)}</div>
    <div className="ss-input"><Face person={user} size={32}/>
      <textarea rows={1} aria-label="Share something" placeholder={topic ? "Post in #" + topic : "Share something"}
        value={text} disabled={busy} onChange={e => setText(e.target.value)}/>
      <button type="button" aria-label="Add emoji" onClick={() => setPicker(!picker)}><Smile/></button>
    </div>
    {picker && <div className="ss-row">{emojis.map(emoji => <button type="button" key={emoji} onClick={() => { setText(text + emoji); setPicker(false); }}>{emoji}</button>)}</div>}
    <div className="ss-controls">
      <input hidden type="file" ref={input} id="ss-files" accept="image/png,image/jpeg" multiple onChange={e => {
        const next = [...files, ...e.target.files];
        e.target.value = "";
        if (next.length > 3 || next.reduce((total, f) => total + f.size, 0) > uploadLimit ||
            next.some(f => !["image/jpeg", "image/png"].includes(f.type) || f.size > 8388608)) {
          setError("Choose up to 3 PNG or JPEG photos, " + (Number.isFinite(uploadLimit) ? "4 MB total." : "8 MB each.")); return;
        }
        setFiles(next); setError("");
      }}/>
      <button type="button" disabled={busy} onClick={() => input.current.click()}><Image/>Image {files.length ? files.length + "/3" : ""}</button>
      <span><Globe/>{topic ? "#" + topic : "Public"}</span>
      <button className="ss-pill" disabled={busy || (!text.trim() && !files.length)}>{busy ? "Sending…" : "Send"}</button>
    </div>
  </form>;
}

export function Chat({ person, user, call, fail, back }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef();
  const loaded = useRef(false);
  const path = "/users/" + person._id + "/messages";
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const data = await call(path, "GET", undefined, controller.signal);
        if (controller.signal.aborted) return;
        loaded.current = true;
        setMessages(previous => previous.length === data.length && previous.every((m, i) => m._id === data[i]._id)
          ? previous : data);
      } catch { if (!controller.signal.aborted) fail(); }
    }
    if (!busy && !loaded.current) load();
    const timer = !busy && setInterval(load, 8000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [path, call, fail, busy]);
  useEffect(() => { list.current.scrollTop = list.current.scrollHeight; }, [messages.length]);
  async function send(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const message = await call(path, "POST", { text });
      setMessages(prev => [...prev, message]); setText("");
    } catch { fail(); } finally { setBusy(false); }
  }
  return <>
    <button onClick={back}>← All people</button>
    <div className="ss-chat" ref={list}>
      {messages.map(m => <p key={m._id} className={m.sender === user._id ? "mine" : ""}>{m.text}</p>)}
    </div>
    <form onSubmit={send}>
      <input aria-label="Message" placeholder="Message" maxLength={1000} disabled={busy} value={text} onChange={e => setText(e.target.value)}/>
      <button className="ss-pill" disabled={busy || !text.trim()}>Send</button>
    </form>
  </>;
}
