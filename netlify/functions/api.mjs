
import { getDatabase } from "@netlify/database";
import { requireUser, requireOwner } from "./_auth.mjs";

const db = () => getDatabase();

const allowed = new Set([
  "sales",
  "bookings",
  "dresses",
  "designer_jobs"
]);

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8"
    }
  });

const bodyOf = async (request) => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

export default async (request, context) => {
  const auth = await requireUser(context);
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const section = url.searchParams.get("section") || "summary";
  const method = request.method.toUpperCase();

  try {
    const database = db();

    // Daily sales summary
    if (section === "summary" && method === "GET") {
      const result = await database.sql`
        SELECT
          COUNT(*)::int AS sales_count,
          COALESCE(SUM(amount), 0)::numeric AS total_sales
        FROM sales
        WHERE created_at::date = CURRENT_DATE
      `;

      return json(result.rows?.[0] || {
        sales_count: 0,
        total_sales: 0
      });
    }

    if (!allowed.has(section)) {
      return json({ error: "Unknown section" }, 404);
    }

    // Load records
    if (method === "GET") {
      const q = (url.searchParams.get("q") || "").trim();
      let result;

      if (section === "sales") {
        result = q
          ? await database.sql`
              SELECT * FROM sales
              WHERE customer_name ILIKE ${"%" + q + "%"}
              ORDER BY created_at DESC LIMIT 200
            `
          : await database.sql`
              SELECT * FROM sales
              ORDER BY created_at DESC LIMIT 200
            `;
      } else if (section === "bookings") {
        result = q
          ? await database.sql`
              SELECT * FROM bookings
              WHERE customer_name ILIKE ${"%" + q + "%"}
                 OR status ILIKE ${"%" + q + "%"}
              ORDER BY created_at DESC LIMIT 200
            `
          : await database.sql`
              SELECT * FROM bookings
              ORDER BY created_at DESC LIMIT 200
            `;
      } else if (section === "dresses") {
        result = q
          ? await database.sql`
              SELECT * FROM dresses
              WHERE dress_code ILIKE ${"%" + q + "%"}
                 OR name ILIKE ${"%" + q + "%"}
              ORDER BY created_at DESC LIMIT 200
            `
          : await database.sql`
              SELECT * FROM dresses
              ORDER BY created_at DESC LIMIT 200
            `;
      } else {
        result = q
          ? await database.sql`
              SELECT * FROM designer_jobs
              WHERE designer_name ILIKE ${"%" + q + "%"}
                 OR customer_name ILIKE ${"%" + q + "%"}
              ORDER BY created_at DESC LIMIT 200
            `
          : await database.sql`
              SELECT * FROM designer_jobs
              ORDER BY created_at DESC LIMIT 200
            `;
      }

      return json(result.rows || []);
    }

    // Only POST is supported for saving
    if (method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    const data = await bodyOf(request);

    if (!data) {
      return json({ error: "Invalid JSON body" }, 400);
    }

    // Save sales
    if (section === "sales") {
      const result = await database.sql`
        INSERT INTO sales
          (customer_name, phone, amount, staff_name, notes)
        VALUES (
          ${data.customer_name || ""},
          ${data.phone || ""},
          ${Number(data.amount || 0)},
          ${data.staff_name || auth.user.email},
          ${data.notes || ""}
        )
        RETURNING *
      `;

      return json(result.rows?.[0] || {}, 201);
    }

    // Save bookings
    if (section === "bookings") {
      const result = await database.sql`
        INSERT INTO bookings
          (customer_name, phone, dress_name, rental_date,
           return_date, amount, status)
        VALUES (
          ${data.customer_name || ""},
          ${data.phone || ""},
          ${data.dress_name || ""},
          ${data.rental_date || null},
          ${data.return_date || null},
          ${Number(data.amount || 0)},
          ${data.status || "Booked"}
        )
        RETURNING *
      `;

      return json(result.rows?.[0] || {}, 201);
    }

    // Owner permission required for dresses and designer jobs
    const owner = requireOwner(auth.user);
    if (owner) return owner;

    // Save dresses
    if (section === "dresses") {
      const result = await database.sql`
        INSERT INTO dresses
          (dress_code, name, instructions, reference_photo_url)
        VALUES (
          ${data.dress_code || ""},
          ${data.name || ""},
          ${data.instructions || ""},
          ${data.reference_photo_url || ""}
        )
        RETURNING *
      `;

      return json(result.rows?.[0] || {}, 201);
    }

    // Save designer jobs
    const result = await database.sql`
      INSERT INTO designer_jobs
        (customer_name, designer_name, dress_code, instructions,
         sent_date, due_date, status, reference_photo_url,
         returned_photo_url, quality_notes)
      VALUES (
        ${data.customer_name || ""},
        ${data.designer_name || ""},
        ${data.dress_code || ""},
        ${data.instructions || ""},
        ${data.sent_date || null},
        ${data.due_date || null},
        ${data.status || "Sent"},
        ${data.reference_photo_url || ""},
        ${data.returned_photo_url || ""},
        ${data.quality_notes || ""}
      )
      RETURNING *
    `;

    return json(result.rows?.[0] || {}, 201);

  } catch (error) {
    return json({
      error: error?.message || "Database request failed"
    }, 500);
  }
};
