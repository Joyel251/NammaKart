import "dotenv/config";

import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cors from "cors";
import bodyParser from "body-parser";
import { createClient } from "@supabase/supabase-js";

// Basic process-level error handlers for better diagnostics
process.on("unhandledRejection", (reason) => {
	console.error("[unhandledRejection]", reason);
});
process.on("uncaughtException", (err) => {
	console.error("[uncaughtException]", err);
});

const app = express();
app.use(cors());
app.use(bodyParser.json());

// JWT Secret Key
const JWT_SECRET = (process.env.JWT_SECRET || "").trim();

// Supabase config
const SUPABASE_URL = (process.env.SUPABASE_URL || "").trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
	console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment");
	process.exit(1);
}
if (!JWT_SECRET) {
	console.error("Missing JWT_SECRET in environment");
	process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
console.log("Supabase URL:", SUPABASE_URL);

// Warn if the provided key looks like an anon key instead of a service role key
try {
	if (typeof SUPABASE_SERVICE_ROLE_KEY === "string" && SUPABASE_SERVICE_ROLE_KEY.split(".").length === 3) {
		const payloadPart = SUPABASE_SERVICE_ROLE_KEY.split(".")[1];
		const json = JSON.parse(Buffer.from(payloadPart, "base64").toString("utf8"));
		if (json?.role && json.role !== "service_role") {
			console.warn(
				`⚠️ Supabase key role appears to be "${json.role}". For server-side inserts/updates, use the service role key.`
			);
		}
	}
} catch (_) {
	// ignore decoding issues
}

// ---------- AUTH MIDDLEWARE ----------
const authMiddleware = (req, res, next) => {
	try {
		const authHeader = req.headers["authorization"] || "";
		const parts = authHeader.split(" ");
		if (parts.length !== 2 || parts[0] !== "Bearer") {
			return res.status(401).json({ message: "Missing or invalid Authorization header" });
		}
		const token = parts[1];
		const decoded = jwt.verify(token, JWT_SECRET);
		req.user = { id: decoded.id, role: decoded.role };
		return next();
	} catch (err) {
		return res.status(401).json({ message: "Invalid or expired token" });
	}
};

// ---------- REGISTER API ----------
app.post("/register", async (req, res) => {
	const { name, email, password, phone, role, location, is_disabled } = req.body;

	try {
		// Email required for non-artisan roles
		if (role !== "artisan" && (!email || String(email).trim() === "")) {
			return res.status(400).json({ message: "Email is required for this role" });
		}

		// Check if email already exists (only if provided)
		if (email) {
			const { data: existingUser, error: existingError } = await supabase
				.from("users")
				.select("email")
				.eq("email", email)
				.maybeSingle();
			if (existingError) {
				console.error(existingError);
				return res.status(500).json({ message: "Database error" });
			}
			if (existingUser) {
				return res.status(400).json({ message: "Email already registered" });
			}
		}

		// Hash password
		const hashedPassword = await bcrypt.hash(password, 10);

		// Normalize is_disabled to boolean
		const disabled = typeof is_disabled === "boolean"
			? is_disabled
			: ["yes", "true", "1"].includes(String(is_disabled).toLowerCase());

		// Insert user and return created row
		const { data: createdUser, error: insertError } = await supabase
			.from("users")
			.insert([
				{
					name,
					email: email || null,
					password_hash: hashedPassword,
					phone,
					role,
					location,
					is_disabled: disabled,
					created_at: new Date().toISOString()
				}
			])
			.select("user_id, role, name, email")
			.single();

		if (insertError) {
			console.error(insertError);
			return res.status(500).json({ message: "Database error" });
		}

		// Auto-create artisan profile for artisans
		if (createdUser && createdUser.role === "artisan") {
			const { error: profileError } = await supabase
				.from("artisan_profile")
				.insert([
					{
						artisan_id: createdUser.user_id
					}
				]);
			if (profileError) {
				console.error("Failed to create artisan_profile:", profileError);
				// Do not fail the whole request; user account was created successfully
			}
		}

		// Create JWT token so client can go straight to profile completion
		const token = jwt.sign(
			{ id: createdUser.user_id, role: createdUser.role },
			JWT_SECRET,
			{ expiresIn: "1h" }
		);

		res.json({ message: "User registered successfully", user_id: createdUser?.user_id, role: createdUser?.role, token });
	} catch (err) {
		console.error("/register error:", err?.stack || err);
		if (err?.cause) console.error("cause:", err.cause);
		res.status(500).json({ message: "Server error" });
	}
});

// ---------- LOGIN API ----------
app.post("/login", async (req, res) => {
	const { email, phone, password } = req.body;

	try {
		// Get user by email or phone
		let user = null;
		let error = null;
		if (email) {
			const resp = await supabase
				.from("users")
				.select("*")
				.eq("email", email)
				.order("created_at", { ascending: false })
				.limit(1)
		.maybeSingle();
			user = resp.data;
			error = resp.error;
		} else if (phone) {
			const resp = await supabase
				.from("users")
				.select("*")
				.eq("phone", phone)
				.order("created_at", { ascending: false })
				.limit(1)
		.maybeSingle();
			user = resp.data;
			error = resp.error;
		} else {
			return res.status(400).json({ message: "Email or phone is required" });
		}

	if (error && error.code !== "PGRST116") {
			console.error(error);
			return res.status(500).json({ message: "Database error" });
		}
	if (!user) {
			return res.status(401).json({ message: "Invalid email or password" });
		}

		// Check password
		const isMatch = await bcrypt.compare(password, user.password_hash);
		if (!isMatch) {
			return res.status(401).json({ message: "Invalid email or password" });
		}

		// Create JWT token
		const token = jwt.sign(
			{ id: user.id ?? user.user_id, role: user.role },
			JWT_SECRET,
			{ expiresIn: "1h" }
		);

		res.json({
			token,
			role: user.role,
			name: user.name
		});
	} catch (err) {
		console.error("/login error:", err?.stack || err);
		if (err?.cause) console.error("cause:", err.cause);
		res.status(500).json({ message: "Server error" });
	}
});

// ---------- UPDATE CURRENT USER PROFILE ----------
app.put("/me", authMiddleware, async (req, res) => {
	try {
		const userId = req.user.id;
		const { name, phone, location, profile_image } = req.body;

		const fields = { name, phone, location, profile_image };
		// Remove undefined to avoid wiping fields
		Object.keys(fields).forEach((k) => fields[k] === undefined && delete fields[k]);

		const { data, error } = await supabase
			.from("users")
			.update(fields)
			.eq("user_id", userId)
			.select("user_id, name, email, role, phone, location, profile_image, is_disabled, created_at, updated_at")
			.single();

		if (error) {
			console.error(error);
			return res.status(500).json({ message: "Database error" });
		}

		return res.json({ user: data });
	} catch (err) {
		console.error("PUT /me error:", err?.stack || err);
		if (err?.cause) console.error("cause:", err.cause);
		return res.status(500).json({ message: "Server error" });
	}
});

// ---------- CURRENT USER + PROFILE ----------
app.get("/me", authMiddleware, async (req, res) => {
	try {
		const userId = req.user.id;
		const { data: user, error: userError } = await supabase
			.from("users")
			.select("user_id, name, email, role, phone, location, profile_image, is_disabled, created_at, updated_at")
			.eq("user_id", userId)
			.maybeSingle();
		if (userError) {
			console.error(userError);
			return res.status(500).json({ message: "Database error" });
		}

		let artisanProfile = null;
		if (user?.role === "artisan") {
			const { data: profile, error: profileError } = await supabase
				.from("artisan_profile")
				.select("artisan_id, artisan_type, bio, skills, shop_name, rating")
				.eq("artisan_id", userId)
				.maybeSingle();
			if (profileError) {
				console.error(profileError);
			}
			artisanProfile = profile || null;
		}

		return res.json({ user, artisan_profile: artisanProfile });
	} catch (err) {
		console.error("GET /me error:", err?.stack || err);
		if (err?.cause) console.error("cause:", err.cause);
		return res.status(500).json({ message: "Server error" });
	}
});

// ---------- UPSERT ARTISAN PROFILE ----------
app.put("/artisan/profile", authMiddleware, async (req, res) => {
	try {
		const userId = req.user.id;
		const { artisan_type, bio, skills, shop_name } = req.body;

		const { data: updated, error: updateError } = await supabase
			.from("artisan_profile")
			.update({ artisan_type, bio, skills, shop_name })
			.eq("artisan_id", userId)
			.select("artisan_id, artisan_type, bio, skills, shop_name, rating");

		if (updateError) {
			console.error(updateError);
			return res.status(500).json({ message: "Database error" });
		}

		if (updated && updated.length > 0) {
			return res.json({ artisan_profile: updated[0] });
		}

		const { data: inserted, error: insertError } = await supabase
			.from("artisan_profile")
			.insert([{ artisan_id: userId, artisan_type, bio, skills, shop_name }])
			.select("artisan_id, artisan_type, bio, skills, shop_name, rating")
			.single();

		if (insertError) {
			console.error(insertError);
			return res.status(500).json({ message: "Database error" });
		}

		return res.json({ artisan_profile: inserted });
	} catch (err) {
		console.error("PUT /artisan/profile error:", err?.stack || err);
		if (err?.cause) console.error("cause:", err.cause);
		return res.status(500).json({ message: "Server error" });
	}
});

// Simple health check that probes Supabase connectivity and RLS status without leaking data
app.get("/health", async (_req, res) => {
	try {
		// Lightweight HEAD-like request using count+head
		const { error } = await supabase
			.from("users")
			.select("user_id", { count: "exact", head: true })
			.limit(1);

		if (error) {
			return res.status(500).json({ ok: false, supabase: "error", details: error.message });
		}
		return res.json({ ok: true, supabase: "ok" });
	} catch (err) {
		console.error("/health error:", err?.stack || err);
		if (err?.cause) console.error("cause:", err.cause);
		return res.status(500).json({ ok: false, message: "fetch failed" });
	}
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
	console.log(`✅ Server running at http://localhost:${PORT}`);
	// Fire-and-forget boot probe to surface connectivity issues early
	(async () => {
		try {
			const { error } = await supabase
				.from("users")
				.select("user_id", { count: "exact", head: true })
				.limit(1);
			if (error) {
				console.warn("Supabase probe returned error:", error.message);
			} else {
				console.log("Supabase connectivity: OK");
			}
		} catch (err) {
			console.error("Supabase connectivity probe failed:", err?.stack || err);
			if (err?.cause) console.error("cause:", err.cause);
		}
	})();
});
