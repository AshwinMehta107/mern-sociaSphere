import { Box } from "@mui/material";
import Brand from "components/Brand";
import Form from "./Form";

export default function LoginPage() {
  return (
    <Box component="main" className="auth" bgcolor="background.paper">
      <section className="hero">
        <Brand />
        <div className="headline">
          Your people.<br /><span>Your world.</span>
        </div>
        <img className="friends" src="/friends.png" alt="" />
      </section>
      <section className="access">
        <Form />
      </section>
    </Box>
  );
}
