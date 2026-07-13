import { redirect } from "next/navigation";

// OpenInsight has no marketing landing page — the product is the dashboard.
// The root path sends you straight there; the proxy bounces unauthenticated
// visitors to /login. Everything else is explained in the README.
export default function Home() {
  redirect("/dashboard");
}
