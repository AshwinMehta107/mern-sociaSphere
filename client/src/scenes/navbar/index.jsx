import { Box, Button, IconButton, Tooltip, useTheme } from "@mui/material";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import DynamicFeedRounded from "@mui/icons-material/DynamicFeedRounded";
import { useDispatch, useSelector } from "react-redux";
import { setMode, setLogout } from "state";
import { Link, NavLink } from "react-router-dom";
import Brand from "components/Brand";
import UserImage from "components/UserImage";

export default function Navbar() {
  const dispatch = useDispatch();
  const user = useSelector(state => state.user);
  const dark = useTheme().palette.mode === "dark";
  return (
    <Box component="header" bgcolor="background.paper" position="sticky" top={0} zIndex={10}
      sx={{ borderBottom: 1, borderColor: "divider" }}>
      <Box component="nav" display="flex" flexWrap="wrap" alignItems="center" maxWidth={1320} mx="auto"
        sx={{ p: { xs: "12px", sm: "16px 32px" }, gap: { xs: 0, sm: 1 } }}>
        <Link to="/home" style={{ marginRight: "auto", color: "inherit", textDecoration: "none", display: "flex" }}>
          <Brand />
        </Link>
        <Box display="flex" gap={1} sx={{
          order: { xs: 1, sm: 0 }, width: { xs: "100%", sm: "auto" }, mt: { xs: 1, sm: 0 },
          "& a": { flex: 1, px: 2, color: "text.secondary" },
          "& a.active": { bgcolor: "primary.light", color: "primary.dark" },
        }}>
          <Button component={NavLink} to="/feed" startIcon={<DynamicFeedRounded />}>Feed</Button>
        </Box>
        <Tooltip title={dark ? "Light mode" : "Dark mode"}>
          <IconButton onClick={() => dispatch(setMode())}>
            {dark ? <LightModeOutlined/> : <DarkModeOutlined/>}
          </IconButton>
        </Tooltip>
        <Tooltip title="My profile">
          <IconButton component={Link} to={"/profile/" + user._id} sx={{ p: "4px" }}>
            <UserImage image={user.picturePath} size="34px"/>
          </IconButton>
        </Tooltip>
        <Tooltip title="Sign out">
          <IconButton onClick={() => dispatch(setLogout())}><LogoutRounded/></IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
