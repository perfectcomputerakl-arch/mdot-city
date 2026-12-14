const json = (data, status = 200) => {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
};

const encoder = new TextEncoder();

const hashPassword = async (password) => {
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 120000,
      hash: "SHA-256"
    },
    key,
    256
  );

  const toBase64 = (bytes) =>
    btoa(String.fromCharCode(...new Uint8Array(bytes)));

  return `pbkdf2$120000$${toBase64(salt)}$${toBase64(bits)}`;
};

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  try {

    // BACKEND HEALTH CHECK
    if (method === "GET" && path === "/api/health") {
      const result = await env.DB.prepare(
        "SELECT 1 AS connected"
      ).first();

      return json({
        success: true,
        message: "M-DOT CITY Backend is running",
        database: result.connected === 1
          ? "Connected"
          : "Error"
      });
    }

    // GET CATEGORIES
    if (method === "GET" && path === "/api/categories") {
      const result = await env.DB.prepare(
        "SELECT id, name FROM categories WHERE status = 'active' ORDER BY name"
      ).all();

      return json({
        success: true,
        categories: result.results
      });
    }

    // SEARCH PRODUCTS
    if (method === "GET" && path === "/api/products") {
      const search = url.searchParams.get("q") || "";

      const result = await env.DB.prepare(`
        SELECT
          p.id,
          p.product_name,
          p.description,
          p.price,
          p.stock,
          p.image_url,
          s.shop_name,
          s.city,
          s.pincode,
          s.phone,
          s.website_url
        FROM products p
        JOIN shops s ON s.id = p.shop_id
        WHERE p.status = 'active'
        AND s.approval_status = 'approved'
        AND p.product_name LIKE ?
        ORDER BY p.id DESC
        LIMIT 50
      `).bind(`%${search}%`).all();

      return json({
        success: true,
        products: result.results
      });
    }

    // CUSTOMER / RETAILER REGISTRATION
    if (
      method === "POST" &&
      (
        path === "/api/register/customer" ||
        path === "/api/register/retailer"
      )
    ) {
      const role = path.endsWith("/customer")
        ? "customer"
        : "retailer";

      const data = await request.json();

      const name = String(data.name || "").trim();
      const email = String(data.email || "").trim().toLowerCase();
      const phone = String(data.phone || "").trim();
      const password = String(data.password || "");

      if (!name || !email || !phone || !password) {
        return json({
          success: false,
          message: "All required fields must be filled"
        }, 400);
      }

      if (name.length > 100) {
        return json({
          success: false,
          message: "Name is too long"
        }, 400);
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({
          success: false,
          message: "Invalid email address"
        }, 400);
      }

      if (!/^\+?[0-9]{10,15}$/.test(phone)) {
        return json({
          success: false,
          message: "Invalid phone number"
        }, 400);
      }

      if (password.length < 8 || password.length > 128) {
        return json({
          success: false,
          message: "Password must be 8 to 128 characters"
        }, 400);
      }

      // RETAILER DETAILS
      let shopName = "";
      let address = "";
      let pincode = "";

      if (role === "retailer") {
        shopName = String(data.shop_name || "").trim();
        address = String(data.address || "").trim();
        pincode = String(data.pincode || "").trim();

        if (!shopName || !address || !/^[0-9]{6}$/.test(pincode)) {
          return json({
            success: false,
            message: "Shop name, address and valid PIN code are required"
          }, 400);
        }

        if (shopName.length > 150 || address.length > 500) {
          return json({
            success: false,
            message: "Shop details are too long"
          }, 400);
        }
      }

      // CHECK DUPLICATE EMAIL / PHONE
      const existing = await env.DB.prepare(`
        SELECT id FROM users
        WHERE email = ? OR phone = ?
        LIMIT 1
      `).bind(email, phone).first();

      if (existing) {
        return json({
          success: false,
          message: "Email or phone number already registered"
        }, 409);
      }

      // SECURE PASSWORD HASH
      const passwordHash = await hashPassword(password);

      // CREATE USER
      const userResult = await env.DB.prepare(`
        INSERT INTO users
        (name, email, phone, password_hash, role, status)
        VALUES (?, ?, ?, ?, ?, 'active')
      `).bind(
        name,
        email,
        phone,
        passwordHash,
        role
      ).run();

      const userId = userResult.meta.last_row_id;

      // CREATE RETAILER SHOP
      if (role === "retailer") {
        try {
          await env.DB.prepare(`
            INSERT INTO shops
            (
              owner_user_id,
              shop_name,
              address,
              city,
              state,
              pincode,
              phone,
              approval_status
            )
            VALUES (?, ?, ?, 'Akola', 'Maharashtra', ?, ?, 'pending')
          `).bind(
            userId,
            shopName,
            address,
            pincode,
            phone
          ).run();

        } catch (error) {
          await env.DB.prepare(
            "DELETE FROM users WHERE id = ?"
          ).bind(userId).run();

          throw error;
        }
      }

      return json({
        success: true,
        message: role === "customer"
          ? "Customer registration successful"
          : "Retailer registration submitted for approval",
        user: {
          id: userId,
          name,
          email,
          phone,
          role,
          status: "active"
        },
        approval_status: role === "retailer"
          ? "pending"
          : null
      }, 201);
    }

    return json({
      success: false,
      message: "API route not found"
    }, 404);

  } catch (error) {

    return json({
      success: false,
      message: "Server error",
      error: "Request could not be completed"
    }, 500);

  }
}
