import { Box, styled } from "@mui/material";

const WidgetWrapper = styled(Box)(({ theme }) => ({
  padding: "clamp(16px, 2vw, 24px)",
  backgroundColor: theme.palette.background.paper,
  border: "1px solid " + theme.palette.divider,
  borderRadius: 20,
  boxShadow: "0 4px 16px #24175105",
  overflowWrap: "anywhere",
}));

export default WidgetWrapper;
