
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      full_name,
      phone,
      city,
      address,
      size_g,
      quantity
    } = req.body || {};

    const size = Number(size_g);
    const qty = Number(quantity);

    if (
      !full_name?.trim() ||
      !phone?.trim() ||
      !city?.trim() ||
      !address?.trim() ||
      ![850, 1200].includes(size) ||
      !Number.isSafeInteger(qty) || qty < 1
    ) {
      return res.status(400).json({
        error: "Please check the order information."
      });
    }

   const prices = {
  850: 200,
  1200: 240
};

const total = prices[size] + (qty - 1) * Math.round(prices[size] * 0.75);

    const supabaseUrl = process.env.SUPABASE_URL;
    const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !secretKey) {
      return res.status(500).json({
        error: "Server configuration is missing."
      });
    }

    const headers = {
      "Content-Type": "application/json",
      "apikey": secretKey,
      "Authorization": `Bearer ${secretKey}`
    };

    const customerResponse = await fetch(
      `${supabaseUrl}/rest/v1/customers?on_conflict=phone`,
      {
        method: "POST",
        headers: {
          ...headers,
          "Prefer": "resolution=merge-duplicates,return=representation"
        },
        body: JSON.stringify({
          full_name: full_name.trim(),
          phone: phone.trim(),
          city: city.trim(),
          address: address.trim()
        })
      }
    );

  if (!customerResponse.ok) {
  const details = await customerResponse.text();
  console.error("Supabase customer error:", customerResponse.status, details);
  throw new Error("Could not save customer.");
}
    const customers = await customerResponse.json();
    const customerId = customers[0]?.id;

    const productResponse = await fetch(
      `${supabaseUrl}/rest/v1/products?size_g=eq.${size}&is_active=eq.true&select=id`,
      { headers }
    );

    if (!productResponse.ok) {
      throw new Error("Could not find product.");
    }

    const products = await productResponse.json();

    if (!products.length || !customerId) {
      throw new Error("Customer or product not found.");
    }

    const orderResponse = await fetch(
      `${supabaseUrl}/rest/v1/orders`,
      {
        method: "POST",
        headers: {
          ...headers,
          "Prefer": "return=representation"
        },
        body: JSON.stringify({
          customer_id: customerId,
          product_id: products[0].id,
          quantity: qty,
          total_amount: total,
          status: "pending"
        })
      }
    );

    if (!orderResponse.ok) {
      throw new Error("Could not save order.");
    }
    const savedOrders = await orderResponse.json();
const orderId = savedOrders[0].id;
const sheetsUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;

if (sheetsUrl) {
  try {
    await fetch(sheetsUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
order_id: orderId,
        date: new Date().toISOString(),
        full_name: full_name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        product: `Amanar Honey ${size}g`,
        quantity: qty,
        total: total,
        status: "pending"
      })
    });
  } catch (error) {
    console.error("Google Sheets sync error:", error.message);
  }
}
    return res.status(201).json({
      success: true,
      message: "Order received successfully."
    });

} catch (error) {
    console.error("Order API error:", error);

    return res.status(500).json({
      error: "Could not process the order."
   });
  }
};
