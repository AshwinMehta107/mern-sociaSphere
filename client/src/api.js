export const api = (process.env.REACT_APP_API_URL || "http://localhost:3001").replace(/\/$/, "");

// Leave room for multipart headers and form fields on Vercel.
export const uploadLimit = process.env.NODE_ENV === "production" ? 4 * 1024 * 1024 : Infinity;
