import { supabase } from "../supabase.js";

// Every route that touches entries or photos sits behind this. The client
// sends the Supabase access token it got at sign in; this asks Supabase to
// confirm it is still valid and pulls out who it belongs to. submittedBy on
// an entry always comes from here, never from the request body, so a client
// cannot claim to be someone else.
export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Missing auth token." });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }

  req.user = data.user;
  next();
}
