
// Root app component that wires React Router route definitions.
import React from "react";
import { BrowserRouter } from "react-router-dom";

import AppRoutes from "./Routes/AppRoutes";
import AppToastHost from "./components/AppToastHost";

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <AppToastHost />
    </BrowserRouter>
  );
}
