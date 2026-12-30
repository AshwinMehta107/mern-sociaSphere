export const themeSettings = (mode) => {
  const dark = mode === "dark";
  const paper = dark ? "#211f30" : "#fff";
  const ink = dark ? "#f6f5ff" : "#201c34";
  const muted = dark ? "#bcb8d1" : "#69657d";
  return {
    palette: {
      mode,
      primary: dark
        ? { main: "#b39aff", light: "#383056", dark: "#d9cdff", contrastText: "#18152a" }
        : { main: "#6441e9", light: "#efeaff", dark: "#5032c7", contrastText: "#fff" },
      background: { default: dark ? "#151420" : "#f6f6fb", paper, alt: paper },
      divider: dark ? "#383548" : "#e8e6f0",
      text: { primary: ink, secondary: muted },
      neutral: { dark: ink, main: ink, medium: muted, mediumMain: muted, light: dark ? "#302e42" : "#f5f4fa" },
    },
    typography: {
      fontFamily: '"Segoe UI", Arial, sans-serif',
      fontSize: 14,
      h4: { fontSize: 20, fontWeight: 700 },
      h5: { fontSize: 17, fontWeight: 700 },
      button: { fontWeight: 650, textTransform: "none" },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiOutlinedInput: { styleOverrides: {
        root: { fontSize: 15, background: paper },
        notchedOutline: { borderColor: dark ? "#514d65" : "#dcdbe7" },
        input: { paddingBlock: 15 },
      } },
    },
  };
};
