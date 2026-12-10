
import { getDatabase } from "@netlify/database";
import { getUser } from "@netlify/identity";

const db = () => getDatabase();

const allowed = new Set([
  "sales",
  "bookings",
  "dresses",
  "designer_jobs"
]);

const OWNER_EMAILS = new Set([
  "suhailkv333@gmail.com"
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
  try {
    const user = await getUser();

    if (!user?.email) {
      return json({
        error: "Please sign in using Netlify Identity."
      }, 401);
    }

    const email = user.email.toLowerCase();
    const roles = user.app_metadata?.roles || user.roles || [];

    const isOwner =
      OWNER_EMAILS.has(email) || roles.includes("owner");

    const url = new URL(request.url);
    const section = url.searchParams.get("section") || "summary";
    const method = request.method.toUpperCase();
    const database = db();

    if (section === "summary" && method === "GET") {
      const rows = await database.sql`
        SELECT
          COUNT(*)::int AS sales_count,
          COALESCE(SUM(amount), 0)::numeric AS total_sales
        FROM sales
        WHERE created_at::date = CURRENT_DATE
      `;

      return json(rows[0] || {
        sales_count: 0,
        total_sales: 0
      });
    }

    if (!allowed.has(section)) {
      return json({ error: "Unknown section" }, 404);
    }

    if (method === "GET") {
      const q = (url.searchParams.get("q") || "").trim();
      const search = "%" + q + "%";
      let rows;

      if (section === "sales") {
        rows = q
          ? await database.sql`
              SELECT * FROM sales
              WHERE customer_name ILIKE ${search}
              ORDER BY created_at DESC LIMIT 200
            `
          : await database.sql`
              SELECT * FROM sales
              ORDER BY created_at DESC LIMIT 200
            `;
      } else if (section === "bookings") {
        rows = q
          ? await database.sql`
              SELECT * FROM bookings
              WHERE customer_name ILIKE ${search}
                 OR status ILIKE ${search}
                 OR dress_name ILIKE ${search}
              ORDER BY created_at DESC LIMIT 200
            `
          : await database.sql`
              SELECT * FROM bookings
              ORDER BY created_at DESC LIMIT 200
            `;
      } else if (section === "dresses") {
        rows = q
          ? await database.sql`
              SELECT * FROM dresses
              WHERE dress_code ILIKE ${search}
                 OR name ILIKE ${search}
                 OR instructions ILIKE ${search}
              ORDER BY created_at DESC LIMIT 200
            `
          : await database.sql`
              SELECT * FROM dresses
              ORDER BY created_at DESC LIMIT 200
            `;
      } else {
        rows = q
          ? await database.sql`
              SELECT * FROM designer_jobs
              WHERE designer_name ILIKE ${search}
                 OR customer_name ILIKE ${search}
                 OR dress_code ILIKE ${search}
              ORDER BY created_at DESC LIMIT 200
            `
          : await database.sql`
              SELECT * FROM designer_jobs
              ORDER BY created_at DESC LIMIT 200
            `;
      }

      return json(rows || []);
    }

    if (method === "POST") {
      const data = await bodyOf(request);

      if (!data) {
        return json({ error: "Invalid JSON body" }, 400);
      }

      if (section === "sales") {
        const rows = await database.sql`
          INSERT INTO sales (
            customer_name,
            phone,
            amount,
            payment_method,
            staff_email,
            staff_name,
            notes
          )
          VALUES (
            ${data.customer_name || ""},
            ${data.phone || ""},
            ${Number(data.amount || 0)},
            ${data.payment_method || "Cash"},
            ${email},
            ${data.staff_name || email},
            ${data.notes || ""}
          )
          RETURNING *
        `;

        return json(rows[0] || {}, 201);
      }

      if (section === "bookings") {
        const amount = Number(data.amount || 0);

        const rows = await database.sql`
          INSERT INTO bookings (
            customer_name,
            phone,
            dress_id,
            event_date,
            return_date,
            rental_amount,
            advance_amount,
            payment_method,
            staff_email,
            dress_name,
            rental_date,
            amount,
            status
          )
          VALUES (
            ${data.customer_name || ""},
            ${data.phone || ""},
            ${data.dress_name || ""},
            ${data.rental_date || null},
            ${data.return_date || null},
            ${amount},
            0,
            'Cash',
            ${email},
            ${data.dress_name || ""},
            ${data.rental_date || null},
            ${amount},
            ${data.status || "Booked"}
          )
          RETURNING *
        `;

        return json(rows[0] || {}, 201);
      }

      if (!isOwner) {
        return json({
          error: "Owner permission required."
        }, 403);
      }

      if (section === "dresses") {
        // dress_code is NOT NULL UNIQUE: a blank code would only work once and
        // then fail with a duplicate-key error, so require it up front.
        if (!String(data.dress_code || "").trim()) {
          return json({ error: "Dress code is required." }, 400);
        }

        const rows = await database.sql`
          INSERT INTO dresses (
            dress_code,
            name,
            instructions,
            reference_photo_url,
            photo_url
          )
          VALUES (
            ${data.dress_code || ""},
            ${data.name || ""},
            ${data.instructions || ""},
            ${data.reference_photo_url || ""},
            ${data.reference_photo_url || ""}
          )
          RETURNING *
        `;

        return json(rows[0] || {}, 201);
      }

      if (section === "designer_jobs") {
        const rows = await database.sql`
          INSERT INTO designer_jobs (
            customer_name,
            designer_name,
            dress_code,
            booking_reference,
            instructions,
            sent_date,
            promised_date,
            due_date,
            status,
            reference_photo_url,
            returned_photo_url,
            quality_check,
            quality_notes
          )
          VALUES (
            ${data.customer_name || ""},
            ${data.designer_name || ""},
            ${data.dress_code || ""},
            ${data.booking_reference || data.dress_code || ""},
            ${data.instructions || ""},
            ${data.sent_date || null},
            ${data.promised_date || data.due_date || null},
            ${data.due_date || null},
            ${data.status || "Sent"},
            ${data.reference_photo_url || ""},
            ${data.returned_photo_url || ""},
            ${data.quality_check || data.quality_notes || ""},
            ${data.quality_notes || ""}
          )
          RETURNING *
        `;

        return json(rows[0] || {}, 201);
      }
    }

    return json({ error: "Method not allowed" }, 405);

  } catch (error) {
    console.error("KAHANI DATABASE ERROR:", error);

    const details = [
      error?.message,
      error?.cause?.message,
      error?.detail,
      error?.code,
      error?.constraint,
      error?.column
    ].filter(Boolean).join(" | ");

    return json({
      error: details || "Database request failed"
    }, 500);
  }
};
