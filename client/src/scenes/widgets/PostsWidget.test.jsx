import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { ThemeProvider, createTheme } from "@mui/material";
import { MemoryRouter } from "react-router-dom";
import { themeSettings } from "theme";
import reducer, { setLogin, setLogout, toggleSaved } from "state";
import FeedPage from "scenes/feedPage";

const login = id => setLogin({ user: { _id: id, friends: [] }, token: "test" });

test("bookmarks stay separate when accounts change", () => {
  const store = configureStore({ reducer });
  store.dispatch(login("one"));
  store.dispatch(toggleSaved("post"));
  store.dispatch(setLogout());
  store.dispatch(login("two"));
  store.dispatch(toggleSaved("other"));
  expect(store.getState().savedByUser).toEqual({ one: ["post"], two: ["other"] });
});

test("opens photos, adds comments, reacts and sends a message", async () => {
  const store = configureStore({ reducer });
  store.dispatch(login("one"));
  const person = { _id: "two", firstName: "Asha", lastName: "Roy" };
  const post = { ...person, _id: "post", userId: "two", pictures: ["1.jpg", "2.jpg"], description: "Photos" };
  const original = global.fetch;
  const messages = [{ _id: "previous", sender: "two", text: "Hi there" }];
  global.fetch = async (url, opts) => {
    const body = opts.body && JSON.parse(opts.body);
    let data = [];
    if (url.endsWith("/posts")) data = [post];
    if (url.endsWith("/users")) data = [person];
    if (url.endsWith("/comments")) data = { ...post, comments: [body.text] };
    if (url.endsWith("/reaction")) data = { ...post, reactions: { one: body.emoji } };
    if (url.endsWith("/messages")) {
      if (body) messages.push({ _id: "m", sender: "one", text: body.text });
      data = body ? messages[1] : [...messages];
    }
    return { ok: true, json: async () => data };
  };
  try {
    render(<Provider store={store}><MemoryRouter><FeedPage /></MemoryRouter></Provider>);
    fireEvent.click(await screen.findByAltText("Open photo 1"));
    fireEvent.click(screen.getByText("Next"));
    expect(screen.getByAltText("Post detail").src).toMatch(/2.jpg$/);
    fireEvent.click(screen.getByLabelText("Close photo"));
    await waitFor(() => expect(screen.queryByAltText("Post detail")).toBeNull());
    fireEvent.click(screen.getByLabelText("Toggle comments"));
    fireEvent.change(screen.getByLabelText("Write a comment"), { target: { value: "Nice shot" } });
    fireEvent.click(screen.getByText("Post"));
    expect(await screen.findByText("Nice shot")).toBeTruthy();
    fireEvent.click(screen.getByText(/React/));
    fireEvent.click(screen.getByText("😍"));
    await waitFor(() => expect(store.getState().posts[0].reactions).toEqual({ one: "😍" }));
    fireEvent.click(screen.getByLabelText("Messages"));
    fireEvent.click(screen.getByText("Chat"));
    expect(await screen.findByText("Hi there")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Hello" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Hello")).toBeTruthy();
  } finally { global.fetch = original; }
});

test("sorts, searches, saves and removes posts", async () => {
  const store = configureStore({ reducer });
  store.dispatch(login("one"));
  const base = { userId: "one", comments: [], firstName: "Asha", lastName: "Roy" };
  const original = global.fetch;
  global.fetch = async url => ({ ok: true, json: async () => url.includes("/users") ? [] : [
    { ...base, _id: "a", picturePath: "photo.jpg", description: "First post", createdAt: "2025-01-01", likes: { two: true } },
    { ...base, _id: "b", description: "Second post", createdAt: "2025-01-02", likes: {}, location: "Delhi" },
  ] });
  try {
    render(<Provider store={store}><MemoryRouter initialEntries={["/feed"]}>
      <ThemeProvider theme={createTheme(themeSettings("light"))}>
        <FeedPage />
      </ThemeProvider>
    </MemoryRouter></Provider>);
    const order = () => screen.getAllByText(/^(First|Second) post$/).map(el => el.textContent);
    expect(screen.getByLabelText("Share something")).toBeTruthy();
    await screen.findByText("First post");
    expect(order()).toEqual(["Second post", "First post"]);
    fireEvent.click(screen.getByText("Media"));
    expect(order()).toEqual(["First post"]);
    fireEvent.click(screen.getByText("Popular"));
    expect(order()).toEqual(["First post", "Second post"]);
    fireEvent.click(screen.getByLabelText("Search posts"));
    const input = screen.getByLabelText("Search feed");
    fireEvent.change(input, { target: { value: "delhi" } });
    expect(order()).toEqual(["Second post"]);
    fireEvent.click(screen.getByLabelText("Save post"));
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.click(screen.getByText("Saved"));
    expect(order()).toEqual(["Second post"]);
    fireEvent.click(screen.getByLabelText("Save post"));
    expect(screen.getByText("No saved posts yet")).toBeTruthy();
  } finally {
    global.fetch = original;
  }
});
