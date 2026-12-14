const json = (data, status = 200) => {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
};

// Password hashing
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 120000,
      hash: "SHA-256"
    },
    key,
    256
  );

  const encode = (bytes) =>
    btoa(String.fromCharCode(...new Uint8Array(bytes)));

  return `120000:${encode(salt)}:${encode(hash)}`;
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  try {

    // 1. HEALTH CHECK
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

    // 2. CATEGORIES
    if (method === "GET" && path === "/api/categories") {
      const result = await env.DB.prepare(`
        SELECT id, name
        FROM categories
        WHERE status = 'active'
        ORDER BY name
      `).all();

      return json({
        success: true,
        categories: result.results
      });
    }

    // 3. PRODUCT SEARCH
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

    // 4. CUSTOMER / RETAILER REGISTRATION
    if (
      method === "POST" &&
      (
        path === "/api/register/customer" ||
        path === "/api/register/retailer"
      )
    ) {

      if (
        Number(request.headers.get("content-length") || 0) > 16000
      ) {
        return json({
          success: false,
          message: "Request too large"
        }, 413);
      }

      let data;

      try {
        data = await request.json();
      } catch {
        return json({
          success: false,
          message: "Invalid JSON data"
        }, 400);
      }

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return json({
          success: false,
          message: "Invalid registration data"
        }, 400);
      }

      const name = String(data.name || "").trim();
      const email = String(data.email || "").trim().toLowerCase();
      const phone = String(data.phone || "").replace(/\D/g, "");
      const password = String(data.password || "");

      const isRetailer = path === "/api/register/retailer";

      // Basic validation
      if (
        !name ||
        name.length > 100 ||
        (!email && !phone) ||
        password.length < 8 ||
        password.length > 128
      ) {
        return json({
          success: false,
          message: "Name, email or phone, and password of 8-128 characters are required"
        }, 400);
      }

      if (
        email &&
        (
          email.length > 150 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        )
      ) {
        return json({
          success: false,
          message: "Invalid email address"
        }, 400);
      }

      if (phone && !/^\d{10,15}$/.test(phone)) {
        return json({
          success: false,
          message: "Invalid phone number"
        }, 400);
      }

      // Retailer details
      const shopName = String(data.shop_name || "").trim();
      const address = String(data.address || "").trim();
      const pincode = String(data.pincode || "").trim();
      const city = String(data.city || "Akola").trim();
      const state = String(data.state || "Maharashtra").trim();

      if (isRetailer) {
        if (
          !shopName ||
          shopName.length > 150 ||
          !address ||
          address.length > 500 ||
          !/^\d{6}$/.test(pincode) ||
          city.length > 100 ||
          state.length > 100
        ) {
          return json({
            success: false,
            message: "Valid shop name, address, city, state and 6-digit pincode are required"
          }, 400);
        }
      }

      // Check duplicate email / phone
      const existing = await env.DB.prepare(`
        SELECT id
        FROM users
        WHERE
          (? IS NOT NULL AND email = ?)
          OR
          (? IS NOT NULL AND phone = ?)
        LIMIT 1
      `).bind(
        email || null,
        email || null,
        phone || null,
        phone || null
      ).first();

      if (existing) {
        return json({
          success: false,
          message: "Email or phone number already registered"
        }, 409);
      }

      // Hash password
      const passwordHash = await hashPassword(password);

      const role = isRetailer ? "retailer" : "customer";
      const status = isRetailer ? "pending" : "active";

      // First create user
      const statements = [
        env.DB.prepare(`
          INSERT INTO users (
            name,
            email,
            phone,
            password_hash,
            role,
            status
          )
          VALUES (?, ?, ?, ?, ?, ?)
        `).bind(
          name,
          email || null,
          phone || null,
          passwordHash,
          role,
          status
        )
      ];

      // Then create retailer shop
      if (isRetailer) {
        statements.push(
          env.DB.prepare(`
            INSERT INTO shops (
              owner_user_id,
              shop_name,
              address,
              city,
              state,
              pincode,
              phone,
              approval_status
            )
            SELECT
              id,
              ?,
              ?,
              ?,
              ?,
              ?,
              ?,
              'pending'
            FROM users
            WHERE
              (? IS NOT NULL AND email = ?)
              OR
              (? IS NOT NULL AND phone = ?)
            LIMIT 1
          `).bind(
            shopName,
            address,
            city,
            state,
            pincode,
            phone || null,
            email || null,
            email || null,
            phone || null,
            phone || null
          )
        );
      }

      // Execute database transaction
      await env.DB.batch(statements);

      return json({
        success: true,
        message: isRetailer
          ? "Retailer registration submitted. Admin approval pending."
          : "Customer registration successful.",
        role,
        status
      }, 201);
    }

    // 5. UNKNOWN API
    return json({
      success: false,
      message: "API route not found"
    }, 404);

  } catch (error) {
    console.error("M-DOT CITY REGISTRATION ERROR:", error);

    const message = String(error?.message || "");

    if (message.includes("UNIQUE constraint failed")) {
      return json({
        success: false,
        message: "Email or phone number already registered"
      }, 409);
    }

    return json({
      success: false,
      message: "Server error",
      error: "Request could not be completed"
    }, 500);
  }
}
