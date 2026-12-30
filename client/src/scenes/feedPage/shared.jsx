import { Avatar } from "@mui/material";
import { Link } from "react-router-dom";

export const api = "http://localhost:3001";
export const asset = path => path ? api + "/assets/" + encodeURIComponent(path) : undefined;
export const fullName = user => [user.firstName, user.lastName].join(" ");
export const topics = ["UI/UX", "Music", "Cooking", "Hiking"];
export const pictures = post => post.pictures?.length ? post.pictures : [post.picturePath].filter(Boolean);

export function request(token) {
  return async (path, method = "GET", data, signal) => {
    const upload = data instanceof FormData;
    const headers = { Authorization: "Bearer " + token };
    if (data && !upload) headers["Content-Type"] = "application/json";
    const result = await fetch(api + path, {
      method, headers, signal, body: upload ? data : JSON.stringify(data),
    });
    if (!result.ok) throw new Error("Request failed");
    return result.json();
  };
}

export function Face({ person, size = 44 }) {
  return <Avatar src={asset(person.userId ? person.userPicturePath : person.picturePath)}
    sx={{ width: size, height: size, bgcolor: "#ffb49c", color: "#341b2a", fontSize: size / 2.6 }}>
    {person.firstName?.[0]}
  </Avatar>;
}

export function Person({ person, detail, size }) {
  return <Link className="ss-person" to={"/profile/" + (person.userId || person._id)}>
    <Face person={person} size={size} />
    <span>{fullName(person)}{detail && <small>{detail}</small>}</span>
  </Link>;
}
