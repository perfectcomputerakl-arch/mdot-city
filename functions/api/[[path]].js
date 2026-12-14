const json = (data, status = 200) => {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
};

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  try {
    // Database connection check
    if (method === "GET" && path === "/api/health") {
      const result = await env.DB.prepare(
        "SELECT 1 AS connected"
      ).first();

      return json({
        success: true,
        message: "M-DOT CITY Backend is running",
        database: result.connected === 1 ? "Connected" : "Error"
      });
    }

    // Get all categories
    if (method === "GET" && path === "/api/categories") {
      const result = await env.DB.prepare(
        "SELECT id, name FROM categories WHERE status = 'active' ORDER BY name"
      ).all();

      return json({
        success: true,
        categories: result.results
      });
    }

    // Search products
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
