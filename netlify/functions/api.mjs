import { getDatabase } from "@netlify/database";
import { requireUser, requireOwner } from "./_auth.mjs";

const db = () => getDatabase();

export default async (request, context) => {
  const auth = requireUser(context);
  if (auth.response) return auth.response;
  const user = auth.user;
  const url = new URL(request.url);
  const section = url.searchParams.get("section");

  try {
    if (request.method === "GET") {
      if (section === "sales") {
        const rows = await db().sql`SELECT * FROM sales ORDER BY created_at DESC LIMIT 200`;
        return Response.json(rows);
      }
      if (section === "bookings") {
        const rows = await db().sql`SELECT * FROM bookings ORDER BY created_at DESC LIMIT 200`;
        return Response.json(rows);
      }
      if (section === "dresses") {
        const rows = await db().sql`SELECT * FROM dresses ORDER BY dress_code`;
        return Response.json(rows);
      }
      if (section === "designer_jobs") {
        const rows = await db().sql`SELECT * FROM designer_jobs ORDER BY created_at DESC LIMIT 200`;
        return Response.json(rows);
      }
      if (section === "summary") {
        const rows = await db().sql`
          SELECT COUNT(*)::int AS sales_count,
                 COALESCE(SUM(amount),0)::numeric AS total_sales
          FROM sales WHERE created_at::date = CURRENT_DATE`;
        return Response.json(rows[0] ?? { sales_count: 0, total_sales: 0 });
      }
      return Response.json({ error: "Unknown section" }, { status: 400 });
    }

    if (request.method === "POST") {
      const body = await request.json();
      if (section === "sales") {
        const { customer_name, phone = "", amount, payment_method = "Cash" } = body;
        if (!String(customer_name || "").trim() || !Number.isFinite(Number(amount)) || Number(amount) < 0)
          return Response.json({ error: "Customer and valid amount are required." }, { status: 400 });
        const rows = await db().sql`
          INSERT INTO sales (customer_name, phone, amount, payment_method, staff_email)
          VALUES (${String(customer_name).trim()}, ${String(phone)}, ${Number(amount)}, ${payment_method}, ${user.email})
          RETURNING *`;
        return Response.json(rows[0], { status: 201 });
      }
      if (section === "bookings") {
        const { customer_name, phone = "", dress_id = "", event_date = null, return_date = null,
          rental_amount, advance_amount = 0, payment_method = "Cash" } = body;
        if (!String(customer_name || "").trim() || !Number.isFinite(Number(rental_amount)) ||
            !Number.isFinite(Number(advance_amount)) || Number(advance_amount) > Number(rental_amount))
          return Response.json({ error: "Enter customer and valid rental/advance amounts." }, { status: 400 });
        const rows = await db().sql`
          INSERT INTO bookings (customer_name,phone,dress_id,event_date,return_date,rental_amount,advance_amount,payment_method,staff_email)
          VALUES (${String(customer_name).trim()},${String(phone)},${String(dress_id)},${event_date},${return_date},
          ${Number(rental_amount)},${Number(advance_amount)},${payment_method},${user.email}) RETURNING *`;
        return Response.json(rows[0], { status: 201 });
      }
      if (section === "dresses" || section === "designer_jobs") {
        const denied = requireOwner(user);
        if (denied) return denied;
        return Response.json({ error: "This section's create form is not enabled in this starter build." }, { status: 501 });
      }
      return Response.json({ error: "Unknown section" }, { status: 400 });
    }

    // No update/delete endpoints: staff cannot edit historical sales.
    return new Response("Method not allowed", { status: 405 });
  } catch (error) {
    console.error("Kahani API error", error);
    return Response.json({ error: "Server error. Check Netlify function logs." }, { status: 500 });
  }
};

export const config = { path: "/api" };
