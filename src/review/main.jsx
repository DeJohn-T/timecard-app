import React from "react";
import { createRoot } from "react-dom/client";
import ReviewApp from "./ReviewApp.jsx";
import "../index.css";
import "./review.css";

const tg = window.Telegram?.WebApp;
tg?.ready?.();
tg?.expand?.();

createRoot(document.getElementById("root")).render(<ReviewApp />);
