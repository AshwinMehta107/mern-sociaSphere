import { api, uploadLimit } from "api";
import { useState } from "react";
import { Alert, Box, Button, IconButton, InputAdornment, TextField, Typography } from "@mui/material";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import AddAPhotoOutlined from "@mui/icons-material/AddAPhotoOutlined";
import { Formik } from "formik";
import * as yup from "yup";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setLogin } from "state";
import Dropzone from "react-dropzone";

const registerSchema = yup.object().shape({
  firstName: yup.string().required("required"),
  lastName: yup.string().required("required"),
  email: yup.string().email("invalid email").required("required"),
  password: yup.string().required("required"),
  location: yup.string().required("required"),
  occupation: yup.string().required("required"),
  picture: yup.mixed().required("required"),
});

const loginSchema = yup.object().shape({
  email: yup.string().email("invalid email").required("required"),
  password: yup.string().required("required"),
});

const initialValuesRegister = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  location: "",
  occupation: "",
  picture: null,
};

const initialValuesLogin = {
  email: "",
  password: "",
};

const Form = () => {
  const [pageType, setPageType] = useState("login");
  const [visible, setVisible] = useState(false);
  const [created, setCreated] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isLogin = pageType === "login";
  const isRegister = pageType === "register";

  const register = async (values, onSubmitProps) => {
    // this allows us to send form info with image
    const formData = new FormData();
    for (let value in values) {
      formData.append(value, values[value]);
    }

    const savedUserResponse = await fetch(
      `${api}/auth/register`,
      {
        method: "POST",
        body: formData,
      }
    );
    const savedUser = await savedUserResponse.json();
    if (!savedUserResponse.ok) {
      onSubmitProps.setStatus(savedUser.msg || "Registration failed.");
      return;
    }
    onSubmitProps.resetForm();
    setCreated(true);
    setVisible(false);
    setPageType("login");
  };

  const login = async (values, onSubmitProps) => {
    const loggedInResponse = await fetch(`${api}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const loggedIn = await loggedInResponse.json();
    if (!loggedInResponse.ok || !loggedIn.token || !loggedIn.user) {
      onSubmitProps.setStatus(loggedIn.msg || "Login failed.");
      return;
    }
    dispatch(setLogin({ user: loggedIn.user, token: loggedIn.token }));
    navigate("/home");
  };

  const handleFormSubmit = async (values, onSubmitProps) => {
    onSubmitProps.setStatus();
    try {
      await (isLogin ? login : register)(values, onSubmitProps);
    } catch {
      onSubmitProps.setStatus("Cannot reach the server. Check that the backend is running on port 3001.");
    }
  };


  return (
    <Formik key={pageType} onSubmit={handleFormSubmit}
      initialValues={isLogin ? initialValuesLogin : initialValuesRegister}
      validationSchema={isLogin ? loginSchema : registerSchema}>
      {({ values, errors, touched, status, isSubmitting, handleSubmit, getFieldProps, setFieldValue }) => {
        const field = (name, label, placeholder, autoComplete, icon) => (
          <div className={icon ? "field" : "half"}>
            <label htmlFor={name}>{label}</label>
            <TextField fullWidth id={name} {...getFieldProps(name)}
              autoComplete={autoComplete} placeholder={placeholder}
              type={name === "password" && !visible ? "password" : name === "email" ? "email" : "text"}
              error={Boolean(touched[name] && errors[name])}
              helperText={touched[name] && errors[name]}
              InputProps={{
                startAdornment: icon && <InputAdornment position="start">{icon}</InputAdornment>,
                endAdornment: name === "password" && (
                  <InputAdornment position="end">
                    <IconButton edge="end" aria-label={visible ? "Hide password" : "Show password"}
                      onClick={() => setVisible(!visible)}>
                      {visible ? <VisibilityOffOutlined fontSize="small"/> : <VisibilityOutlined fontSize="small"/>}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </div>
        );
        return (
          <form onSubmit={handleSubmit} noValidate>
            <h1>{isLogin ? "Welcome back" : "Create account"}</h1>
            <Typography color="text.secondary" mb={isLogin ? 4.5 : 3}>
              {isLogin ? "Sign in to see what your friends are up to." : "Join your friends on SocialSphere."}
            </Typography>
            {created && !status && <Alert severity="success" sx={{ mb: 2 }}>Account created. Sign in to continue.</Alert>}
            <div className="fields" style={{ rowGap: isLogin ? 24 : 14 }}>
              {isRegister && <>
                {field("firstName", "First name", "First name", "given-name")}
                {field("lastName", "Last name", "Last name", "family-name")}
                {field("location", "Location", "Your city", "address-level2")}
                {field("occupation", "Occupation", "Your role", "organization-title")}
              </>}
              {field("email", "Email address", "you@example.com", "email", <MailOutlineRounded fontSize="small"/>)}
              {field("password", "Password", isLogin ? "Enter your password" : "Choose a password",
                isLogin ? "current-password" : "new-password", <LockOutlined fontSize="small"/>)}
              {isRegister && <div className="field">
                <Dropzone accept={{ "image/jpeg": [], "image/png": [] }} multiple={false} maxSize={uploadLimit}
                  onDrop={files => setFieldValue("picture", files[0] || null)}>
                  {({ getRootProps, getInputProps }) => (
                    <Box {...getRootProps()} className="upload" color="primary.main" bgcolor="primary.light">
                      <input {...getInputProps()} />
                      <AddAPhotoOutlined fontSize="small"/>
                      {values.picture?.name || "Add profile photo (JPG or PNG)"}
                    </Box>
                  )}
                </Dropzone>
                {touched.picture && errors.picture && <Typography color="error">Please add a JPG or PNG photo{Number.isFinite(uploadLimit) && " up to 4 MB"}.</Typography>}
              </div>}
            </div>
            {status && <Alert severity="error" sx={{ mt: 2 }}>{status}</Alert>}
            <Button variant="contained" fullWidth type="submit" disabled={isSubmitting}
              endIcon={<ArrowForwardRounded />} sx={{ mt: 3.5, height: 54, fontSize: 16 }}>
              {isSubmitting ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
            </Button>
            <Typography align="center" color="text.secondary" mt={3} fontSize={15}>
              {isLogin ? "Don’t have an account?" : "Already have an account?"}
              <Button disabled={isSubmitting} sx={{ fontSize: 15 }} onClick={() => {
                setCreated(false);
                setVisible(false);
                setPageType(isLogin ? "register" : "login");
              }}>{isLogin ? "Sign up" : "Sign in"}</Button>
            </Typography>
          </form>
        );
      }}
    </Formik>
  );
};

export default Form;
