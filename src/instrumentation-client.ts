import { initBotId } from "botid/client/core";

initBotId({
  protect: [
    { path: "/api/bookings", method: "POST" },
    { path: "/api/admin/login", method: "POST" },
    { path: "/api/admin/forgot-password", method: "POST" },
    { path: "/api/admin/activate", method: "POST" },
    { path: "/api/admin/password", method: "POST" },
    { path: "/api/newsletter", method: "POST" },
  ],
});
